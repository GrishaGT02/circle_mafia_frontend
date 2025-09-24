import React, { useEffect, useMemo, useRef, useState } from "react";
import type { IGameState, WSClient } from "../../../services/wsClient";

interface ScoreHUDProps {
  wsc: WSClient;
}

// Простой HUD для демо: отображает счёт, массу, количество съеденной еды, множитель и время
const ScoreHUD: React.FC<ScoreHUDProps> = ({ wsc }) => {
  const [score, setScore] = useState<number>(0);
  const [mass, setMass] = useState<number>(0);
  const [foods, setFoods] = useState<number>(0);
  const [mult, setMult] = useState<number>(1);
  const [time, setTime] = useState<number>(0);
  const [bump, setBump] = useState<boolean>(false);
  const prevScore = useRef<number>(0);

  useEffect(() => {
    if (!wsc || typeof (wsc as any).onGameState !== "function") return;
    const handler = (s: IGameState) => {
      // Находим первого игрока в массиве players независимо от ключа
      let me: any = undefined;
      for (const obj of s.players || []) {
        const id = Object.keys(obj || {})[0];
        if (id !== undefined) { me = (obj as any)[id]; break; }
      }
      if (!me) return;
      setScore(me.money ?? 0);
      setMass(me.mass ?? 0);
      setFoods(me.bonus_zone_collected ?? 0); // в демо используем это поле под «foods eaten»
      setMult(me.bonus_multiplier ?? 1);
      setTime(s.safe_zone?.game_time ?? 0);

      if ((me.money ?? 0) > prevScore.current) {
        setBump(true);
        prevScore.current = me.money ?? 0;
        // убираем эффект через 180мс
        setTimeout(() => setBump(false), 180);
      }
    };
    wsc.onGameState(handler);
    return () => {
      // @ts-ignore типы офф-слушателя совпадают по сигнатуре
      if (wsc && typeof (wsc as any).offGameState === "function") {
        wsc.offGameState(handler);
      }
    };
  }, [wsc]);

  // Анимация мигания: короткое повышение яркости/прозрачности при увеличении счёта
  const hudStyle = useMemo(
    () => ({
      animation: bump ? "cm-flicker 220ms ease" : "none",
    }),
    [bump]
  );

  return (
    <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20">
      <div
        className="pointer-events-auto bg-black/55 backdrop-blur-sm text-white rounded-lg px-4 py-2 font-montserrat text-sm flex gap-4"
        style={hudStyle as React.CSSProperties}
      >
        <div><span className="text-white/70">Score:</span> <span className="font-semibold">{score.toFixed(0)}</span></div>
        <div><span className="text-white/70">Mass:</span> <span className="font-semibold">{mass.toFixed(1)}</span></div>
        <div><span className="text-white/70">Foods:</span> <span className="font-semibold">{foods}</span></div>
        <div><span className="text-white/70">x</span><span className="font-semibold">{mult}</span></div>
        <div><span className="text-white/70">Time:</span> <span className="font-semibold">{time.toFixed(1)}s</span></div>
      </div>
    </div>
  );
};

export default ScoreHUD;

// Глобальная вставка keyframes через CSSOM может быть переусложнением.
// Оставим небольшой хак: добавить правила при первом импорте, если их нет.
declare const document: any;
(() => {
  try {
    const id = "cm-flicker-style";
    if (typeof document !== "undefined" && !document.getElementById(id)) {
      const style = document.createElement("style");
      style.id = id;
      style.textContent = `@keyframes cm-flicker { 0% { opacity: 0.7; filter: brightness(1); } 40% { opacity: 1; filter: brightness(1.25); } 100% { opacity: 1; filter: brightness(1); } }`;
      document.head.appendChild(style);
    }
  } catch { /* ignore */ }
})();
