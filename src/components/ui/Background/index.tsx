import React, { useCallback, useRef, useMemo } from "react";
import { loadImageAsync } from "../../../utils/imageLoader";

interface IBackground {
  bgBlack?: boolean;
  children: React.ReactNode | React.ReactElement;
}

const Background: React.FC<IBackground> = ({ children, bgBlack = false }) => {
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const animationFrameRef = useRef<number | null>(null);
  const lastCallTimeRef = useRef<number>(0);
  
  // Throttle для уменьшения частоты обновлений (60fps -> 30fps для фона)
  const THROTTLE_DELAY = 1000 / 30; // 30 FPS

  // Мемоизированная функция для обработки движения мыши с throttling
  const handleMouseMove = useCallback((e: MouseEvent) => {
    const now = Date.now();
    
    // Отменяем предыдущий frame если он еще не выполнился
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    // Throttling для уменьшения нагрузки на CPU
    if (now - lastCallTimeRef.current >= THROTTLE_DELAY) {
      lastCallTimeRef.current = now;
      
      // Используем requestAnimationFrame для плавности анимации
      animationFrameRef.current = requestAnimationFrame(() => {
        const { innerWidth, innerHeight } = window;
        const x = (e.clientX / innerWidth - 0.5) * 2;
        const y = (e.clientY / innerHeight - 0.5) * 2;

        const MAX_OFFSET = 30;

        setOffset({
          x: -x * MAX_OFFSET,
          y: -y * MAX_OFFSET,
        });
      });
    }
  }, [THROTTLE_DELAY]);

  React.useEffect(() => {
    // Добавляем passive listener для лучшей производительности
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      // Очищаем анимацию при размонтировании
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [handleMouseMove]);

  // Lazy loading фонового изображения
  const [backgroundImage, setBackgroundImage] = React.useState<string>('');
  
  React.useEffect(() => {
    if (!bgBlack) {
      // Асинхронная загрузка изображения для улучшения времени первого рендера
      loadImageAsync(
        () => import("../../../assets/Pattern.webp"),
        "background-pattern"
      )
        .then(setBackgroundImage)
        .catch((error) => {
          console.warn("Failed to load background image:", error);
        });
    }
  }, [bgBlack]);

  // Мемоизированные стили для предотвращения лишних пересчетов
  const backgroundStyles = useMemo(() => {
    if (bgBlack) {
      return { background: '#0a0a0a' };
    }
    
    return backgroundImage ? {
      backgroundImage: `url(${backgroundImage})`,
      backgroundPosition: `${offset.x}px ${offset.y}px`,
    } : {};
  }, [bgBlack, backgroundImage, offset.x, offset.y]);

  return (
    <div
      className="w-full min-h-screen bg-cover bg-repeat transition-transform duration-200 ease-out will-change-transform"
      style={backgroundStyles}
    >
      {children}
    </div>
  );
};

export default Background;
