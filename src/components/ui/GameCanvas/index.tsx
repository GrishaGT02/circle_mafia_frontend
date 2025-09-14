import React, { useContext, useEffect, useRef, useState } from "react";
import type { IGameState, PlayerData, WSClient } from "../../../services/wsClient";
import { UserContext } from "../../../context";
import { drawBackground, drawBonusZones, drawFood, drawMap, drawPlayers, getLocalPlayer } from "../../../game/Scripts";

interface IGameCanvas {
  wsc: WSClient;
}

const GameCanvas: React.FC<IGameCanvas> = ({ wsc }) => {
  const { userData, gameData, setGameData } = useContext(UserContext);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const gameIsInit = useRef<boolean>(false)

  const baseScale = 5;
  const scaleFactor = 0.02;
  const scale = useRef(5);
  const targetScale = useRef(5);

  const mouse = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  // const [gameState, setGameState] = useState<IGameState | null>(null);
  const gameStateRef = useRef<IGameState | null>(null);

  // локальное состояние игрока для client-side prediction
  const localPlayerRef = useRef<PlayerData | null>(null);
  const smoothedPlayersRef = useRef<Record<string, { x: number; y: number; r: number }>>({});

  const handleMouseMove = (e: MouseEvent) => {
    mouse.current.x = e.clientX;
    mouse.current.y = e.clientY;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctxRef.current = ctx;

    window.addEventListener("mousemove", handleMouseMove);

    // сервер присылает состояние
    const handleState = (data: IGameState) => {
      if (!gameIsInit.current) {
        console.log(data)
        gameIsInit.current = true
      }
      // setGameState(data);
      gameStateRef.current = data;
      console.log(data.game_phase.phase)

      if (!localPlayerRef.current) {
        const myPlayer = getLocalPlayer(data, userData.user_id);
        if (myPlayer) {
          localPlayerRef.current = { ...myPlayer }
        }
      } else {
        const serverPlayer = getLocalPlayer(data, userData.user_id);
        if (serverPlayer) {
          localPlayerRef.current.x += (serverPlayer.x - localPlayerRef.current.x) * 0.1
          localPlayerRef.current.y += (serverPlayer.y - localPlayerRef.current.y) * 0.1
          localPlayerRef.current.mass += (serverPlayer.mass - localPlayerRef.current.mass) * 0.1
        }
      }

      // сглаживание для соперников
      if (data.players) {
        for (const obj of data.players) {
          const [id, pdata] = Object.entries(obj)[0];
          if (id === userData.user_id) continue;

          const p = pdata as PlayerData;
          const sp = smoothedPlayersRef.current[id] ?? { x: p.x, y: p.y, r: p.mass };

          const targetRadius = p.mass;

          sp.r += (targetRadius - sp.r) * 0.1;
          sp.x += (p.x - sp.x) * 0.1;
          sp.y += (p.y - sp.y) * 0.1;

          smoothedPlayersRef.current[id] = sp;
        }
      }

      const myPlayer = getLocalPlayer(data, userData.user_id);

      if (myPlayer) {
        setGameData(prev => ({
          ...prev,
          boost: myPlayer.cooldowns.boost,
          shield: myPlayer.cooldowns.shield,
          teleport: myPlayer.cooldowns.teleport,
        }));

        targetScale.current = baseScale / (1 + scaleFactor * myPlayer.mass);
      }
    };
    wsc.onGameState(handleState)

    return () => {
      wsc.offGameState(handleState);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  useEffect(() => {
    let frameId: number;

    const loop = () => {
      const ctx = ctxRef.current;
      if (!ctx || !gameStateRef.current || !localPlayerRef.current) {
        console.log(
          !ctx, !gameStateRef.current, !localPlayerRef.current
        )
        frameId = requestAnimationFrame(loop);
        return;
      }

      scale.current += (targetScale.current - scale.current) * 0.05;

      // ======= Движение игрока локально =======
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      const dx = mouse.current.x - centerX;
      const dy = mouse.current.y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;

        const speed = 1;

        localPlayerRef.current.x += nx * speed;
        localPlayerRef.current.y += ny * speed;

        if (localPlayerRef.current.x > gameStateRef.current.map_info.radius) {
          localPlayerRef.current.x = gameStateRef.current.map_info.radius
        } else if (localPlayerRef.current.x < 0) {
          localPlayerRef.current.x = 0
        }

        if (localPlayerRef.current.y > gameStateRef.current.map_info.radius) {
          localPlayerRef.current.y = gameStateRef.current.map_info.radius
        } else if (localPlayerRef.current.y < 0) {
          localPlayerRef.current.y = 0
        }

        wsc.move(nx * speed, ny * speed); // шлём серверу
      }

      // ===== рендер =====
      const { width, height } = ctx.canvas;
      ctx.clearRect(0, 0, width, height);

      // камера всегда на игроке
      const cameraX = localPlayerRef.current.x - width / (2 * scale.current);
      const cameraY = localPlayerRef.current.y - height / (2 * scale.current);

      drawBackground(ctx, width, height, cameraX, cameraY, scale.current);
      drawMap(ctx, gameStateRef.current, cameraX, cameraY, scale.current);
      drawBonusZones(ctx, gameStateRef.current, cameraX, cameraY, scale.current)
      drawFood(ctx, gameStateRef.current, cameraX, cameraY, scale.current);

      // обновляем позицию локального игрока в gameStateRef
      if (gameStateRef.current && localPlayerRef.current) {
        const me = getLocalPlayer(gameStateRef.current, userData.user_id);
        if (me) {
          me.x = localPlayerRef.current.x;
          me.y = localPlayerRef.current.y;
          me.mass = localPlayerRef.current.mass;
        }
      }

      // обновляем соперников из smoothedPlayersRef
      if (gameStateRef.current.players) {
        for (const obj of gameStateRef.current.players) {
          const [id, pdata] = Object.entries(obj)[0];
          if (id === userData.user_id) continue;

          const p = pdata as PlayerData;
          const sm = smoothedPlayersRef.current[id];
          if (sm) {
            p.x = sm.x;
            p.y = sm.y;
            p.mass = sm.r;
          }
        }
      }

      drawPlayers(ctx, gameStateRef.current, userData.user_id, cameraX, cameraY, scale.current);

      frameId = requestAnimationFrame(loop);
    }

    loop();

    return () => cancelAnimationFrame(frameId);

  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={window.innerWidth}
      height={window.innerHeight}
      style={{ display: "block", background: "#111" }}
    />
  );
};

export default GameCanvas;
