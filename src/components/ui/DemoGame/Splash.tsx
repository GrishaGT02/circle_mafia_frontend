import React, { useEffect, useMemo, useState } from "react";

interface SplashProps {
  onDone: () => void;
}

const Splash: React.FC<SplashProps> = ({ onDone }) => {
  const [seconds, setSeconds] = useState<number>(10);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("fast") === "1") {
      onDone();
      return;
    }
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    const to = setTimeout(onDone, 10000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => { clearInterval(t); clearTimeout(to); };
  }, [onDone]);

  const cd = useMemo(() => Math.max(0, seconds), [seconds]);

  const progress = useMemo(() => {
    const total = 10;
    const clamped = Math.max(0, Math.min(total, cd));
    return 1 - clamped / total; // 0 -> 1
  }, [cd]);

  const circumference = 2 * Math.PI * 54; // r=54
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="relative w-full h-screen flex items-center justify-center" style={{ backgroundColor: "#2e120e" }}>
      {/* Центр: логотип + подпись */}
      <div className="relative flex items-center justify-center flex-col gap-5">        <img
          src="/logo.jpeg"
          alt="CHOW logo"
          className="w-[220px] h-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)]"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        {/* Убрали дублирующийся CHOW под логотипом */}
        <div className="text-[#F6EFCB] font-montserrat text-base sm:text-xl md:text-2xl lg:text-3xl font-semibold select-none drop-shadow-[0_0_18px_rgba(0,0,0,0.35)]">
          Full-power demo is loading…
        </div>
      </div>

      {/* Нижняя панель: прогресс-кольцо + текст */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4">
        <div className="relative w-[140px] h-[140px]">
          <svg width="140" height="140" viewBox="0 0 140 140" className="block">
            <circle cx="70" cy="70" r="54" stroke="rgba(119,57,48,0.25)" strokeWidth="8" fill="none" />
            <circle
              cx="70"
              cy="70"
              r="54"
              stroke="#773930"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 1000ms linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-[#F6EFCB] font-montserrat text-2xl">{cd}s</div>
          </div>
        </div>
        <div
          className="text-[#F6EFCB] font-montserrat text-base rounded px-4 py-2"
          aria-live="polite"
        >
          Matching players… starting in {cd}s
        </div>
      </div>

      {/* Подсказка про пропуск */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[#F6EFCB]/70 text-xs font-montserrat select-none">
        Press Enter to skip
      </div>
    </div>
  );
};

export default Splash;
