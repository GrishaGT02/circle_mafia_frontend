import Phaser from "phaser";
import type { IGameState, PlayerData, WSClient } from "../services/wsClient";

export const rgbToHex = (rgb: [number, number, number]) => {
  const [r, g, b] = rgb;
  return Phaser.Display.Color.GetColor(r, g, b);
}

export const formatTime = (seconds: number): string => {
  const totalSeconds = Math.floor(seconds); // убиваем дробную часть
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export const getLocalPlayer = (gameState: IGameState, user_id: string): PlayerData | null => {
  let myPlayer: PlayerData | null = null;
  if (gameState.players) {
    for (const obj of gameState.players) {
      const [id, data] = Object.entries(obj)[0];
      if (id === user_id) {
        myPlayer = data as PlayerData;
        return myPlayer
      }
    }
  }
  return null
}

export const drawBackground = (
  ctx: CanvasRenderingContext2D | null,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
  scale: number
) => {

  if (ctx) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    // ================= СЕТКА =================
    ctx.strokeStyle = "rgba(128,128,128,0.3)";
    ctx.lineWidth = 1;
    const gridSize = 50; // шаг сетки в координатах игры
    const offsetX = (-cameraX * scale) % (gridSize * scale);
    const offsetY = (-cameraY * scale) % (gridSize * scale);
    for (let x = offsetX; x < width; x += gridSize * scale) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offsetY; y < height; y += gridSize * scale) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

  }
}

// Конфиг визуализаций барьера и сейф-зоны
const BARRIER_CONFIG = {
  map: {
    stroke: "#10E5FF",
    lineWidth: 3,
    shadowBlur: 8,
    shadowColor: "rgba(0, 229, 255, 0.6)",
  },
  safe: {
    stroke: "#FF4D4F",
    lineWidth: 4,
    dash: [10, 6] as [number, number],
    glowBlur: 14,
    glowColor: "rgba(255, 77, 79, 0.9)",
    pulseAmplitude: 2, // добавка к толщине
    pulseSpeed: 1.5, // Гц
    dashSpeed: 60, // пикс/сек для lineDashOffset
    collisionGlow: "#FF6B6B", // цвет при столкновении
    collisionBlur: 20,
    collisionFadeSpeed: 0.05, // скорость затухания эффекта
  },
  dim: {
    color: "rgba(0,0,0,0.35)",
  },
  collision: {
    threshold: 5, // пикселей до границы для активации эффектов
    shakeIntensity: 2, // амплитуда тряски камеры
    shakeDuration: 300, // мс
  },
} as const;

// Глобальное состояние эффектов столкновения (избегаем пересчёта каждый кадр)
let collisionState = {
  intensity: 0, // 0-1, интенсивность эффекта
  shakeStart: 0, // timestamp начала тряски
  lastCollisionCheck: 0, // оптимизация: проверяем коллизию не каждый кадр
};

// Унифицированное описание барьера: оба визуальных слоя используют один и тот же круг
// Авторитетный источник — safe_zone (сервер управляет shrinking/перемещением)
// Предположение текущих координат: sz.x, sz.y — левый верхний угол, sz.radius — диаметр
const getBarrierCircle = (gameState: IGameState) => {
  const sz = gameState.safe_zone;
  const cx = sz.x + sz.radius / 2;
  const cy = sz.y + sz.radius / 2;
  const r = sz.radius / 2;
  return { cx, cy, r };
};

export const drawMap = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (!ctx) return;
  // Рисуем барьер по унифицированному кругу (совпадает с safe-zone)
  const { cx, cy, r } = getBarrierCircle(gameState);
  const centerX = (cx - cameraX) * scale;
  const centerY = (cy - cameraY) * scale;
  const radius = r * scale;

  ctx.save();
  ctx.strokeStyle = BARRIER_CONFIG.map.stroke;
  ctx.lineWidth = BARRIER_CONFIG.map.lineWidth;
  ctx.shadowColor = BARRIER_CONFIG.map.shadowColor;
  ctx.shadowBlur = BARRIER_CONFIG.map.shadowBlur;
  
  // Рисуем круглую границу карты
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
};

// Отдельный оверлей контура сейф-зоны, чтобы рендерить поверх игроков/объектов
export const drawSafeZoneOverlay = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (!ctx) return;
  const { cx, cy, r } = getBarrierCircle(gameState);
  const centerX = (cx - cameraX) * scale;
  const centerY = (cy - cameraY) * scale;
  const radius = r * scale;
  
  const now = performance.now();
  const pulse = Math.sin((now / 1000) * (Math.PI * 2) * BARRIER_CONFIG.safe.pulseSpeed) * 0.5 + 0.5;
  const animatedLineWidth = BARRIER_CONFIG.safe.lineWidth + pulse * BARRIER_CONFIG.safe.pulseAmplitude;
  const dashPeriod = BARRIER_CONFIG.safe.dash[0] + BARRIER_CONFIG.safe.dash[1];
  const dashOffset = -((now / 1000) * BARRIER_CONFIG.safe.dashSpeed) % dashPeriod;

  // Эффект столкновения
  const collisionGlow = collisionState.intensity > 0;
  const effectiveGlowBlur = collisionGlow 
    ? BARRIER_CONFIG.safe.collisionBlur * collisionState.intensity 
    : BARRIER_CONFIG.safe.glowBlur;
  const effectiveGlowColor = collisionGlow 
    ? BARRIER_CONFIG.safe.collisionGlow 
    : BARRIER_CONFIG.safe.glowColor;

  ctx.save();
  ctx.setLineDash(BARRIER_CONFIG.safe.dash);
  ctx.lineDashOffset = dashOffset;
  ctx.strokeStyle = BARRIER_CONFIG.safe.stroke;
  ctx.lineWidth = animatedLineWidth + (collisionState.intensity * 2);
  ctx.shadowColor = effectiveGlowColor;
  ctx.shadowBlur = effectiveGlowBlur;
  
  // Рисуем идеальный круг
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Затухание эффекта столкновения
  if (collisionState.intensity > 0) {
    collisionState.intensity = Math.max(0, collisionState.intensity - BARRIER_CONFIG.safe.collisionFadeSpeed);
  }
};

// Затемнение области вне сейф-зоны (рисовать после игроков и объектов)
export const drawOutsideDimOverlay = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (!ctx) return;
  // Затемняем всё, что вне барьера (один круг)
  const { cx, cy, r } = getBarrierCircle(gameState);
  const centerX = (cx - cameraX) * scale;
  const centerY = (cy - cameraY) * scale;
  const radius = r * scale;

  ctx.save();
  ctx.fillStyle = BARRIER_CONFIG.dim.color;

  // Заливаем большой прямоугольник, затем вырезаем круг барьера
  ctx.beginPath();
  // Берём охватывающий прямоугольник вокруг барьера (с запасом)
  const big = radius * 4;
  ctx.rect(centerX - big / 2, centerY - big / 2, big, big);
  ctx.fill();

  // Вырезаем внутренний круг барьера
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  
  ctx.restore();
};

export const drawBonusZones = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (!ctx) return;

  for (const bonus of gameState.bonus_zones) {
    if (!bonus) continue;

    // Переход на круглую бонус-зону.
    // Семантика как и раньше: bonus.x/y — левый верхний угол, bonus.radius — диаметр области.
    const centerX = ((bonus.x + bonus.radius / 2) - cameraX) * scale;
    const centerY = ((bonus.y + bonus.radius / 2) - cameraY) * scale;
    const circleRadius = (bonus.radius / 2) * scale;

    ctx.save();

    // === Заливка (полупрозрачная зелень) ===
    ctx.fillStyle = "rgba(0, 255, 128, 0.15)"; // нежно-зелёный с прозрачностью
    ctx.beginPath();
    ctx.arc(centerX, centerY, circleRadius, 0, Math.PI * 2);
    ctx.fill();

    // === Контрастная рамка ===
    ctx.strokeStyle = "rgba(0, 255, 128, 0.6)"; // более насыщенный зелёный
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
  }
};

// export const drawMap = (
//   ctx: CanvasRenderingContext2D | null,
//   gameState: IGameState,
//   cameraX: number,
//   cameraY: number,
//   scale: number
// ) => {
//   if (ctx) {
//     const mapRadius = gameState.map_info.radius;
//     ctx.beginPath();
//     ctx.rect(
//       (0 - cameraX) * scale,
//       (0 - cameraY) * scale,
//       mapRadius * scale,
//       mapRadius * scale
//     );
//     ctx.strokeStyle = "#fff";
//     ctx.lineWidth = 5;
//     ctx.stroke();
//   }
// }

export const drawFood = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (ctx) {
    for (const food of gameState.foods) {
      // Проверяем, находится ли еда внутри барьера
      if (!isInsideMapBoundary(gameState, food.x, food.y, food.mass)) {
        continue; // Пропускаем еду, которая за пределами
      }

      const [r, g, b] = food.color;
      ctx.beginPath();
      ctx.arc(
        (food.x - cameraX) * scale,
        (food.y - cameraY) * scale,
        // Math.sqrt(food.mass) * scale,
        food.mass * scale,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fill();
    }
  }
}

export const drawPlayers = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  user_id: string,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (ctx) {
    for (const obj of gameState.players) {
      const [id, data] = Object.entries(obj)[0];
      const player = data as PlayerData;

      // Проверяем, находится ли игрок внутри барьера (кроме текущего игрока)
      if (id !== user_id && !isInsideMapBoundary(gameState, player.x, player.y, player.mass)) {
        continue; // Пропускаем игроков, которые за пределами
      }

      const [r, g, b] = player.color;
      const radius = player.mass;

      ctx.beginPath();
      ctx.arc(
        (player.x - cameraX) * scale,
        (player.y - cameraY) * scale,
        radius * scale,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fill();

      // подпись
      ctx.fillStyle = "white";
      ctx.font = "14px Arial";
      ctx.textAlign = "center";
      ctx.fillText(
        id === user_id ? "YOU" : id,
        (player.x - cameraX) * scale,
        (player.y - radius - 5 - cameraY) * scale
      );
    }
  }
}

export const movePlayer = (
  gameState: IGameState | null,
  user_id: string,
  wsc: WSClient,
  mouse: { current: { x: number, y: number } },
  gameIsInit: boolean
) => {

  if (!gameIsInit) return;
  if (!gameState) return;

  const myPlayer = getLocalPlayer(gameState, user_id)
  if (!myPlayer) return;

  // считаем вектор "от центра к мышке"
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;

  const dx = mouse.current.x - centerX;
  const dy = mouse.current.y - centerY;

  const dist = Math.sqrt(dx * dx + dy * dy);

  // нормализуем
  const nx = dx / dist
  const ny = dy / dist

  // скорость (можно завязать на массу игрока)
  const speed = 2;

  // вычисляем новые координаты
  const newX = myPlayer.x + nx * speed;
  const newY = myPlayer.y + ny * speed;

  // применяем ограничение движения внутри барьера (единый круг)
  const constrainedPos = constrainPlayerToMap(gameState, newX, newY, myPlayer.mass);
  
  // если позиция была ограничена, вычисляем скорректированное движение
  let finalDx = nx * speed;
  let finalDy = ny * speed;
  
  if (constrainedPos.wasConstrained) {
    // вычисляем фактическое движение после ограничения
    finalDx = constrainedPos.x - myPlayer.x;
    finalDy = constrainedPos.y - myPlayer.y;
    
    // если движение слишком мало, останавливаем игрока
    const actualMovement = Math.sqrt(finalDx * finalDx + finalDy * finalDy);
    if (actualMovement < 0.1) {
      finalDx = 0;
      finalDy = 0;
    }
  }

  // шлём на сервер только если есть реальное движение
  if (Math.abs(finalDx) > 0.01 || Math.abs(finalDy) > 0.01) {
    wsc.move(finalDx, finalDy);
  }
}

// Проверка коллизии игрока с круглым барьером safe-zone
export const checkSafeZoneCollision = (
  gameState: IGameState,
  playerX: number,
  playerY: number,
  playerRadius: number
): { isColliding: boolean; distance: number; penetration: number } => {
  const sz = gameState.safe_zone;
  const safeCenterX = sz.x + sz.radius / 2;
  const safeCenterY = sz.y + sz.radius / 2;
  const safeRadius = sz.radius / 2;
  
  // Расстояние от центра игрока до центра safe-zone
  const dx = playerX - safeCenterX;
  const dy = playerY - safeCenterY;
  const distanceToCenter = Math.sqrt(dx * dx + dy * dy);
  
  // Проверяем, выходит ли игрок за границы safe-zone
  const playerEdgeDistance = distanceToCenter + playerRadius;
  const isColliding = playerEdgeDistance > safeRadius;
  const penetration = Math.max(0, playerEdgeDistance - safeRadius);
  
  return {
    isColliding,
    distance: distanceToCenter,
    penetration
  };
};

// Проверка коллизии игрока с круглой границей карты
export const checkMapBoundaryCollision = (
  gameState: IGameState,
  playerX: number,
  playerY: number,
  playerRadius: number
): { isColliding: boolean; distance: number; penetration: number } => {
  const { cx, cy, r } = getBarrierCircle(gameState);
  
  // Расстояние от центра игрока до центра карты
  const dx = playerX - cx;
  const dy = playerY - cy;
  const distanceToCenter = Math.sqrt(dx * dx + dy * dy);
  
  // Проверяем, выходит ли игрок за границы карты
  const playerEdgeDistance = distanceToCenter + playerRadius;
  const isColliding = playerEdgeDistance > r;
  const penetration = Math.max(0, playerEdgeDistance - r);
  
  return {
    isColliding,
    distance: distanceToCenter,
    penetration
  };
};

// Ограничение движения игрока внутри круглой карты
export const constrainPlayerToMap = (
  gameState: IGameState,
  playerX: number,
  playerY: number,
  playerRadius: number
): { x: number; y: number; wasConstrained: boolean } => {
  const { cx, cy, r } = getBarrierCircle(gameState);
  
  // Расстояние от центра игрока до центра карты
  const dx = playerX - cx;
  const dy = playerY - cy;
  const distanceToCenter = Math.sqrt(dx * dx + dy * dy);
  
  // Максимальное расстояние, на которое может уйти центр игрока (радиус карты минус радиус игрока)
  const maxDistance = r - playerRadius;
  
  if (distanceToCenter > maxDistance) {
    // Игрок выходит за границы, нормализуем его позицию
    const normalizedX = dx / distanceToCenter;
    const normalizedY = dy / distanceToCenter;
    
    return {
      x: cx + normalizedX * maxDistance,
      y: cy + normalizedY * maxDistance,
      wasConstrained: true
    };
  }
  
  return {
    x: playerX,
    y: playerY,
    wasConstrained: false
  };
};

// Проверка, находится ли точка внутри круглой карты (для спавна еды)
export const isInsideMapBoundary = (
  gameState: IGameState,
  x: number,
  y: number,
  margin: number = 0
): boolean => {
  const { cx, cy, r } = getBarrierCircle(gameState);
  const mapCenterX = cx;
  const mapCenterY = cy;
  const mapRadius = r - margin;
  
  const dx = x - mapCenterX;
  const dy = y - mapCenterY;
  const distanceToCenter = Math.sqrt(dx * dx + dy * dy);
  
  return distanceToCenter <= mapRadius;
};

// Ограничение движения игрока внутри круглого барьера
export const constrainPlayerToSafeZone = (
  gameState: IGameState,
  playerX: number,
  playerY: number,
  playerRadius: number
): { x: number; y: number; wasConstrained: boolean } => {
  const sz = gameState.safe_zone;
  const safeCenterX = sz.x + sz.radius / 2;
  const safeCenterY = sz.y + sz.radius / 2;
  const safeRadius = sz.radius / 2;
  
  // Расстояние от центра игрока до центра safe-zone
  const dx = playerX - safeCenterX;
  const dy = playerY - safeCenterY;
  const distanceToCenter = Math.sqrt(dx * dx + dy * dy);
  
  // Максимальное расстояние, на которое может уйти центр игрока (радиус барьера минус радиус игрока)
  const maxDistance = safeRadius - playerRadius;
  
  if (distanceToCenter > maxDistance) {
    // Игрок выходит за границы, нормализуем его позицию
    const normalizedX = dx / distanceToCenter;
    const normalizedY = dy / distanceToCenter;
    
    return {
      x: safeCenterX + normalizedX * maxDistance,
      y: safeCenterY + normalizedY * maxDistance,
      wasConstrained: true
    };
  }
  
  return {
    x: playerX,
    y: playerY,
    wasConstrained: false
  };
};

// Обновление эффектов столкновения и тряски камеры (вызывать каждый кадр)
export const updateCollisionEffects = (
  gameState: IGameState,
  localPlayer: PlayerData | null
): { shakeX: number; shakeY: number } => {
  const now = performance.now();
  let shakeX = 0;
  let shakeY = 0;
  
  // Оптимизация: проверяем коллизию не каждый кадр
  if (now - collisionState.lastCollisionCheck > 16) { // ~60 FPS
    collisionState.lastCollisionCheck = now;
    
    if (localPlayer) {
      // Проверяем столкновение с границей карты (основной барьер)
      const collision = checkMapBoundaryCollision(gameState, localPlayer.x, localPlayer.y, localPlayer.mass);
      
      if (collision.isColliding) {
        // Активируем эффект столкновения
        if (collisionState.intensity < 0.3) { // избегаем частого пересчёта
          collisionState.intensity = Math.min(1.0, collision.penetration / BARRIER_CONFIG.collision.threshold);
          collisionState.shakeStart = now;
        }
      }
    }
  }
  
  // Эффект тряски камеры
  if (now - collisionState.shakeStart < BARRIER_CONFIG.collision.shakeDuration && collisionState.intensity > 0) {
    const shakeProgress = (now - collisionState.shakeStart) / BARRIER_CONFIG.collision.shakeDuration;
    const shakeStrength = (1 - shakeProgress) * collisionState.intensity;
    
    shakeX = (Math.random() - 0.5) * BARRIER_CONFIG.collision.shakeIntensity * shakeStrength;
    shakeY = (Math.random() - 0.5) * BARRIER_CONFIG.collision.shakeIntensity * shakeStrength;
  }
  
  return { shakeX, shakeY };
};


