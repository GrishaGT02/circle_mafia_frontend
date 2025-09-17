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

export const drawMap = (
  ctx: CanvasRenderingContext2D | null,
  gameState: IGameState,
  cameraX: number,
  cameraY: number,
  scale: number
) => {
  if (!ctx) return;

  const mapRadius = gameState.map_info.radius;
  const safeZoneRadius = gameState.safe_zone.radius;
  const x = (0 - cameraX) * scale;
  const y = (0 - cameraY) * scale;
  let w = mapRadius * scale;
  let h = mapRadius * scale;
  if (mapRadius !== safeZoneRadius) {
    w = safeZoneRadius * scale
    h = safeZoneRadius * scale
  }

  ctx.save();

  // === Основная рамка ===
  ctx.strokeStyle = "#000"; // неоновый голубой
  ctx.lineWidth = 10;
  ctx.strokeRect(x, y, w, h);

  // === Глитч-эффект на границах ===
  const glitchCount = 80; // количество "шумных" сегментов
  for (let i = 0; i < glitchCount; i++) {
    const side = Math.floor(Math.random() * 4); // выбираем сторону (0=top,1=right,2=bottom,3=left)
    const glitchLength = 10 + Math.random() * 30; // длина сегмента
    const glitchOffset = Math.random() * (side % 2 === 0 ? w : h); // смещение вдоль стороны

    // позиция сегмента
    let gx = x;
    let gy = y;

    if (side === 0) { // top
      gx += glitchOffset;
      gy = y - 1;
    } else if (side === 1) { // right
      gx = x + w + 1;
      gy += glitchOffset;
    } else if (side === 2) { // bottom
      gx += glitchOffset;
      gy = y + h + 1;
    } else if (side === 3) { // left
      gx = x - 1;
      gy += glitchOffset;
    }

    // случайный цвет (киберпанк-палитра)
    // const colors = [];
    const colors = [
      "#ffe5e6", // очень светлый розово-белый
      "#ffb3b5", // нежно-розовый
      "#ff8083", // светло-красный
      "#ff6467", // основной тон
      "#e64a4d",  // более глубокий акцент
      "#0ff",
    ];
    ctx.strokeStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.lineWidth = Math.floor(1 + Math.random() * 6);;

    ctx.beginPath();
    if (side === 0 || side === 2) {
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + glitchLength, gy);
    } else {
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + glitchLength);
    }
    ctx.stroke();
  }

  // === Зернистость вдоль рамки ===
  const noiseCount = 300;
  for (let i = 0; i < noiseCount; i++) {
    const side = Math.floor(Math.random() * 4);
    let nx = x;
    let ny = y;

    if (side === 0) {
      nx += Math.random() * w;
      ny = y - 2;
    } else if (side === 1) {
      nx = x + w + 2;
      ny += Math.random() * h;
    } else if (side === 2) {
      nx += Math.random() * w;
      ny = y + h + 2;
    } else if (side === 3) {
      nx = x - 2;
      ny += Math.random() * h;
    }

    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.3})`;
    ctx.fillRect(nx, ny, 1, 1);
  }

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

    const bx = (bonus.x - cameraX) * scale;
    const by = (bonus.y - cameraY) * scale;
    const size = bonus.radius * scale;

    ctx.save();

    // === Заливка (полупрозрачная зелень) ===
    ctx.fillStyle = "rgba(0, 255, 128, 0.15)"; // нежно-зелёный с прозрачностью
    ctx.fillRect(bx, by, size, size);

    // === Контрастная рамка ===
    ctx.strokeStyle = "rgba(0, 255, 128, 0.6)"; // более насыщенный зелёный
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, size, size);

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
  // const nx = Math.round(dx / dist)
  // const ny = Math.round(dy / dist)
  const nx = dx / dist
  const ny = dy / dist

  // скорость (можно завязать на массу игрока)
  const speed = 2;

  // новые координаты
  // const newX = myPlayer.x + nx * speed;
  // const newY = myPlayer.y + ny * speed;

  // шлём на сервер (или обновляем локально для теста)
  wsc.move(nx * speed, ny * speed)
}


