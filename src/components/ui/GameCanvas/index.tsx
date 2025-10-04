import React, { useEffect, useRef, useCallback, useMemo } from "react";
import type { IGameState, PlayerData, WSClient } from "../../../services/wsClient";
import { useUserContext } from "../../../context";
import { drawBackground, drawBonusZones, drawFood, drawMap, drawPlayers, getLocalPlayer, drawSafeZoneOverlay, drawOutsideDimOverlay, updateCollisionEffects, constrainPlayerToMap } from "../../../game/Scripts";

interface IGameCanvas {
  wsc: WSClient;
  // Optional explicit user id override (useful for demo/guest mode)
  myUserId?: string;
}

// Константы для оптимизации производительности
const CONSTANTS = {
  BASE_SCALE: 5,
  SCALE_FACTOR: 0.02,
  SMOOTHING_FACTOR: 0.05, // Уменьшено для более плавного масштабирования
  MOVEMENT_SPEED: 1,
  INTERPOLATION_FACTOR: 0.1,
  TARGET_FPS: 60,
  FRAME_TIME: 1000 / 60, // 16.67ms для 60 FPS
} as const;

const GameCanvas: React.FC<IGameCanvas> = ({ wsc, myUserId }) => {
  const { userData, setGameData } = useUserContext();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const gameIsInit = useRef<boolean>(false);

  // Состояние камеры и масштабирования
  const scale = useRef<number>(CONSTANTS.BASE_SCALE);
  const targetScale = useRef<number>(CONSTANTS.BASE_SCALE);

  // Управление мышью
  const mouse = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  // Игровое состояние
  const gameStateRef = useRef<IGameState | null>(null);
  const localPlayerRef = useRef<PlayerData | null>(null);
  const smoothedPlayersRef = useRef<Record<string, { x: number; y: number; r: number }>>({});
  const lastMoveSentAt = useRef<number>(0);

  // Управление производительностью
  const lastFrameTime = useRef(0);
  const frameCount = useRef(0);
  const lastFpsUpdate = useRef(0);
  const isTabVisible = useRef(true);

  // Мемоизированный обработчик движения мыши
  const handleMouseMove = useCallback((e: MouseEvent) => {
    mouse.current.x = e.clientX;
    mouse.current.y = e.clientY;
  }, []);

  // Оптимизированная обработка видимости вкладки для экономии ресурсов
  const handleVisibilityChange = useCallback(() => {
    isTabVisible.current = !document.hidden;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { 
      alpha: false, // Отключаем альфа-канал для лучшей производительности
      desynchronized: true // Асинхронная отрисовка для уменьшения задержек
    });
    if (!ctx) return;
    ctxRef.current = ctx;

    // Добавляем passive listener для лучшей производительности
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Оптимизированный обработчик состояния игры
    const handleState = (data: IGameState) => {
      if (!gameIsInit.current) {
        console.log("Game initialized:", data);
        gameIsInit.current = true;
      }
      
      gameStateRef.current = data;

      // Инициализация локального игрока
      if (!localPlayerRef.current) {
        const currentUserId = myUserId ?? userData.user_id;
        const myPlayer = getLocalPlayer(data, currentUserId);
        if (myPlayer) {
          localPlayerRef.current = { ...myPlayer };
        }
      } else {
        // Сглаживание позиции игрока для компенсации сетевых задержек
        const currentUserId = myUserId ?? userData.user_id;
        const serverPlayer = getLocalPlayer(data, currentUserId);
        if (serverPlayer) {
          localPlayerRef.current.x += (serverPlayer.x - localPlayerRef.current.x) * CONSTANTS.INTERPOLATION_FACTOR;
          localPlayerRef.current.y += (serverPlayer.y - localPlayerRef.current.y) * CONSTANTS.INTERPOLATION_FACTOR;
          localPlayerRef.current.mass += (serverPlayer.mass - localPlayerRef.current.mass) * CONSTANTS.INTERPOLATION_FACTOR;
        }
      }

      // Оптимизированное сглаживание соперников
      if (data.players) {
        // Поддерживаем список в актуальном состоянии: удаляем ушедших игроков
        const currentIds = new Set(
          data.players.map((obj) => Object.keys(obj)[0])
        );
        for (const id of Object.keys(smoothedPlayersRef.current)) {
          if (!currentIds.has(id)) delete smoothedPlayersRef.current[id];
        }

        for (const obj of data.players) {
          const [id, pdata] = Object.entries(obj)[0];
          const currentUserId = myUserId ?? userData.user_id;
          if (id === currentUserId) continue;

          const p = pdata as PlayerData;
          const sp = smoothedPlayersRef.current[id] ?? { x: p.x, y: p.y, r: p.mass };

          // Применяем интерполяцию для плавности
          sp.r += (p.mass - sp.r) * CONSTANTS.INTERPOLATION_FACTOR;
          sp.x += (p.x - sp.x) * CONSTANTS.INTERPOLATION_FACTOR;
          sp.y += (p.y - sp.y) * CONSTANTS.INTERPOLATION_FACTOR;

          smoothedPlayersRef.current[id] = sp;
        }
      }

      // Обновление состояния игрока и интерфейса
      const currentUserId = myUserId ?? userData.user_id;
      const myPlayer = getLocalPlayer(data, currentUserId);
      if (myPlayer) {
        setGameData((prev) => ({
          ...prev,
          boost: myPlayer.cooldowns.boost,
          shield: myPlayer.cooldowns.shield,
          teleport: myPlayer.cooldowns.teleport,
        }));

        // Плавное изменение масштаба
        targetScale.current = CONSTANTS.BASE_SCALE / (1 + CONSTANTS.SCALE_FACTOR * myPlayer.mass);
      }
    };

    wsc.onGameState(handleState);

    return () => {
      wsc.offGameState(handleState);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [wsc, userData.user_id, myUserId, setGameData, handleMouseMove, handleVisibilityChange]);

  // Оптимизированная игровая петля с контролем FPS
  useEffect(() => {
    let frameId: number;

    const loop = (currentTime: number) => {
      const ctx = ctxRef.current;
      if (!ctx || !gameStateRef.current || !localPlayerRef.current) {
        frameId = requestAnimationFrame(loop);
        return;
      }

      // Пропускаем кадры если вкладка не активна (экономим ресурсы)
      if (!isTabVisible.current) {
        frameId = requestAnimationFrame(loop);
        return;
      }

      // Ограничение FPS для экономии CPU/GPU
      const deltaTime = currentTime - lastFrameTime.current;
      if (deltaTime < CONSTANTS.FRAME_TIME) {
        frameId = requestAnimationFrame(loop);
        return;
      }

      lastFrameTime.current = currentTime;

      // Плавное изменение масштаба
      scale.current += (targetScale.current - scale.current) * CONSTANTS.SMOOTHING_FACTOR;

      // === Оптимизированное движение игрока ===
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      const dx = mouse.current.x - centerX;
      const dy = mouse.current.y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 1) { // Минимальный порог для избежания дрожания
        const nx = dx / dist;
        const ny = dy / dist;

        const proposedX = localPlayerRef.current.x + nx * CONSTANTS.MOVEMENT_SPEED;
        const proposedY = localPlayerRef.current.y + ny * CONSTANTS.MOVEMENT_SPEED;

        // Применяем ограничение движения внутри круглой карты
        const constrainedPos = constrainPlayerToMap(
          gameStateRef.current, 
          proposedX, 
          proposedY, 
          localPlayerRef.current.mass
        );

        // Обновляем позицию с учётом ограничений
        localPlayerRef.current.x = constrainedPos.x;
        localPlayerRef.current.y = constrainedPos.y;

        // Отправляем движение на сервер только если позиция изменилась значительно
        const actualDx = constrainedPos.x - (localPlayerRef.current.x - nx * CONSTANTS.MOVEMENT_SPEED);
        const actualDy = constrainedPos.y - (localPlayerRef.current.y - ny * CONSTANTS.MOVEMENT_SPEED);
        
        if (Math.abs(actualDx) > 0.01 || Math.abs(actualDy) > 0.01) {
          const now = performance.now();
          // Троттлинг отправки движения: не чаще, чем раз в 50мс
          if (now - lastMoveSentAt.current > 50) {
            lastMoveSentAt.current = now;
            wsc.move(actualDx, actualDy);
          }
        }
      }

      // === Оптимизированный рендеринг ===
      const { width, height } = ctx.canvas;
      
      // Проверяем коллизии и получаем эффекты тряски
      const collisionEffects = updateCollisionEffects(gameStateRef.current, localPlayerRef.current);
      
      // Очищаем канвас с оптимизацией
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, width, height);

      // Позиционирование камеры с учётом тряски при столкновении
      const baseCameraX = localPlayerRef.current.x - width / (2 * scale.current);
      const baseCameraY = localPlayerRef.current.y - height / (2 * scale.current);
      const cameraX = baseCameraX + collisionEffects.shakeX;
      const cameraY = baseCameraY + collisionEffects.shakeY;

      // Рендерим слои в оптимальном порядке
      drawBackground(ctx, width, height, cameraX, cameraY, scale.current);
      drawMap(ctx, gameStateRef.current, cameraX, cameraY, scale.current);
      drawBonusZones(ctx, gameStateRef.current, cameraX, cameraY, scale.current);
      drawFood(ctx, gameStateRef.current, cameraX, cameraY, scale.current);

      // Синхронизация локального игрока с состоянием
      if (gameStateRef.current && localPlayerRef.current) {
        const currentUserId = myUserId ?? userData.user_id;
        const me = getLocalPlayer(gameStateRef.current, currentUserId);
        if (me) {
          me.x = localPlayerRef.current.x;
          me.y = localPlayerRef.current.y;
          me.mass = localPlayerRef.current.mass;
        }
      }

      // Применение сглаженных позиций соперников
      if (gameStateRef.current.players) {
        for (const obj of gameStateRef.current.players) {
          const [id, pdata] = Object.entries(obj)[0];
          const currentUserId = myUserId ?? userData.user_id;
          if (id === currentUserId) continue;

          const p = pdata as PlayerData;
          const sm = smoothedPlayersRef.current[id];
          if (sm) {
            p.x = sm.x;
            p.y = sm.y;
            p.mass = sm.r;
          }
        }
      }

  const currentUserId = myUserId ?? userData.user_id;
  drawPlayers(ctx, gameStateRef.current, currentUserId, cameraX, cameraY, scale.current);
  // Затемняем зону вне сейф-зоны, затем рисуем контур поверх
  drawOutsideDimOverlay(ctx, gameStateRef.current, cameraX, cameraY, scale.current);
  drawSafeZoneOverlay(ctx, gameStateRef.current, cameraX, cameraY, scale.current);

      // Счетчик FPS для мониторинга производительности
      frameCount.current++;
      if (currentTime - lastFpsUpdate.current >= 1000) {
        // console.log(`FPS: ${frameCount.current}`);
        frameCount.current = 0;
        lastFpsUpdate.current = currentTime;
      }

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(frameId);
  }, [userData.user_id, myUserId, wsc]);

  // Мемоизированные стили канваса
  const canvasStyle = useMemo(() => ({
    display: "block" as const,
    background: "#111",
    imageRendering: "pixelated" as const, // Улучшаем производительность для пиксельной графики
  }), []);

  return (
    <canvas
      ref={canvasRef}
      width={window.innerWidth}
      height={window.innerHeight}
      style={canvasStyle}
    />
  );
};

export default GameCanvas;
