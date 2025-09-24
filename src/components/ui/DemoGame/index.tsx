import React, { useEffect, useMemo, useRef, useState } from "react";
import GameCanvas from "../GameCanvas";
import type { IGameState, PlayerData, WSClient } from "../../../services/wsClient";
import wsClient from "../../../services/wsClient";
import { markDemoSeen } from "../../../utils/firstRun";
import { getOrCreateDemoGuest, formatCountdown } from "../../../utils/demoGuest";
import ScoreHUD from "./ScoreHUD";

// Лёгкий mock WSClient, чтобы GameCanvas мог работать без реального сервера
class MockWSClient {
  // @ts-ignore - у моков могут отсутствовать неиспользуемые поля
  raw: any;
  private stateListeners: Array<(s: IGameState) => void> = [];
  private tickId: number | null = null;
  private state: IGameState;
  private godMode: boolean;
  private foodsEaten: number = 0; // демо-счётчик съеденной еды
  private myId: string;

  constructor(godMode: boolean) {
    this.godMode = godMode;
    this.myId = "demo-player"; // инициализируем ID игрока в начале
    console.log(`[MockWSClient] Creating demo player with ID: ${this.myId}`);
    const center = 1500; // координата центра по X и Y
    const radius = 1200; // истинный радиус safe_zone и карты

    const me: PlayerData = {
      x: center,
      y: center,
      mass: godMode ? 35 : 25,
      money: 0, // общий счёт демо — будем увеличивать при событиях
      color: [255, 80, 80],
      shield_active: godMode,
      speed_boost_active: godMode,
      skills_used: 0,
      outside_zone: false,
      zone_damage_taken: 0,
      in_bonus_zone: godMode,
      bonus_multiplier: godMode ? 3 : 1,
      bonus_zone_collected: 0, // используем как вспомогательное поле для демо HUD
      cooldowns: { teleport: 0, shield: 0, boost: 0 },
    };

    // Помощники для спавна еды строго внутри круга карты,
    // с отступом в 20px от границы и без наложения на игрока
    const spawnFood = (count: number): IGameState["foods"] => {
      const foods: IGameState["foods"] = [];
      for (let i = 0; i < count; i++) {
        let fx = 0, fy = 0, attempts = 0;
        const margin = 20;
        const safeR = radius - margin - me.mass; // запас от барьера и от игрока
        do {
          attempts++;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * safeR; // равномерно по площади
          fx = center + Math.cos(ang) * rad;
          fy = center + Math.sin(ang) * rad;
        } while (
          attempts < 10 &&
          // избегаем спавна прямо на игроке
          Math.hypot(fx - me.x, fy - me.y) < me.mass * 3
        );
        foods.push({
          x: fx,
          y: fy,
          mass: Math.random() * 3 + 1,
          color: [
            Math.floor(150 + Math.random() * 105),
            Math.floor(150 + Math.random() * 105),
            Math.floor(150 + Math.random() * 105),
          ],
        });
      }
      return foods;
    };

    this.state = {
      map_info: { radius, player_count: 1, exepcted_players: 1 },
      safe_zone: {
        x: center,
        y: center,
        radius,
        scale: 1,
        damage_per_second: 0,
        time_to_next_shrink: 999,
        game_time: 0,
      },
      bonus_zones: [
        { x: center - 200, y: center - 200, radius: 300, multiplier: 2, remaining_time: 15, funds_collected: 0, max_funds: 100 },
      ],
      zone_fund: 0,
      bonus_fund: 0,
      time_to_next_bonus_zone: 10,
      game_phase: { phase: "demo" },
      players: [{ [this.myId]: me }],
      foods: spawnFood(200),
    };
  }

  private getMe(): PlayerData {
    // Ищем игрока по myId в массиве players (каждый элемент — объект { [id]: PlayerData })
    for (const obj of this.state.players) {
      if (Object.prototype.hasOwnProperty.call(obj, this.myId)) {
        return (obj as any)[this.myId] as PlayerData;
      }
    }
    // Фолбэк: берём первого попавшегося или создаём дефолтного
    const first = this.state.players[0];
    if (first) {
      const anyId = Object.keys(first)[0];
      if (anyId) {
        console.log(`[MockWSClient] Using fallback player with ID: ${anyId}`);
        return (first as any)[anyId];
      }
    }
    // Если игрока нет, создаём базового
    console.log(`[MockWSClient] Creating fallback demo player`);
    const center = 1500;
    return {
      x: center,
      y: center,
      mass: this.godMode ? 35 : 25,
      money: 0,
      color: [255, 80, 80],
      shield_active: this.godMode,
      speed_boost_active: this.godMode,
      skills_used: 0,
      outside_zone: false,
      zone_damage_taken: 0,
      in_bonus_zone: this.godMode,
      bonus_multiplier: this.godMode ? 3 : 1,
      bonus_zone_collected: 0,
      cooldowns: { teleport: 0, shield: 0, boost: 0 },
    };
  }

  onGameState(cb: (data: IGameState) => void) {
    this.stateListeners.push(cb);
    // Инициируем тикер
    if (!this.tickId) this.startTicker();
  }

  offGameState(cb: (data: IGameState) => void) {
    this.stateListeners = this.stateListeners.filter((l) => l !== cb);
    if (this.stateListeners.length === 0 && this.tickId) {
      cancelAnimationFrame(this.tickId);
      this.tickId = null;
    }
  }

  // Двигаем локального игрока с небольшой инерцией
  move(dx: number, dy: number) {
    const me = this.getMe();
    me.x += dx;
    me.y += dy;
  }

  // Ничего не делаем для остальных методов сокета в демо
  // @ts-ignore
  connect() {}
  // @ts-ignore
  authenticate() {}
  // @ts-ignore
  onConnected() {}
  // @ts-ignore
  onAuthenticated() {}
  // @ts-ignore
  activateSkill() {} // добавляем пустой метод для активации навыков

  private startTicker() {
  const tick = (_ts: number) => {
      // простая жизнь мира: крутим game_time и управляем бонус-зоной
      this.state.safe_zone.game_time += 1 / 60;
      const b = this.state.bonus_zones[0];
      if (b) {
        // убывание таймера активности бонус-зоны (без анимации радиуса)
        if (!this.godMode && b.remaining_time > 0) {
          b.remaining_time = Math.max(0, b.remaining_time - 1 / 60);
        } else if (!this.godMode) {
          // бонус-зона исчезает по окончании активности
          this.state.bonus_zones[0] = null;
        }
      } else {
        // таймер до следующей бонус-зоны
        if (!this.godMode && this.state.time_to_next_bonus_zone > 0) {
          this.state.time_to_next_bonus_zone = Math.max(0, this.state.time_to_next_bonus_zone - 1 / 60);
        } else if (!this.godMode) {
          // респаун новой бонус-зоны в случайном месте внутри карты
          const c = this.state.safe_zone;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * (c.radius - 350);
          const bx = c.x + Math.cos(ang) * rad;
          const by = c.y + Math.sin(ang) * rad;
          this.state.bonus_zones[0] = { x: bx, y: by, radius: 300, multiplier: 2, remaining_time: 15, funds_collected: 0, max_funds: 100 };
          this.state.time_to_next_bonus_zone = 20;
        }
      }

      // Простая логика подбора еды: если центр игрока ближе, чем сумма радиусов — съедаем
  const me = this.getMe();
      const eatRadius = me.mass; // радиус игрока
      let ate = false;
      this.state.foods = this.state.foods.filter((f) => {
        const dist = Math.hypot(f.x - me.x, f.y - me.y);
        const collide = dist <= eatRadius + f.mass;
        if (collide && !ate) {
          // засчитываем еду, увеличиваем массу, небольшой кап на рост
          me.mass = Math.min(me.mass + f.mass * 0.25, 60);
          // демо-счёт: еда = +1 очко, умножаем на бонус-множитель
          const gain = 1 * (me.bonus_multiplier || 1);
          me.money += gain;
          this.foodsEaten += 1;
          me.bonus_zone_collected = this.foodsEaten; // периспользуем поле для HUD
          ate = true; // ограничим по 1 за кадр, чтобы рост был плавным
          return false; // еда исчезает
        }
        return !collide;
      });
      // поддерживаем плотность еды
      if (this.state.foods.length < 200) {
        const needed = 200 - this.state.foods.length;
        // быстрый добавочный спавн внутри круга с запасом
        const center = this.state.safe_zone.x;
        const cy = this.state.safe_zone.y;
        const r = this.state.safe_zone.radius - 30;
        for (let i = 0; i < needed; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (r - me.mass);
          const fx = center + Math.cos(ang) * rad;
          const fy = cy + Math.sin(ang) * rad;
          // избегаем мгновенного появления прямо на игроке
          if (Math.hypot(fx - me.x, fy - me.y) < me.mass * 2) continue;
          this.state.foods.push({
            x: fx,
            y: fy,
            mass: Math.random() * 3 + 1,
            color: [
              Math.floor(150 + Math.random() * 105),
              Math.floor(150 + Math.random() * 105),
              Math.floor(150 + Math.random() * 105),
            ],
          });
        }
      }

      // Активация/деактивация бонус-эффекта при входе/выходе из зоны
      if (this.godMode) {
        // постоянные «плюшки»: бонус-влияние, нет кулдаунов, активный щит/ускорение
        me.in_bonus_zone = true;
        me.bonus_multiplier = 3;
        me.shield_active = true;
        me.speed_boost_active = true;
        me.cooldowns = { teleport: 0, shield: 0, boost: 0 };
        me.mass = Math.min(60, me.mass + 0.015);
        // пассивное начисление очков в god-режиме (демонстрация эффекта):
        me.money += 0.2; // медленно капает каждый кадр
      } else {
        const activeB = this.state.bonus_zones[0];
        if (activeB) {
          const inZone = Math.hypot(me.x - activeB.x, me.y - activeB.y) <= activeB.radius + me.mass * 0.2;
          me.in_bonus_zone = inZone;
          me.bonus_multiplier = inZone ? activeB.multiplier : 1;
          // демонстрационный ускоренный рост в зоне
          if (inZone) me.mass = Math.min(60, me.mass + 0.02);
          // начисляем очки в зоне — пока игрок находится внутри
          if (inZone) me.money += 0.5; // быстрее, чем за пределами
        } else {
          me.in_bonus_zone = false;
          me.bonus_multiplier = 1;
        }
      }

      // Сообщаем подписчикам новое состояние
      for (const l of this.stateListeners) l(this.state);

      this.tickId = requestAnimationFrame(tick);
    };
    this.tickId = requestAnimationFrame(tick);
  }
}

interface DemoGameProps {
  onExit: () => void;
}

const DemoGame: React.FC<DemoGameProps> = ({ onExit }) => {
  const [connectionMode, setConnectionMode] = useState<"server" | "local">("local");
  const [status, setStatus] = useState<string>("Initializing demo...");
  const [demoEndsIn, setDemoEndsIn] = useState<number>(() => {
    const qp = new URLSearchParams(window.location.search);
    // ?demoSec= for custom duration, default 600s (10 minutes)
    const seconds = parseInt(qp.get("demoSec") || "600", 10);
    return Number.isFinite(seconds) && seconds > 5 ? seconds : 600;
  });
  const [myUserId, setMyUserId] = useState<string>("");
  const wscRef = useRef<WSClient | null>(null);

  // Ensure we always have a non-null client at first render (local mock)
  if (!wscRef.current) {
    const params = new URLSearchParams(window.location.search);
    const god = !(params.get("god") === "0" || params.get("charged") === "0" || params.get("lite") === "1");
    wscRef.current = new MockWSClient(god) as unknown as WSClient;
    setConnectionMode((prev) => (prev === "server" ? prev : "local"));
    setStatus((prev) => prev || "Local demo mode");
    setMyUserId("demo-player"); // устанавливаем корректный ID для локального режима
  }

  // Initialize WS client: try real server with guest identity; fallback to mock
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const guest = getOrCreateDemoGuest();
    setMyUserId(guest.user_id);

    const god = !(params.get("god") === "0" || params.get("charged") === "0" || params.get("lite") === "1");

    // attempt server connect unless explicitly disabled via ?local=1
    const forceLocal = params.get("local") === "1";
    if (forceLocal) {
      wscRef.current = new MockWSClient(god) as unknown as WSClient;
      setConnectionMode("local");
      setStatus("Local demo mode");
      setMyUserId("demo-player"); // устанавливаем ID для локального режима
      return;
    }

  setStatus("Connecting to server...");
  // Set WS client immediately so children can subscribe safely
  wscRef.current = wsClient as unknown as WSClient;
  setConnectionMode("server");
    const timeoutMs = parseInt(params.get("connTimeout") || "2500", 10);
    let timeoutId: number | null = null;

    const fallbackToLocal = (reason: string) => {
      if (cancelled) return;
      console.warn("Demo: server connect fallback:", reason);
      wscRef.current = new MockWSClient(god) as unknown as WSClient;
      setConnectionMode("local");
      setStatus("Local demo mode");
      setMyUserId("demo-player"); // устанавливаем ID для локального режима
      cleanupWsListeners();
    };

    const handleConnected = () => {
      if (cancelled) return;
      setStatus("Authenticating guest...");
      wsClient.authenticate(guest.user_id);
    };
    const handleAuth = () => {
      if (cancelled) return;
      setStatus("Joining lobby...");
      // join first available room or create
      wsClient.getRooms();
    };
    const handleRooms = (data: { rooms: { room_id: string }[] }) => {
      if (cancelled) return;
      const roomId = data.rooms?.[0]?.room_id;
      if (roomId) {
        wsClient.joinRoom(roomId);
      } else {
        wsClient.createRoom();
      }
    };
    const handleRoomCreated = (room: { room_id: string }) => {
      if (cancelled) return;
      wsClient.joinRoom(room.room_id);
    };
    const handleJoined = (data: { room_id: string }) => {
      if (cancelled) return;
      setStatus("Starting server demo...");
      // For demo, request to start game immediately
      if (data?.room_id) {
        wsClient.startGame(data.room_id);
      }
    };
    const handleGameStarted = () => {
      if (cancelled) return;
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      setStatus("Connected to server");
    };
    const handleError = (e: any) => fallbackToLocal(e?.message || "socket error");

    function cleanupWsListeners() {
      try {
        wsClient.raw?.off("connected", handleConnected as any);
        wsClient.raw?.off("authenticated", handleAuth as any);
        wsClient.raw?.off("rooms_list", handleRooms as any);
        wsClient.raw?.off("room_created", handleRoomCreated as any);
        wsClient.raw?.off("joined_room", handleJoined as any);
        wsClient.raw?.off("game_started", handleGameStarted as any);
        wsClient.raw?.off("error", handleError as any);
      } catch {}
    }

    // wire listeners (using wrapper methods registers on same socket)
    wsClient.onConnected(handleConnected);
    wsClient.onAuthenticated(handleAuth);
    wsClient.onGetRooms(handleRooms as any);
    wsClient.onCreateRoom(handleRoomCreated as any);
    wsClient.onJoinRoom(handleJoined as any);
    wsClient.onGameStarted(handleGameStarted as any);
    wsClient.onError(handleError);

    // Start connect and set timeout
    try {
      wsClient.connect();
    } catch (e: any) {
      fallbackToLocal(e?.message || "connect thrown");
    }
    timeoutId = window.setTimeout(() => fallbackToLocal("timeout"), timeoutMs);

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
      cleanupWsListeners();
      // Don't disconnect global wsClient, as main app might reuse it; just leave listeners
    };
  }, []);

  const exit = () => {
    markDemoSeen();
    onExit();
  };

  // Countdown until demo end
  useEffect(() => {
    let raf: number;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setDemoEndsIn((prev) => {
        const v = prev - dt;
        if (v <= 0) {
          // auto-exit
          setTimeout(exit, 0);
          return 0;
        }
        return v;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // UI поверх канваса
  const ui = useMemo(() => (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-6">
      <div className="w-full flex justify-between items-start gap-3 flex-wrap">
        <div className="pointer-events-auto bg-black/60 text-white rounded px-3 py-2 font-montserrat text-sm shadow-lg">
          <div className="font-semibold">Full-power demo</div>
          <div className="opacity-80">Move the mouse to control your circle.</div>
          <div className="mt-1 text-xs opacity-70">Mode: {connectionMode === "server" ? "Server" : "Local"}{status ? ` • ${status}` : ""}</div>
        </div>
        <div className="pointer-events-none flex items-center gap-2 bg-black/50 text-white rounded px-3 py-2 font-montserrat shadow">
          <span className="opacity-80">Demo ends in</span>
          <span className="font-bold tabular-nums">{formatCountdown(demoEndsIn)}</span>
        </div>
        <button
          className="ml-auto pointer-events-auto bg-red-600 hover:bg-red-500 text-white rounded px-4 py-2 font-montserrat shadow"
          onClick={exit}
        >
          Continue to site
        </button>
      </div>
      <div className="pointer-events-none text-white/70 text-xs">Circle Mafia • Demo</div>
    </div>
  ), [connectionMode, status, demoEndsIn]);

  useEffect(() => () => {
    // cleanup при размонтировании
    // нет явного dispose, GC справится; offGameState сработает из GameCanvas
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <GameCanvas wsc={wscRef.current as WSClient} myUserId={myUserId} />
      <ScoreHUD wsc={wscRef.current as WSClient} />
      {ui}
    </div>
  );
};

export default DemoGame;
