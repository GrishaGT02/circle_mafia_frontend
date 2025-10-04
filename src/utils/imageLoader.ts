/**
 * Утилиты для асинхронной загрузки изображений с кэшированием и оптимизацией
 * Реализует preloading и кэширование для улучшения производительности
 */

// Кэш для загруженных изображений
const imageCache = new Map<string, string>();
const loadingPromises = new Map<string, Promise<string>>();

/**
 * Асинхронная загрузка изображения с кэшированием
 * @param importFn - функция динамического импорта изображения
 * @param cacheKey - ключ для кэширования
 * @returns Promise с URL изображения
 */
export const loadImageAsync = async (
  importFn: () => Promise<{default: string}>,
  cacheKey: string
): Promise<string> => {
  // Проверяем кэш
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey)!;
  }

  // Проверяем активные загрузки
  if (loadingPromises.has(cacheKey)) {
    return loadingPromises.get(cacheKey)!;
  }

  // Создаем промис для загрузки
  const loadingPromise = (async () => {
    try {
      const imageModule = await importFn();
      const imageUrl = imageModule.default;
      
      // Кэшируем результат
      imageCache.set(cacheKey, imageUrl);
      loadingPromises.delete(cacheKey);
      
      return imageUrl;
    } catch (error) {
      loadingPromises.delete(cacheKey);
      throw new Error(`Failed to load image ${cacheKey}: ${error}`);
    }
  })();

  loadingPromises.set(cacheKey, loadingPromise);
  return loadingPromise;
};

/**
 * Preload изображений для критически важных ресурсов
 * @param images - массив функций импорта изображений
 */
export const preloadImages = async (
  images: Array<{ importFn: () => Promise<{default: string}>; cacheKey: string }>
): Promise<void> => {
  try {
    await Promise.all(
      images.map(({ importFn, cacheKey }) =>
        loadImageAsync(importFn, cacheKey).catch((error) => {
          console.warn(`Preload failed for ${cacheKey}:`, error);
        })
      )
    );
  } catch (error) {
    console.warn("Some images failed to preload:", error);
  }
};

/**
 * Throttle функция для ограничения частоты вызовов
 * @param func - функция для throttling
 * @param delay - задержка в миллисекундах
 */
export const throttle = <T extends (...args: never[]) => void>(
  func: T,
  delay: number
): T => {
  let timeoutId: number | null = null;
  let lastExecTime = 0;
  
  return ((...args: Parameters<T>) => {
    const currentTime = Date.now();
    
    if (currentTime - lastExecTime > delay) {
      lastExecTime = currentTime;
      return func(...args);
    }
    
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      lastExecTime = Date.now();
      func(...args);
    }, delay - (currentTime - lastExecTime));
  }) as T;
};

/**
 * Debounce функция для отложенного выполнения
 * @param func - функция для debouncing
 * @param delay - задержка в миллисекундах
 */
export const debounce = <T extends (...args: never[]) => void>(
  func: T,
  delay: number
): T => {
  let timeoutId: number | null = null;
  
  return ((...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => func(...args), delay);
  }) as T;
};

/**
 * Очистка кэша изображений (для освобождения памяти)
 */
export const clearImageCache = (): void => {
  imageCache.clear();
  loadingPromises.clear();
};

/**
 * Получение статистики кэша
 */
export const getCacheStats = () => ({
  cachedImages: imageCache.size,
  loadingImages: loadingPromises.size,
});