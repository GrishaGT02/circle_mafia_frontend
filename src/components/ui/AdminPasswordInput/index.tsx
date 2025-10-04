import React, { useState, useEffect, useCallback } from 'react';
import { AdminSession } from '../../../utils/adminPassword';
import { useEscapeKey } from '../../../hooks/useHotkeys';

/**
 * Интерфейс пропсов компонента AdminPasswordInput
 */
interface AdminPasswordInputProps {
  /** Колбэк при успешной авторизации */
  onAuthSuccess: () => void;
  /** Колбэк при отмене */
  onCancel?: () => void;
  /** Заголовок компонента */
  title?: string;
  /** Описание */
  description?: string;
}

/**
 * Типы ошибок валидации пароля
 */
type PasswordErrorType = 'invalid' | 'blocked' | 'empty' | 'network' | null;

/**
 * Компонент для ввода пароля администратора
 * 
 * Функциональность:
 * - Безопасная валидация пароля через переменные окружения
 * - Защита от брутфорса с блокировкой на 15 минут после 5 неудачных попыток
 * - Управление сессиями с автоматическим истечением (30 минут)
 * - Визуальная обратная связь о состоянии аутентификации
 * - Автоматическая проверка существующих активных сессий
 * 
 * Безопасность:
 * - Пароль задается через VITE_ADMIN_PASSWORD в .env файле
 * - Все попытки входа логируются и ограничиваются
 * - Токены сессий генерируются криптографически безопасно
 * - LocalStorage используется для персистентного хранения состояния
 */
const AdminPasswordInput: React.FC<AdminPasswordInputProps> = ({
  onAuthSuccess,
  onCancel,
  title = "Admin Access",
  description = "Enter administrator password to continue"
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<PasswordErrorType>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [timeUntilUnlock, setTimeUntilUnlock] = useState(0);

  /**
   * Получение пароля администратора из переменных окружения
   * Включает валидацию наличия и сложности пароля
   */
  const getAdminPassword = (): string => {
    const envPassword = import.meta.env.VITE_ADMIN_PASSWORD;
    
    if (!envPassword) {
      console.error('VITE_ADMIN_PASSWORD not configured in environment variables');
      throw new Error('Admin password not configured');
    }
    
    // Проверка минимальной сложности пароля в production
    if (import.meta.env.PROD && envPassword.length < 8) {
      console.warn('Admin password should be at least 8 characters in production');
    }
    
    return envPassword;
  };

  /**
   * Получение детализированного сообщения об ошибке
   */
  const getErrorMessage = (errorType: PasswordErrorType, attemptsLeft?: number): string => {
    switch (errorType) {
      case 'invalid':
        return attemptsLeft !== undefined 
          ? `Неверный пароль. Осталось попыток: ${attemptsLeft}`
          : 'Неверный пароль';
      case 'blocked':
        return `Превышено количество попыток. Вход заблокирован на ${formatTimeUntilUnlock(timeUntilUnlock)}`;
      case 'empty':
        return 'Пожалуйста, введите пароль';
      case 'network':
        return 'Ошибка проверки пароля. Попробуйте позже';
      default:
        return '';
    }
  };

  /**
   * Обновляет состояние блокировки и времени до разблокировки
   */
  const updateBlockStatus = useCallback(() => {
    const blocked = AdminSession.isLoginBlocked();
    const timeLeft = AdminSession.getTimeUntilUnlock();
    
    setIsBlocked(blocked);
    setTimeUntilUnlock(timeLeft);
    
    // Очищаем ошибку блокировки если время истекло
    if (!blocked && error === 'blocked') {
      setError(null);
    }
  }, [error]);

  /**
   * Форматирует время до разблокировки в человекочитаемый формат
   */
  const formatTimeUntilUnlock = (ms: number): string => {
    const minutes = Math.ceil(ms / (1000 * 60));
    const seconds = Math.ceil((ms % (1000 * 60)) / 1000);
    
    if (minutes > 1) {
      return `${minutes} минут${minutes === 1 ? 'у' : ''}`;
    } else {
      return `${seconds} секунд${seconds === 1 ? 'у' : ''}`;
    }
  };

  /**
   * Валидация пароля администратора
   * Включает проверку на блокировку, пустое значение и корректность пароля
   */
  const validateAdminPassword = (inputPassword: string): { isValid: boolean; errorType: PasswordErrorType; attemptsLeft?: number } => {
    // Проверка блокировки
    if (isBlocked) {
      return { isValid: false, errorType: 'blocked' };
    }

    // Проверка на пустое значение
    if (!inputPassword.trim()) {
      return { isValid: false, errorType: 'empty' };
    }

    try {
      const adminPassword = getAdminPassword();
      const isPasswordCorrect = inputPassword === adminPassword;
      
      if (!isPasswordCorrect) {
        // Увеличиваем счетчик неудачных попыток
        const attempts = AdminSession.incrementLoginAttempts();
        const remainingAttempts = Math.max(0, 5 - attempts);
        
        return { 
          isValid: false, 
          errorType: 'invalid', 
          attemptsLeft: remainingAttempts 
        };
      }

      return { isValid: true, errorType: null };
    } catch (err) {
      console.error('Password validation error:', err);
      return { isValid: false, errorType: 'network' };
    }
  };

  /**
   * Обработка отправки формы аутентификации
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Повторная проверка блокировки перед валидацией
    updateBlockStatus();
    
    if (isBlocked) {
      setError('blocked');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const validation = validateAdminPassword(password);
      
      if (validation.isValid) {
        // Успешная аутентификация: создаем сессию
        const sessionToken = AdminSession.createSessionToken(password);
        AdminSession.saveSession(sessionToken);
        
        // Очищаем форму и уведомляем о успехе
        setPassword('');
        onAuthSuccess();
        
        console.info('Admin authentication successful');
      } else {
        // Обработка различных типов ошибок
        setError(validation.errorType);
        
        // Обновляем статус блокировки после неудачной попытки
        if (validation.errorType === 'invalid') {
          updateBlockStatus();
        }
        
        console.warn(`Admin authentication failed: ${validation.errorType}`);
      }
    } catch (err) {
      console.error('Authentication process error:', err);
      setError('network');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Обработка изменения пароля с автоматической очисткой ошибок
   */
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    
    // Очищаем ошибки при начале ввода
    if (error && newPassword.length > 0) {
      setError(null);
    }
  };

  /**
   * Эффект для периодического обновления состояния блокировки
   */
  useEffect(() => {
    updateBlockStatus();
    
    // Обновляем состояние каждую секунду для точного отображения времени
    const interval = setInterval(updateBlockStatus, 1000);

    return () => clearInterval(interval);
  }, [updateBlockStatus]);

  /**
   * Проверка активной сессии при монтировании компонента
   * Если сессия уже активна, автоматически аутентифицируем пользователя
   */
  useEffect(() => {
    if (AdminSession.isSessionValid()) {
      console.info('Existing admin session found, auto-authenticating');
      onAuthSuccess();
    }
  }, [onAuthSuccess]);

  /**
   * Обработка ESC клавиши для закрытия формы
   */
  const handleEscapeClose = useCallback(() => {
    if (onCancel) {
      onCancel();
    }
  }, [onCancel]);

  // Подключаем ESC клавишу для закрытия формы
  useEscapeKey(handleEscapeClose, !!onCancel);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[10003]">
      <div className="bg-gray-900 border border-red-500 rounded-lg p-8 max-w-md w-full mx-4">
        {/* Заголовок */}
        <div className="text-center mb-6">
          <h2 className="font-bebas text-3xl text-red-500 mb-2">{title}</h2>
          <p className="font-montserrat text-gray-300 text-sm">{description}</p>
          {onCancel && (
            <p className="font-montserrat text-gray-500 text-xs mt-2">
              Press <kbd className="bg-gray-800 px-1 py-0.5 rounded">ESC</kbd> to close
            </p>
          )}
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Поле ввода пароля */}
          <div>
            <label htmlFor="admin-password" className="block font-montserrat text-white text-sm mb-2">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={handlePasswordChange}
              disabled={isLoading || isBlocked}
              className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg 
                         font-montserrat text-white placeholder-gray-400 
                         focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500
                         disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder="Enter admin password"
              autoComplete="current-password"
            />
          </div>

          {/* Сообщение об ошибке */}
          {error && (
            <div className="p-3 bg-red-900 bg-opacity-50 border border-red-500 rounded-lg">
              <p className="font-montserrat text-red-300 text-sm">
                {getErrorMessage(error, error === 'invalid' ? AdminSession.getLoginAttempts() : undefined)}
              </p>
            </div>
          )}

          {/* Информация о блокировке */}
          {isBlocked && timeUntilUnlock > 0 && (
            <div className="p-3 bg-yellow-900 bg-opacity-50 border border-yellow-500 rounded-lg">
              <p className="font-montserrat text-yellow-300 text-sm">
                Вход заблокирован на {formatTimeUntilUnlock(timeUntilUnlock)}
              </p>
            </div>
          )}

          {/* Кнопки */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isLoading || isBlocked || !password.trim()}
              className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 
                         disabled:bg-gray-600 disabled:cursor-not-allowed
                         font-bebas text-white text-lg rounded-lg 
                         transition-colors duration-200
                         focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            >
              {isLoading ? 'Checking...' : 'Enter'}
            </button>
            
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                className="px-6 py-3 bg-gray-600 hover:bg-gray-700 
                           disabled:bg-gray-700 disabled:cursor-not-allowed
                           font-bebas text-white text-lg rounded-lg 
                           transition-colors duration-200
                           focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Информация для разработчиков */}
        {!import.meta.env.PROD && (
          <div className="mt-6 pt-4 border-t border-gray-700">
            <p className="font-montserrat text-gray-400 text-xs text-center">
              Development Mode
            </p>
            <p className="font-montserrat text-gray-500 text-xs text-center mt-1">
              Password: {import.meta.env.VITE_ADMIN_PASSWORD || 'Not configured'}
            </p>
            <p className="font-montserrat text-gray-500 text-xs text-center mt-1">
              Max 5 attempts, 15min lockout
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPasswordInput;