import React, { useEffect, useMemo, useRef, useState } from "react";

interface SplashProps {
  onDone: () => void;
}

const Splash: React.FC<SplashProps> = ({ onDone }) => {
  const [seconds, setSeconds] = useState<number>(10);
  // Список демо-изображений (путь из public/, поэтому доступны по /filename)
  const demoImages = useMemo(
    () => [
      "/BCO.2d83da7c-6157-4808-a2c8-9aeafb883dcb.png",
      "/BCO.168b374f-e8d6-4ebd-81e9-822a0ff614c3.png",
      "/BCO.d7416468-33b5-48c6-8ba8-7f8b1c169031.png",
      "/BCO.098225aa-afd7-48b5-b245-6efb64e54573.png",
      "/BCO.cd1ddfaf-7396-4845-98f3-dbc44fe3632d.png",
      "/BCO.50a9fba4-6d59-46a0-9927-895cdb1bf38a.png",
    ],
    []
  );
  // Текущее и предыдущее изображение для плавной смены
  const [currentSrc, setCurrentSrc] = useState<string>(demoImages[0] || "/logo.jpeg");
  const [prevSrc, setPrevSrc] = useState<string>("");
  const [showPrev, setShowPrev] = useState<boolean>(false);
  const fadeTimeoutRef = useRef<number | null>(null);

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

  // Предзагрузка изображений для мгновенной смены
  useEffect(() => {
    demoImages.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [demoImages]);

  const cd = useMemo(() => Math.max(0, seconds), [seconds]);

  const progress = useMemo(() => {
    const total = 10;
    const clamped = Math.max(0, Math.min(total, cd));
    return 1 - clamped / total; // 0 -> 1
  }, [cd]);

  const circumference = 2 * Math.PI * 54; // r=54
  const dashOffset = circumference * (1 - progress);

  // Индекс изображения меняется каждые 2 секунды: 0..5 в течение 10с
  const imageIndex = useMemo(() => {
    const elapsed = 10 - cd; // 0..10
    const idx = Math.floor(elapsed / 2); // 0,1,2,3,4,5
    return Math.max(0, Math.min(demoImages.length - 1, idx));
  }, [cd, demoImages.length]);

  // Плавная смена изображения при изменении индекса
  useEffect(() => {
    const next = demoImages[imageIndex] || "/logo.jpeg";
    if (next === currentSrc) return;
    setPrevSrc(currentSrc);
    setCurrentSrc(next);
    setShowPrev(true);
    if (fadeTimeoutRef.current) window.clearTimeout(fadeTimeoutRef.current);
    fadeTimeoutRef.current = window.setTimeout(() => setShowPrev(false), 320);
    return () => {
      if (fadeTimeoutRef.current) window.clearTimeout(fadeTimeoutRef.current);
    };
  }, [imageIndex, demoImages, currentSrc]);

  return (
    <div className="relative w-full h-screen flex items-center justify-center" style={{ backgroundColor: "#ce201e" }}>
      {/* Центр: логотип/бренд + подпись */}
      <div className="relative flex items-center justify-center flex-col gap-4">
        {/* Контейнер фиксированного размера, чтобы не было сдвигов лэйаута */}
        <div className="relative w-[240px] h-[240px]">
          {/* Текущее изображение */}
          <img
            key={currentSrc}
            src={currentSrc}
            alt="CHOW demo"
            className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] transition-opacity duration-300 opacity-100"
            onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/logo.jpeg"; }}
          />
          {/* Предыдущее изображение для кроссфейда */}
          {showPrev && prevSrc && (
            <img
              key={prevSrc}
              src={prevSrc}
              alt="CHOW demo prev"
              className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] transition-opacity duration-300 opacity-0"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/logo.jpeg"; }}
            />
          )}
        </div>
        {/* Бренд CHOW под лого */}
        <div className="text-[#F6EFCB] font-montserrat font-extrabold select-none drop-shadow-[0_0_18px_rgba(0,0,0,0.35)] tracking-wide text-3xl sm:text-4xl md:text-5xl lg:text-6xl">
          CHOW
        </div>
        {/* Подпись под логотипом */}
        <div className="text-[#F6EFCB] font-montserrat text-base sm:text-xl md:text-2xl lg:text-3xl font-semibold select-none drop-shadow-[0_0_18px_rgba(0,0,0,0.35)] text-center">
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
