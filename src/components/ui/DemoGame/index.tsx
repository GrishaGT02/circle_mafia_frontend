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

    // Создаем других демо-игроков (ботов) для более интересной игры
    const createDemoBot = (x: number, y: number, color: [number, number, number], mass: number = 20): PlayerData => ({
      x,
      y,
      mass,
      money: Math.floor(Math.random() * 50), // случайный счет
      color,
      shield_active: false,
      speed_boost_active: false,
      skills_used: Math.floor(Math.random() * 3),
      outside_zone: false,
      zone_damage_taken: 0,
      in_bonus_zone: false,
      bonus_multiplier: 1,
      bonus_zone_collected: Math.floor(Math.random() * 10),
      cooldowns: { teleport: 0, shield: 0, boost: 0 },
    });

    // Создаем ботов в разных местах карты
    const botConfigs = [
      { x: center - 300, y: center - 200, color: [80, 255, 80] as [number, number, number], mass: 18, id: "bot-1" },
      { x: center + 250, y: center - 150, color: [80, 80, 255] as [number, number, number], mass: 22, id: "bot-2" },
      { x: center - 100, y: center + 300, color: [255, 255, 80] as [number, number, number], mass: 16, id: "bot-3" },
      { x: center + 200, y: center + 200, color: [255, 150, 255] as [number, number, number], mass: 25, id: "bot-4" },
      { x: center - 400, y: center + 100, color: [150, 255, 150] as [number, number, number], mass: 19, id: "bot-5" },
    ];

    this.state = {
      map_info: { radius, player_count: 6, exepcted_players: 6 }, // обновляем количество игроков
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
      players: [
        { [this.myId]: me },
        ...botConfigs.map(bot => ({ 
          [bot.id]: createDemoBot(bot.x, bot.y, bot.color, bot.mass)
        }))
      ],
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
    const newX = me.x + dx;
    const newY = me.y + dy;
    
    // Проверяем границы карты
    const mapCenter = this.state.safe_zone.x;
    const mapRadius = this.state.safe_zone.radius - me.mass;
    const distFromCenter = Math.hypot(newX - mapCenter, newY - mapCenter);
    
    if (distFromCenter <= mapRadius) {
      // Позиция в пределах карты - разрешаем движение
      me.x = newX;
      me.y = newY;
    } else {
      // Ограничиваем движение границей карты
      const angle = Math.atan2(newY - mapCenter, newX - mapCenter);
      me.x = mapCenter + Math.cos(angle) * mapRadius;
      me.y = mapCenter + Math.sin(angle) * mapRadius;
    }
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

      // Логика ботов - простое движение и поедание еды
      this.state.players.forEach((playerObj) => {
        const playerId = Object.keys(playerObj)[0];
        if (playerId === this.myId) return; // пропускаем основного игрока
        
        const bot = playerObj[playerId] as PlayerData;
        
        // Простая логика движения бота к ближайшей еде
        const nearestFood = this.state.foods.reduce((nearest, food) => {
          const distToFood = Math.hypot(food.x - bot.x, food.y - bot.y);
          const distToNearest = nearest ? Math.hypot(nearest.x - bot.x, nearest.y - bot.y) : Infinity;
          return distToFood < distToNearest ? food : nearest;
        }, null as typeof this.state.foods[0] | null);

        if (nearestFood) {
          const dx = nearestFood.x - bot.x;
          const dy = nearestFood.y - bot.y;
          const dist = Math.hypot(dx, dy);
          
          if (dist > 0) {
            const speed = Math.max(0.5, 2.5 - bot.mass * 0.05); // скорость зависит от массы
            bot.x += (dx / dist) * speed;
            bot.y += (dy / dist) * speed;
            
            // Ограничиваем ботов границами карты
            const mapCenter = this.state.safe_zone.x;
            const mapRadius = this.state.safe_zone.radius - bot.mass;
            const distFromCenter = Math.hypot(bot.x - mapCenter, bot.y - mapCenter);
            if (distFromCenter > mapRadius) {
              const angle = Math.atan2(bot.y - mapCenter, bot.x - mapCenter);
              bot.x = mapCenter + Math.cos(angle) * mapRadius;
              bot.y = mapCenter + Math.sin(angle) * mapRadius;
            }
          }
        }
      });

      // Коллизии между игроками - большие едят меньших
      const playersForCollision = this.state.players.flatMap(obj => 
        Object.entries(obj).map(([id, data]) => ({ id, data: data as PlayerData }))
      );
      
      for (let i = 0; i < playersForCollision.length; i++) {
        for (let j = i + 1; j < playersForCollision.length; j++) {
          const player1 = playersForCollision[i];
          const player2 = playersForCollision[j];
          
          const dist = Math.hypot(player1.data.x - player2.data.x, player1.data.y - player2.data.y);
          const collisionDist = (player1.data.mass + player2.data.mass) * 0.6; // коллизия при пересечении
          
          if (dist < collisionDist) {
            // Определяем кто больше
            if (player1.data.mass > player2.data.mass * 1.2) {
              // player1 съедает player2
              player1.data.mass += player2.data.mass * 0.5;
              player1.data.money += player2.data.money * 0.5;
              
              // Респавн съеденного игрока (кроме основного игрока)
              if (player2.id !== this.myId) {
                // Респавн бота в случайном месте
                const center = this.state.safe_zone.x;
                const respawnRadius = this.state.safe_zone.radius * 0.3;
                const ang = Math.random() * Math.PI * 2;
                const rad = Math.random() * respawnRadius;
                player2.data.x = center + Math.cos(ang) * rad;
                player2.data.y = center + Math.sin(ang) * rad;
                player2.data.mass = 15 + Math.random() * 10; // случайная начальная масса
                player2.data.money = 0;
              } else {
                // Если съели основного игрока - респавн в центре
                player2.data.x = this.state.safe_zone.x;
                player2.data.y = this.state.safe_zone.y;
                player2.data.mass = this.godMode ? 35 : 25;
                player2.data.money = Math.max(0, player2.data.money - 20); // штраф за смерть
              }
            } else if (player2.data.mass > player1.data.mass * 1.2) {
              // player2 съедает player1
              player2.data.mass += player1.data.mass * 0.5;
              player2.data.money += player1.data.money * 0.5;
              
              // Респавн съеденного игрока
              if (player1.id !== this.myId) {
                const center = this.state.safe_zone.x;
                const respawnRadius = this.state.safe_zone.radius * 0.3;
                const ang = Math.random() * Math.PI * 2;
                const rad = Math.random() * respawnRadius;
                player1.data.x = center + Math.cos(ang) * rad;
                player1.data.y = center + Math.sin(ang) * rad;
                player1.data.mass = 15 + Math.random() * 10;
                player1.data.money = 0;
              } else {
                // Если съели основного игрока - респавн в центре
                player1.data.x = this.state.safe_zone.x;
                player1.data.y = this.state.safe_zone.y;
                player1.data.mass = this.godMode ? 35 : 25;
                player1.data.money = Math.max(0, player1.data.money - 20);
              }
            }
          }
        }
      }

      // Улучшенная логика поедания еды - сначала все игроки собирают "претензии" на еду
      const foodClaims: { foodIndex: number, playerId: string, distance: number }[] = [];
      const allPlayers = this.state.players.flatMap(obj => 
        Object.entries(obj).map(([id, data]) => ({ id, data: data as PlayerData }))
      );

      // Собираем все претензии на еду
      this.state.foods.forEach((food, foodIndex) => {
        allPlayers.forEach(player => {
          const dist = Math.hypot(food.x - player.data.x, food.y - player.data.y);
          const eatRadius = player.data.mass;
          
          if (dist <= eatRadius + food.mass) {
            foodClaims.push({ foodIndex, playerId: player.id, distance: dist });
          }
        });
      });

      // Сортируем претензии по расстоянию (ближайший игрок получает еду)
      foodClaims.sort((a, b) => a.distance - b.distance);
      
      const eatenFoodIndices = new Set<number>();
      const me = this.getMe();
      
      // Обрабатываем претензии
      foodClaims.forEach(claim => {
        if (eatenFoodIndices.has(claim.foodIndex)) return; // еда уже съедена
        
        const food = this.state.foods[claim.foodIndex];
        const player = allPlayers.find(p => p.id === claim.playerId);
        if (!player || !food) return;

        // Игрок получает еду
        const growthFactor = claim.playerId === this.myId ? 0.25 : 0.2; // игрок растет быстрее ботов
        const maxMass = claim.playerId === this.myId ? 60 : 50;
        
        player.data.mass = Math.min(player.data.mass + food.mass * growthFactor, maxMass);
        const gain = 1 * (player.data.bonus_multiplier || 1);
        player.data.money += gain;
        
        if (claim.playerId === this.myId) {
          this.foodsEaten += 1;
          player.data.bonus_zone_collected = this.foodsEaten;
        } else {
          player.data.bonus_zone_collected += 1;
        }
        
        eatenFoodIndices.add(claim.foodIndex);
      });

      // Удаляем съеденную еду
      this.state.foods = this.state.foods.filter((_, index) => !eatenFoodIndices.has(index));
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
