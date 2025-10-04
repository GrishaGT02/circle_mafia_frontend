import React, { useState, useEffect } from 'react';
import { useMaintenanceContext } from '../../../context/MaintenanceContext';
import { AdminSession } from '../../../utils/adminPassword';
import { useAdminPanelHotkey, useEscapeKey } from '../../../hooks/useHotkeys';
import AdminPasswordInput from '../AdminPasswordInput';

/**
 * Панель администратора для управления режимом технического обслуживания
 * 
 * Архитектура безопасности:
 * - Доступ защищен паролем из переменных окружения (VITE_ADMIN_PASSWORD)
 * - Сессии администратора с автоматическим истечением (30 минут)
 * - Защита от брутфорса (5 попыток, блокировка на 15 минут)
 * - Логирование всех действий администратора
 * 
 * Логика активации Maintenance Mode:
 * 1. Пользователь нажимает "Admin Panel" -> отображается форма пароля
 * 2. При корректном пароле -> открывается панель управления
 * 3. Администратор может включить/выключить режим техобслуживания
 * 4. При ошибке пароля -> показывается сообщение об ошибке
 * 5. Сессия сохраняется до выхода или истечения времени
 */
const MaintenanceAdminPanel: React.FC = () => {
  const { state, enable, disable, updateMessage } = useMaintenanceContext();
  // Вспомогательные состояния для таймера
  const [untilInput, setUntilInput] = useState<string>(state.until || '');
  const [timeLeftMs, setTimeLeftMs] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);

  // Форматирует миллисекунды в HH:MM:SS
  const formatMs = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [tempMessage, setTempMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastAction, setLastAction] = useState<string>('');
  const [hotkeyHintVisible, setHotkeyHintVisible] = useState(false);

  /**
   * Обработчик горячей клавиши Ctrl+Shift+Insert
   * Переключает видимость админ-панели или формы пароля
   */
  const handleHotkeyToggle = () => {
    if (isAuthenticated) {
      // Если уже авторизован, выходим из панели
      handleLogout();
      setLastAction('Выход через горячую клавишу (Ctrl+Shift+Insert)');
    } else if (showPasswordInput) {
      // Если показана форма пароля, закрываем её
      handlePasswordCancel();
      setLastAction('Закрытие формы через горячую клавишу');
    } else {
      // Показываем форму пароля или сразу авторизуемся если сессия активна
      handleAdminAccess();
      setLastAction('Открытие панели через горячую клавишу (Ctrl+Shift+Insert)');
    }
    
    // Показываем hint о горячей клавише на 3 секунды
    setHotkeyHintVisible(true);
    setTimeout(() => setHotkeyHintVisible(false), 3000);
  };

  /**
   * Обработчик ESC для закрытия формы пароля
   */
  const handleEscapeClose = () => {
    if (showPasswordInput && !isAuthenticated) {
      handlePasswordCancel();
      setLastAction('Закрытие формы через ESC');
    }
  };

  // Подключаем горячие клавиши
  useAdminPanelHotkey(handleHotkeyToggle, true);
  useEscapeKey(handleEscapeClose, showPasswordInput && !isAuthenticated);

  /**
   * Проверяет существующую сессию при загрузке компонента
   * Автоматически аутентифицирует если сессия активна
   */
  useEffect(() => {
    const isValid = AdminSession.isSessionValid();
    setIsAuthenticated(isValid);

    if (isValid) {
      setTempMessage(state.message || '');
      console.info('Admin session restored from localStorage');
    }

    // Инициализация локального untilInput из state
    setUntilInput(state.until || '');
  }, [state.message, state.until]);

  // Обновляем обратный отсчёт каждую секунду
  useEffect(() => {
    let interval: number | undefined;

    const update = () => {
      if (!state.until) {
        setTimeLeftMs(null);
        setExpired(false);
        return;
      }

      const now = Date.now();
      const untilTs = new Date(state.until).getTime();
      const left = Math.max(0, untilTs - now);
      setTimeLeftMs(left);

      if (left <= 0) {
        setExpired(true);
      }
    };

    update();
    interval = window.setInterval(update, 1000);

    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, [state.until]);

  /**
   * Обработчик успешной авторизации
   * Вызывается после корректного ввода пароля
   */
  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
    setShowPasswordInput(false);
    setTempMessage(state.message || '');
    setLastAction('Успешная авторизация');
    
    console.info('Admin authenticated successfully');
  };

  /**
   * Обработчик выхода из админ-панели
   * Очищает сессию и сбрасывает состояние
   */
  const handleLogout = () => {
    AdminSession.clearSession();
    setIsAuthenticated(false);
    setTempMessage('');
    setLastAction('Выход из системы');
    
    console.info('Admin logged out');
  };

  /**
   * Обработчик отмены ввода пароля
   */
  const handlePasswordCancel = () => {
    setShowPasswordInput(false);
    setLastAction('Отмена авторизации');
  };

  /**
   * Обработчик попытки доступа к админ-панели
   * Показывает форму пароля если не авторизован
   */
  const handleAdminAccess = () => {
    if (AdminSession.isSessionValid()) {
      // Если сессия активна, сразу аутентифицируем
      handleAuthSuccess();
    } else {
      // Иначе показываем форму пароля
      setShowPasswordInput(true);
      setLastAction('Запрос авторизации');
    }
  };

  /**
   * Переключение режима технического обслуживания
   * Включает валидацию и логирование действий
   */
  const toggleMaintenanceMode = async () => {
    if (!isAuthenticated) {
      console.warn('Unauthorized attempt to toggle maintenance mode');
      return;
    }

    setIsLoading(true);
    const action = state.enabled ? 'disable' : 'enable';
    
    try {
      if (state.enabled) {
        disable();
        setLastAction('Режим техобслуживания отключен');
        console.info('Maintenance mode disabled by admin');
      } else {
        // Применяем сообщение и время перед включением режима
        const message = tempMessage.trim() || 'Система находится на техническом обслуживании. Пожалуйста, попробуйте позже.';
        // Если администратор задал время в поле — используем его, иначе оставляем undefined
        const untilValue = untilInput ? new Date(untilInput).toISOString() : undefined;
        enable(message, untilValue);
        setLastAction('Режим техобслуживания включен');
        console.info('Maintenance mode enabled by admin', { message });
      }
      
      // Небольшая задержка для пользовательского опыта
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error(`Error ${action}ing maintenance mode:`, error);
      setLastAction(`Ошибка при ${action === 'enable' ? 'включении' : 'отключении'} режима`);
    } finally {
      setIsLoading(false);
    }
  };

  // Обработчик установки времени вручную из поля ввода
  const handleSetUntil = () => {
    if (!isAuthenticated) return;
    if (!untilInput) return;
    updateMessage(tempMessage.trim() || state.message || '');
    // Сохраняем until в контексте
    // updateUntil импортирован? Мы имеем только updateMessage, поэтому используем enable/disable
    // Для простоты — если режим включён, обновим state через enable с текущим сообщением
    if (state.enabled) {
      enable(state.message, new Date(untilInput).toISOString());
      setLastAction('Установлено время завершения Maintenance Mode');
    } else {
      // Режим ещё не включён — просто обновим поле untilInput, toggleMaintenanceMode при включении возьмёт значение
      setLastAction('Время до запуска задано, включите режим чтобы оно вступило в силу');
    }
  };

  // Кнопка принудительного прекращения Maintenance Mode
  const handleForceStop = () => {
    if (!isAuthenticated) return;
    disable();
    setLastAction('Maintenance Mode принудительно остановлен администратором');
  };

  /**
   * Обновление сообщения техобслуживания
   * Включает валидацию и логирование изменений
   */
  const handleUpdateMessage = () => {
    if (!isAuthenticated) {
      console.warn('Unauthorized attempt to update maintenance message');
      return;
    }

    const newMessage = tempMessage.trim();
    if (newMessage !== state.message) {
      updateMessage(newMessage);
      setLastAction('Сообщение обновлено');
      console.info('Maintenance message updated by admin', { 
        oldMessage: state.message, 
        newMessage 
      });
    }
  };

  /**
   * Сброс к сообщению по умолчанию
   */
  const resetToDefaultMessage = () => {
    if (!isAuthenticated) return;

    const defaultMessage = 'Система находится на техническом обслуживании. Пожалуйста, попробуйте позже.';
    setTempMessage(defaultMessage);
    updateMessage(defaultMessage);
    setLastAction('Сброшено к стандартному сообщению');
    console.info('Maintenance message reset to default by admin');
  };

  /**
   * Форматирование времени последнего действия
   */
  const getFormattedTime = () => {
    return new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Если не авторизован, показываем только подсказки о горячих клавишах
  if (!isAuthenticated) {
    return (
      <>
        {/* Подсказка о горячей клавише */}
        {hotkeyHintVisible && (
          <div className="fixed top-16 right-4 z-[10002] bg-blue-900 border border-blue-500 rounded-lg p-3 shadow-2xl animate-pulse">
            <p className="font-montserrat text-blue-300 text-sm">
              💡 Hotkeys: <kbd className="bg-blue-800 px-2 py-1 rounded text-xs mr-1">Ctrl+Alt+A</kbd>
              <kbd className="bg-blue-800 px-2 py-1 rounded text-xs mr-1">Ctrl+Shift+P</kbd>
              <kbd className="bg-blue-800 px-2 py-1 rounded text-xs">Ctrl+Shift+Insert</kbd>
            </p>
          </div>
        )}
        
        {showPasswordInput && (
          <AdminPasswordInput
            onAuthSuccess={handleAuthSuccess}
            onCancel={handlePasswordCancel}
            title="Maintenance Admin"
            description="Enter password to access maintenance controls"
          />
        )}
      </>
    );
  }

  // Основная панель администратора
  return (
    <>
      {/* Подсказка о горячей клавише для авторизованных */}
      {hotkeyHintVisible && (
        <div className="fixed top-16 right-4 z-[10002] bg-green-900 border border-green-500 rounded-lg p-3 shadow-2xl animate-pulse">
          <p className="font-montserrat text-green-300 text-sm">
            ✅ Hotkeys: <kbd className="bg-green-800 px-2 py-1 rounded text-xs mr-1">Ctrl+Alt+A</kbd>
            <kbd className="bg-green-800 px-2 py-1 rounded text-xs mr-1">Ctrl+Shift+P</kbd>
            <kbd className="bg-green-800 px-2 py-1 rounded text-xs">Ctrl+Shift+Insert</kbd> to logout
          </p>
        </div>
      )}

  <div className="fixed top-4 right-4 z-[10001] bg-gray-900 border border-red-500 rounded-lg p-4 max-w-md shadow-2xl"
           title="Use Ctrl+Shift+Insert to toggle this panel">
        {/* Заголовок панели */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="font-bebas text-xl text-red-500">Admin Panel</h3>
            <div className="text-xs font-montserrat text-gray-400">
              {getFormattedTime()}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="bg-gray-800 text-gray-400 px-1 py-0.5 rounded text-xs font-montserrat"
                 title="Toggle hotkeys">
              Ctrl+Alt+A / Ctrl+Shift+P / Ctrl+Shift+Insert
            </kbd>
            <button
              onClick={handleLogout}
              className="font-montserrat text-gray-400 hover:text-white text-sm 
                         px-2 py-1 rounded hover:bg-gray-800 transition-colors"
              title="Logout (or use hotkeys: Ctrl+Alt+A, Ctrl+Shift+P, Ctrl+Shift+Insert)"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Статус режима */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <div 
              className={`w-3 h-3 rounded-full animate-pulse ${
                state.enabled ? 'bg-red-500' : 'bg-green-500'
              }`}
            />
            <span className="font-montserrat text-white text-sm">
              Maintenance Mode: {state.enabled ? 'ON' : 'OFF'}
            </span>
          </div>
          {/* Таймер обратного отсчёта */}
          {state.until && (
            <div className="text-xs font-montserrat text-gray-400 mt-1">
              {timeLeftMs !== null ? (
                expired ? (
                  <span className="text-yellow-300">Maintenance mode истёк — требуется повторная авторизация</span>
                ) : (
                  <span>Maintenance mode истекает через {formatMs(timeLeftMs)}</span>
                )
              ) : (
                <span>Время окончания: {new Date(state.until).toLocaleString()}</span>
              )}
            </div>
          )}

          {/* Последнее действие */}
          {lastAction && (
            <div className="text-xs font-montserrat text-gray-400 mt-1">
              Последнее действие: {lastAction}
            </div>
          )}
        </div>

        {/* Управление сообщением */}
        <div className="mb-4">
          <label className="block font-montserrat text-white text-sm mb-2">
            Maintenance Message:
          </label>
          <textarea
            value={tempMessage}
            onChange={(e) => setTempMessage(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded
                       font-montserrat text-white text-sm placeholder-gray-400
                       focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500
                       resize-none transition-colors"
            rows={3}
            placeholder="Enter maintenance message..."
            maxLength={500}
          />
          <div className="flex justify-between items-center mt-1">
            <div className="text-xs font-montserrat text-gray-500">
              {tempMessage.length}/500 символов
            </div>
          </div>
          
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleUpdateMessage}
              disabled={tempMessage.trim() === state.message || !tempMessage.trim()}
              className="font-montserrat text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700
                         disabled:bg-gray-600 disabled:cursor-not-allowed
                         text-white rounded transition-colors"
            >
              Update
            </button>
            <button
              onClick={resetToDefaultMessage}
              className="font-montserrat text-xs px-2 py-1 bg-gray-600 hover:bg-gray-700
                         text-white rounded transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Кнопка переключения режима */}
        <div className="space-y-2">
          {state.enabled ? (
            <button
              onClick={toggleMaintenanceMode}
              disabled={isLoading}
              className="w-full font-bebas text-sm py-2 px-4 bg-red-600 hover:bg-red-700
                         disabled:bg-gray-600 disabled:cursor-not-allowed
                         text-white rounded transition-colors shadow-lg
                         focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
              {isLoading ? 'Disabling...' : '🔴 Disable Maintenance'}
            </button>
          ) : (
            <button
              onClick={toggleMaintenanceMode}
              disabled={isLoading || !tempMessage.trim()}
              className="w-full font-bebas text-sm py-2 px-4 bg-white hover:bg-gray-100
                         disabled:bg-gray-600 disabled:cursor-not-allowed
                         text-black rounded transition-colors shadow-lg
                         focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-900"
              title={!tempMessage.trim() ? 'Введите сообщение перед включением режима' : ''}
            >
              {isLoading ? 'Enabling...' : '🟢 Enable Maintenance'}
            </button>
          )}
          {/* Поле для задания времени окончания и кнопки */}
          <div className="mt-2 flex gap-2 items-center">
            <input
              type="datetime-local"
              value={untilInput}
              onChange={(e) => setUntilInput(e.target.value)}
              className="bg-gray-800 border border-gray-600 text-sm text-white px-2 py-1 rounded"
            />
            <button
              onClick={handleSetUntil}
              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs"
            >
              Set time
            </button>
            <button
              onClick={handleForceStop}
              className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white rounded text-xs"
            >
              Прекратить Maintenance Mode
            </button>
          </div>
        </div>

        {/* Предупреждение для production */}
        {import.meta.env.PROD && (
          <div className="mt-4 p-2 bg-yellow-900 bg-opacity-50 border border-yellow-500 rounded text-center">
            <p className="font-montserrat text-yellow-300 text-xs">
              ⚠️ Production Environment
            </p>
          </div>
        )}

        {/* Информация о сессии и горячих клавишах */}
        <div className="mt-4 pt-3 border-t border-gray-700 space-y-2">
          <p className="font-montserrat text-gray-400 text-xs">
            Session active until logout or timeout (30min)
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-montserrat text-gray-500">
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-800 px-1 py-0.5 rounded">Ctrl+Alt+A</kbd>
              /
              <kbd className="bg-gray-800 px-1 py-0.5 rounded">Ctrl+Shift+P</kbd>
              /
              <kbd className="bg-gray-800 px-1 py-0.5 rounded">Ctrl+Shift+Insert</kbd>
              Toggle panel
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-800 px-1 py-0.5 rounded">ESC</kbd>
              Close dialogs
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default MaintenanceAdminPanel;
