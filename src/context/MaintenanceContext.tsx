/**
 * Maintenance Mode Context
 * 
 * Управляет глобальным состоянием режима технического обслуживания.
 * Состояние сохраняется в localStorage для персистентности.
 * 
 * Архитектура:
 * - enabled: boolean - включён ли режим
 * - message: string - кастомное сообщение для пользователей
 * - until: string - предполагаемое время окончания (ISO string)
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

/* eslint-disable react-refresh/only-export-components */

export interface MaintenanceState {
  enabled: boolean;
  message?: string;
  until?: string; // ISO string
}

interface MaintenanceContextValue {
  state: MaintenanceState;
  enable: (message?: string, until?: string) => void;
  disable: () => void;
  updateMessage: (message: string) => void;
  updateUntil: (until: string) => void;
  /** Возвращает количество миллисекунд до истечения, либо null */
  getTimeUntil?: () => number | null;
}

const STORAGE_KEY = 'maintenance_mode_state';

const defaultState: MaintenanceState = {
  enabled: false,
  message: 'Сайт временно недоступен в связи с техническими работами.',
  until: undefined
};

const MaintenanceContext = createContext<MaintenanceContextValue | null>(null);

export const useMaintenanceContext = (): MaintenanceContextValue => {
  const context = useContext(MaintenanceContext);
  if (!context) {
    throw new Error('useMaintenanceContext must be used within MaintenanceProvider');
  }
  return context;
};

interface MaintenanceProviderProps {
  children: ReactNode;
}

export const MaintenanceProvider: React.FC<MaintenanceProviderProps> = ({ children }) => {
  const [state, setState] = useState<MaintenanceState>(defaultState);
  const [timerId, setTimerId] = useState<number | null>(null);

  // Загрузка из localStorage при инициализации
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as MaintenanceState;
        setState(parsed);
      }
    } catch (error) {
      console.warn('Failed to load maintenance state from localStorage:', error);
    }
  }, []);

  // Сохранение в localStorage при изменении состояния
  const saveState = (newState: MaintenanceState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      setState(newState);
    } catch (error) {
      console.error('Failed to save maintenance state to localStorage:', error);
      setState(newState); // Обновляем состояние даже если не смогли сохранить
    }
  };

  // Возвращает миллисекунды до истечения, или null
  const getTimeUntil = (): number | null => {
    if (!state.until) return null;
    const untilTs = new Date(state.until).getTime();
    const now = Date.now();
    return Math.max(0, untilTs - now);
  };

  // Проверка истечения и автоматическое отключение
  useEffect(() => {
    // Очистим предыдущий таймер
    if (timerId) {
      window.clearInterval(timerId);
      setTimerId(null);
    }

    // Если режим не включён или until не задан - ничего не делаем
    if (!state.enabled || !state.until) return;

    const checkAndDisable = () => {
      const timeLeft = getTimeUntil();
      if (timeLeft === null) return;

      if (timeLeft <= 0) {
        // Время закончилось — отключаем режим
        const newState: MaintenanceState = { ...state, enabled: false };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
        } catch (err) {
          console.error('Failed to save maintenance state during auto-disable:', err);
        }
        setState(newState);
        // Очистим интервал
        if (timerId) {
          window.clearInterval(timerId);
          setTimerId(null);
        }
      }
    };

    // Проверяем каждую секунду
    const id = window.setInterval(checkAndDisable, 1000);
    setTimerId(id);

    // Немедленная проверка на случай если время уже истекло
    checkAndDisable();

    return () => {
      if (id) window.clearInterval(id);
      setTimerId(null);
    };
  }, [state.enabled, state.until]);

  const enable = (message?: string, until?: string) => {
    const newState: MaintenanceState = {
      enabled: true,
      message: message || defaultState.message,
      until
    };
    saveState(newState);
  };

  const disable = () => {
    const newState: MaintenanceState = {
      ...state,
      enabled: false
    };
    saveState(newState);
  };

  const updateMessage = (message: string) => {
    const newState: MaintenanceState = {
      ...state,
      message
    };
    saveState(newState);
  };

  const updateUntil = (until: string) => {
    const newState: MaintenanceState = {
      ...state,
      until
    };
    saveState(newState);
  };

  // Экспортируем getTimeUntil в контекст

  const value: MaintenanceContextValue = {
    state,
    enable,
    disable,
    updateMessage,
    updateUntil,
    getTimeUntil
  };

  return (
    <MaintenanceContext.Provider value={value}>
      {children}
    </MaintenanceContext.Provider>
  );
};

export default MaintenanceContext;
