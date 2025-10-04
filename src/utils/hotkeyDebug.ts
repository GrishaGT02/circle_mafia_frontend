/**
 * Простая утилита для диагностики горячих клавиш
 * Временно добавляет глобальные слушатели для отладки
 */

let debugEnabled = false;

export const enableHotkeyDebug = () => {
  if (debugEnabled) return;
  debugEnabled = true;

  console.log('🔧 Hotkey debug enabled');

  const handleKeyDown = (event: KeyboardEvent) => {
    const modifiers = [];
    if (event.ctrlKey) modifiers.push('Ctrl');
    if (event.shiftKey) modifiers.push('Shift');
    if (event.altKey) modifiers.push('Alt');
    if (event.metaKey) modifiers.push('Meta');

    const combo = modifiers.length > 0 
      ? `${modifiers.join('+')}+${event.key}`
      : event.key;

    console.log('🔧 Key pressed:', {
      combo,
      key: event.key,
      code: event.code,
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      metaKey: event.metaKey,
      target: (event.target as HTMLElement)?.tagName || 'unknown',
      defaultPrevented: event.defaultPrevented
    });

    // Проверяем специфичные комбинации
    if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 'a') {
      console.log('🎯 DETECTED: Ctrl+Alt+A');
    }
    
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'p') {
      console.log('🎯 DETECTED: Ctrl+Shift+P');
    }
    
    if (event.ctrlKey && event.shiftKey && (event.key === 'Insert' || event.code === 'Insert')) {
      console.log('🎯 DETECTED: Ctrl+Shift+Insert');
    }
  };

  document.addEventListener('keydown', handleKeyDown, true);
  console.log('🔧 Global keydown listener added');

  // Автоматически отключаем через 30 секунд
  setTimeout(() => {
    document.removeEventListener('keydown', handleKeyDown, true);
    debugEnabled = false;
    console.log('🔧 Hotkey debug disabled automatically');
  }, 30000);
};

export const disableHotkeyDebug = () => {
  debugEnabled = false;
  console.log('🔧 Hotkey debug disabled');
};