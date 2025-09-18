/**
 * Хуки для оптимизации анимаций и производительности
 * Предоставляет инструменты для throttling, debouncing и контроля FPS
 */

import { useCallback, useRef, useEffect, useState } from "react";

/**
 * Хук для throttling функций
 * Ограничивает частоту вызовов функции для улучшения производительности
 * 
 * @param callback - функция для throttling
 * @param delay - задержка в миллисекундах
 * @returns throttled функция
 */
export const useThrottle = <T extends (...args: never[]) => void>(
  callback: T,
  delay: number
): T => {
  const lastCallTime = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);

  return useCallback(
    ((...args: Parameters<T>) => {
      const now = Date.now();
      
      // Если прошло достаточно времени с последнего вызова, выполняем сразу
      if (now - lastCallTime.current >= delay) {
        lastCallTime.current = now;
        return callback(...args);
      }
      
      // Иначе планируем выполнение с задержкой
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        lastCallTime.current = Date.now();
        callback(...args);
      }, delay - (now - lastCallTime.current));
    }) as T,
    [callback, delay]
  );
};

/**
 * Хук для debouncing функций
 * Откладывает выполнение функции до прекращения серии вызовов
 * 
 * @param callback - функция для debouncing
 * @param delay - задержка в миллисекундах
 * @returns debounced функция
 */
export const useDebounce = <T extends (...args: never[]) => void>(
  callback: T,
  delay: number
): T => {
  const timeoutRef = useRef<number | null>(null);

  return useCallback(
    ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    }) as T,
    [callback, delay]
  );
};

/**
 * Хук для контролируемого requestAnimationFrame
 * Позволяет ограничить FPS анимации для экономии ресурсов
 * 
 * @param callback - функция анимационного цикла
 * @param targetFps - желаемый FPS (по умолчанию 60)
 * @param enabled - включена ли анимация (по умолчанию true)
 */
export const useAnimationFrame = (
  callback: (deltaTime: number) => void,
  targetFps: number = 60,
  enabled: boolean = true
) => {
  const requestRef = useRef<number | undefined>(undefined);
  const previousTimeRef = useRef<number | undefined>(undefined);
  const frameInterval = 1000 / targetFps;
  
  const animate = useCallback((time: number) => {
    if (!enabled) {
      requestRef.current = requestAnimationFrame(animate);
      return;
    }
    
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current;
      
      // Ограничиваем FPS для экономии ресурсов
      if (deltaTime >= frameInterval) {
        callback(deltaTime);
        previousTimeRef.current = time;
      }
    } else {
      previousTimeRef.current = time;
    }
    
    requestRef.current = requestAnimationFrame(animate);
  }, [callback, enabled, frameInterval]);
  
  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [animate]);
  
  // Возвращаем функцию для остановки анимации
  return useCallback(() => {
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  }, []);
};

/**
 * Хук для отслеживания видимости страницы
 * Позволяет приостанавливать анимации когда пользователь переключается на другую вкладку
 * 
 * @returns текущее состояние видимости страницы
 */
export const usePageVisibility = (): boolean => {
  const [isVisible, setIsVisible] = useState<boolean>(!document.hidden);
  
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);
  
  return isVisible;
};

/**
 * Хук для optimized mouse tracking
 * Отслеживает позицию мыши с throttling для лучшей производительности
 * 
 * @param throttleMs - задержка throttling в миллисекундах (по умолчанию 16ms ≈ 60fps)
 * @returns текущая позиция мыши
 */
export const useMousePosition = (throttleMs: number = 16) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  const throttledSetPosition = useThrottle((e: MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY });
  }, throttleMs);
  
  useEffect(() => {
    window.addEventListener("mousemove", throttledSetPosition, { passive: true });
    
    return () => {
      window.removeEventListener("mousemove", throttledSetPosition);
    };
  }, [throttledSetPosition]);
  
  return mousePosition;
};

/**
 * Хук для измерения производительности
 * Отслеживает FPS и время рендера для анализа производительности
 * 
 * @returns объект с метриками производительности
 */
export const usePerformanceMonitor = () => {
  const frameCount = useRef(0);
  const lastFpsUpdate = useRef(Date.now());
  const [fps, setFps] = useState(0);
  const [renderTime, setRenderTime] = useState(0);
  
  const measureFrame = useCallback(() => {
    const now = Date.now();
    const startTime = performance.now();
    
    frameCount.current++;
    
    // Обновляем FPS каждую секунду
    if (now - lastFpsUpdate.current >= 1000) {
      setFps(frameCount.current);
      frameCount.current = 0;
      lastFpsUpdate.current = now;
    }
    
    // Измеряем время выполнения через nextTick
    Promise.resolve().then(() => {
      const endTime = performance.now();
      setRenderTime(endTime - startTime);
    });
  }, []);
  
  return {
    fps,
    renderTime,
    measureFrame,
  };
};