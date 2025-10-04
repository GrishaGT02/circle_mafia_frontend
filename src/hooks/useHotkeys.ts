import { useEffect, useCallback } from 'react';

/**
 * Хук для обработки горячих клавиш
 * Поддерживает комбинации клавиш с модификаторами (Ctrl, Shift, Alt)
 */

interface HotkeyOptions {
  /** Включена ли горячая клавиша */
  enabled?: boolean;
  /** Предотвращать ли поведение по умолчанию */
  preventDefault?: boolean;
  /** Останавливать ли всплытие события */
  stopPropagation?: boolean;
}

/**
 * Универсальный хук для обработки горячих клавиш
 * @param keys - Массив кодов клавиш или строка с комбинацией
 * @param callback - Функция, вызываемая при нажатии
 * @param options - Дополнительные опции
 */
export const useHotkey = (
  keys: string | string[],
  callback: () => void,
  options: HotkeyOptions = {}
) => {
  const { enabled = true, preventDefault = true, stopPropagation = true } = options;

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    // Поддерживаем как строку, так и массив комбинаций
    const keyList = Array.isArray(keys) ? keys : [keys];
    
    const pressedKeys = [];

    // Добавляем модификаторы
    if (event.ctrlKey) pressedKeys.push('ctrl');
    if (event.shiftKey) pressedKeys.push('shift');
    if (event.altKey) pressedKeys.push('alt');
    if (event.metaKey) pressedKeys.push('meta');

    // Добавляем основную клавишу - используем event.code для системных клавиш
    let keyName = event.key.toLowerCase();
    
    // Специальная обработка для клавиши Insert
    if (event.code === 'Insert' || event.key === 'Insert') {
      keyName = 'insert';
    }
    
    pressedKeys.push(keyName);

    const pressedString = pressedKeys.join('+');

    // Добавляем логирование для отладки
    console.log('Hotkey debug:', {
      event: {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey
      },
      pressed: pressedString,
      expected: keyList,
      keyList
    });

    // Проверяем каждую комбинацию из списка
    for (const keyString of keyList) {
      const normalizedKeys = keyString.toLowerCase().replace(/\s+/g, '');
      
      if (pressedString === normalizedKeys) {
        if (preventDefault) event.preventDefault();
        if (stopPropagation) event.stopPropagation();
        
        console.log('Hotkey triggered:', pressedString, 'from', keyString);
        callback();
        return; // Выходим после первого совпадения
      }
    }
  }, [keys, callback, enabled, preventDefault, stopPropagation]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, enabled]);
};

/**
 * Специализированный хук для админ-панели
 * Обрабатывает комбинации: Ctrl+Alt+A (основная), Ctrl+Shift+P, Ctrl+Shift+Insert
 */
export const useAdminPanelHotkey = (callback: () => void, enabled: boolean = true) => {
  // Несколько комбинаций для максимальной совместимости
  useHotkey(['ctrl+alt+a', 'ctrl+shift+p', 'ctrl+shift+insert'], callback, { 
    enabled,
    preventDefault: true,
    stopPropagation: true 
  });
};

/**
 * Хук для обработки ESC клавиши (закрытие модалов)
 */
export const useEscapeKey = (callback: () => void, enabled: boolean = true) => {
  useHotkey('escape', callback, { 
    enabled,
    preventDefault: false,
    stopPropagation: false 
  });
};

/**
 * Мультихотки - несколько комбинаций для одного действия
 */
export const useMultipleHotkeys = (
  keyMap: Record<string, () => void>,
  enabled: boolean = true
) => {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    const pressedKeys = [];
    if (event.ctrlKey) pressedKeys.push('ctrl');
    if (event.shiftKey) pressedKeys.push('shift');
    if (event.altKey) pressedKeys.push('alt');
    if (event.metaKey) pressedKeys.push('meta');
    pressedKeys.push(event.key.toLowerCase());

    const pressedString = pressedKeys.join('+');

    for (const [keyCombo, callback] of Object.entries(keyMap)) {
      const normalizedCombo = keyCombo.toLowerCase().replace(/\s+/g, '');
      
      if (pressedString === normalizedCombo) {
        event.preventDefault();
        event.stopPropagation();
        callback();
        break;
      }
    }
  }, [keyMap, enabled]);

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, enabled]);
};

export default {
  useHotkey,
  useAdminPanelHotkey,
  useEscapeKey,
  useMultipleHotkeys
};