/**
 * useMaintenanceShortcut - глобальный слушатель Ctrl+Shift+Insert для админ-панели
 * 
 * Хук предоставляет административный интерфейс для управления режимом обслуживания.
 * Активируется комбинацией клавиш Ctrl+Shift+Insert.
 */

import { useEffect, useState } from 'react';
import { useMaintenanceContext } from '../context/MaintenanceContext';
import type { MaintenanceState } from '../context/MaintenanceContext';

/* eslint-disable react-refresh/only-export-components */

export const useMaintenanceShortcut = () => {
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const { state, enable, disable, updateMessage, updateUntil } = useMaintenanceContext();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+Shift+Insert
      if (event.ctrlKey && event.shiftKey && event.key === 'Insert') {
        event.preventDefault();
        setShowAdminPanel(prev => !prev);
      }

      // Escape для закрытия панели
      if (event.key === 'Escape' && showAdminPanel) {
        setShowAdminPanel(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showAdminPanel]);

  return {
    showAdminPanel,
    setShowAdminPanel,
    maintenanceState: state,
    enableMaintenance: enable,
    disableMaintenance: disable,
    updateMaintenanceMessage: updateMessage,
    updateMaintenanceUntil: updateUntil
  };
};

export const MaintenanceAdminPanel: React.FC<{
  show: boolean;
  onClose: () => void;
  state: MaintenanceState;
  onEnable: (message?: string, until?: string) => void;
  onDisable: () => void;
  onUpdateMessage: (message: string) => void;
  onUpdateUntil: (until: string) => void;
}> = ({ show, onClose, state, onEnable, onDisable, onUpdateMessage, onUpdateUntil }) => {
  const [message, setMessage] = useState(state.message || '');
  const [until, setUntil] = useState(state.until || '');

  if (!show) return null;

  const handleEnable = () => {
    onEnable(message, until);
  };

  const handleUpdate = () => {
    if (message !== state.message) {
      onUpdateMessage(message);
    }
    if (until !== state.until) {
      onUpdateUntil(until);
    }
  };

  // Генерация времени "через час"
  const setOneHourLater = () => {
    const oneHour = new Date(Date.now() + 60 * 60 * 1000);
    setUntil(oneHour.toISOString().slice(0, 16)); // Формат для datetime-local
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-600 rounded-lg p-6 max-w-md w-full shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-bold font-montserrat">Maintenance Mode Admin</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {/* Статус */}
          <div className="p-3 rounded bg-gray-800 border border-gray-700">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${state.enabled ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className="text-white font-montserrat text-sm">
                {state.enabled ? 'Режим включён' : 'Режим выключен'}
              </span>
            </div>
          </div>

          {/* Сообщение */}
          <div>
            <label className="block text-gray-300 text-sm font-montserrat mb-2">
              Сообщение для пользователей:
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white text-sm font-montserrat resize-none"
              rows={3}
              placeholder="Сайт временно недоступен..."
            />
          </div>

          {/* Время восстановления */}
          <div>
            <label className="block text-gray-300 text-sm font-montserrat mb-2">
              Ожидаемое время восстановления:
            </label>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={until}
                onChange={(e) => setUntil(e.target.value)}
                className="flex-1 bg-gray-800 border border-gray-600 rounded px-3 py-2 text-white text-sm font-montserrat"
              />
              <button
                onClick={setOneHourLater}
                className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded text-xs font-montserrat"
              >
                +1ч
              </button>
            </div>
          </div>

          {/* Действия */}
          <div className="flex gap-2 pt-2">
            {state.enabled ? (
              <>
                <button
                  onClick={onDisable}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded font-montserrat text-sm"
                >
                  Выключить
                </button>
                <button
                  onClick={handleUpdate}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded font-montserrat text-sm"
                >
                  Обновить
                </button>
              </>
            ) : (
              <button
                onClick={handleEnable}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded font-montserrat text-sm"
              >
                Включить режим
              </button>
            )}
          </div>

          <div className="text-gray-500 text-xs font-montserrat text-center pt-2">
            Ctrl+Shift+Insert - открыть/закрыть панель<br/>
            Escape - закрыть панель
          </div>
        </div>
      </div>
    </div>
  );
};