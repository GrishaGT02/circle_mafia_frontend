/**
 * Утилиты для безопасной работы с паролем администратора
 * Используется для доступа к Maintenance Mode Admin Panel
 * Использует Web Crypto API для браузерной совместимости
 */

/**
 * Конфигурация для хеширования паролей
 */
const PASSWORD_CONFIG = {
  SALT_LENGTH: 32,
  ITERATIONS: 100000,
  KEY_LENGTH: 64,
  ALGORITHM: 'PBKDF2'
} as const;

/**
 * Генерирует безопасную соль для хеширования
 */
export const generateSalt = (): string => {
  const array = new Uint8Array(PASSWORD_CONFIG.SALT_LENGTH);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Создает хеш пароля с использованием PBKDF2 (Web Crypto API)
 * @param password - Исходный пароль
 * @param salt - Соль для хеширования
 * @returns Promise с хешированным паролем
 */
export const hashPassword = async (password: string, salt: string): Promise<string> => {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  const saltBuffer = encoder.encode(salt);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedKey = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: PASSWORD_CONFIG.ITERATIONS,
      hash: 'SHA-512'
    },
    keyMaterial,
    PASSWORD_CONFIG.KEY_LENGTH * 8
  );

  const hashArray = new Uint8Array(derivedKey);
  return Array.from(hashArray, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Проверяет корректность пароля
 * @param password - Введенный пароль
 * @param hashedPassword - Сохраненный хеш пароля
 * @param salt - Сохраненная соль
 * @returns Promise с результатом проверки
 */
export const verifyPassword = async (
  password: string,
  hashedPassword: string,
  salt: string
): Promise<boolean> => {
  try {
    const hash = await hashPassword(password, salt);
    return hash === hashedPassword;
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
};

/**
 * Создает быстрый хеш для простой проверки (менее безопасный, но быстрый)
 * Используется только для временных токенов сессии
 * @param input - Входная строка
 * @returns Promise с SHA256 хешем
 */
export const createQuickHash = async (input: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = new Uint8Array(hashBuffer);
  return Array.from(hashArray, byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Проверяет сложность пароля
 * @param password - Пароль для проверки
 * @returns Объект с результатами проверки
 */
export const validatePasswordStrength = (password: string) => {
  const checks = {
    minLength: password.length >= 8,
    hasUpperCase: /[A-Z]/.test(password),
    hasLowerCase: /[a-z]/.test(password),
    hasNumbers: /\d/.test(password),
    hasSpecialChars: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;
  
  return {
    ...checks,
    score,
    isStrong: score >= 4,
    isValid: checks.minLength && score >= 3
  };
};

/**
 * Генерирует случайный пароль заданной длины
 * @param length - Длина пароля (по умолчанию 12)
 * @returns Сгенерированный пароль
 */
export const generateRandomPassword = (length: number = 12): string => {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return password;
};

/**
 * Константы для работы с LocalStorage
 */
export const ADMIN_STORAGE_KEYS = {
  SESSION_TOKEN: 'admin_session_token',
  LAST_LOGIN: 'admin_last_login',
  LOGIN_ATTEMPTS: 'admin_login_attempts'
} as const;

/**
 * Управление сессией администратора
 */
export class AdminSession {
  private static readonly SESSION_DURATION = 30 * 60 * 1000; // 30 минут
  private static readonly MAX_LOGIN_ATTEMPTS = 5;
  private static readonly LOCKOUT_DURATION = 15 * 60 * 1000; // 15 минут

  /**
   * Создает токен сессии администратора
   * @param password - Проверенный пароль
   * @returns Токен сессии
   */
  static createSessionToken(password: string): string {
    const timestamp = Date.now();
    const sessionData = `${password}:${timestamp}`;
    return this.createSimpleHash(sessionData);
  }

  /**
   * Сохраняет сессию в LocalStorage
   * @param token - Токен сессии
   */
  static saveSession(token: string): void {
    const sessionData = {
      token,
      timestamp: Date.now(),
      expiresAt: Date.now() + this.SESSION_DURATION
    };
    
    localStorage.setItem(ADMIN_STORAGE_KEYS.SESSION_TOKEN, JSON.stringify(sessionData));
    localStorage.setItem(ADMIN_STORAGE_KEYS.LAST_LOGIN, Date.now().toString());
    
    // Сбрасываем счетчик попыток при успешной авторизации
    localStorage.removeItem(ADMIN_STORAGE_KEYS.LOGIN_ATTEMPTS);
  }

  /**
   * Проверяет действительность сессии
   * @returns true если сессия активна
   */
  static isSessionValid(): boolean {
    try {
      const sessionString = localStorage.getItem(ADMIN_STORAGE_KEYS.SESSION_TOKEN);
      if (!sessionString) return false;

      const sessionData = JSON.parse(sessionString);
      const now = Date.now();

      return now < sessionData.expiresAt;
    } catch (error) {
      console.error('Session validation error:', error);
      return false;
    }
  }

  /**
   * Удаляет сессию администратора
   */
  static clearSession(): void {
    localStorage.removeItem(ADMIN_STORAGE_KEYS.SESSION_TOKEN);
  }

  /**
   * Увеличивает счетчик неудачных попыток входа
   * @returns Количество попыток
   */
  static incrementLoginAttempts(): number {
    const attempts = this.getLoginAttempts() + 1;
    const attemptsData = {
      count: attempts,
      timestamp: Date.now()
    };
    
    localStorage.setItem(ADMIN_STORAGE_KEYS.LOGIN_ATTEMPTS, JSON.stringify(attemptsData));
    return attempts;
  }

  /**
   * Получает текущее количество попыток входа
   * @returns Количество попыток
   */
  static getLoginAttempts(): number {
    try {
      const attemptsString = localStorage.getItem(ADMIN_STORAGE_KEYS.LOGIN_ATTEMPTS);
      if (!attemptsString) return 0;

      const attemptsData = JSON.parse(attemptsString);
      const now = Date.now();

      // Сбрасываем счетчик если прошло время блокировки
      if (now - attemptsData.timestamp > this.LOCKOUT_DURATION) {
        localStorage.removeItem(ADMIN_STORAGE_KEYS.LOGIN_ATTEMPTS);
        return 0;
      }

      return attemptsData.count;
    } catch (error) {
      console.error('Login attempts check error:', error);
      return 0;
    }
  }

  /**
   * Проверяет заблокирован ли вход
   * @returns true если вход заблокирован
   */
  static isLoginBlocked(): boolean {
    return this.getLoginAttempts() >= this.MAX_LOGIN_ATTEMPTS;
  }

  /**
   * Получает время до разблокировки (в миллисекундах)
   * @returns Время до разблокировки или 0 если не заблокировано
   */
  static getTimeUntilUnlock(): number {
    try {
      const attemptsString = localStorage.getItem(ADMIN_STORAGE_KEYS.LOGIN_ATTEMPTS);
      if (!attemptsString) return 0;

      const attemptsData = JSON.parse(attemptsString);
      const now = Date.now();
      const unlockTime = attemptsData.timestamp + this.LOCKOUT_DURATION;

      return Math.max(0, unlockTime - now);
    } catch (error) {
      console.error('Unlock time calculation error:', error);
      return 0;
    }
  }

  /**
   * Создает простой синхронный хеш для токена сессии
   * Менее безопасен, но подходит для временных токенов
   * @param input - Входная строка
   * @returns Простой хеш
   */
  private static createSimpleHash(input: string): string {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Преобразование в 32-битное целое
    }
    return Math.abs(hash).toString(16);
  }
}

/**
 * Экспорт для удобства использования
 */
export default {
  generateSalt,
  hashPassword,
  verifyPassword,
  createQuickHash,
  validatePasswordStrength,
  generateRandomPassword,
  AdminSession,
  ADMIN_STORAGE_KEYS
};