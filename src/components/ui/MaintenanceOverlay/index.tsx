/**
 * MaintenanceOverlay - глобальная заглушка для режима технического обслуживания
 * 
 * Полноэкранный overlay, блокирующий доступ к интерфейсу приложения.
 * Показывает информацию о причине блокировки и примерное время восстановления.
 */

import React from 'react';
import { useMaintenanceContext } from '../../../context/MaintenanceContext';

const MaintenanceOverlay: React.FC = () => {
  const { state } = useMaintenanceContext();

  if (!state.enabled) {
    return null;
  }

  const formatUntil = (until?: string): string => {
    if (!until) return '';
    
    try {
      const date = new Date(until);
      return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return until;
    }
  };

  const handleFeedback = () => {
    // Открываем ссылку на обратную связь в новом окне
    window.open('https://t.me/your_support_channel', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gradient-to-br from-gray-900 to-black border border-red-500/30 rounded-2xl p-8 text-center shadow-2xl">
        {/* Иконка предупреждения */}
        <div className="mb-6 flex justify-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
        </div>

        {/* Заголовок */}
        <h1 className="text-2xl font-bold text-white mb-4 font-montserrat">
          Сайт временно недоступен
        </h1>

        {/* Сообщение */}
        <p className="text-gray-300 mb-6 font-montserrat text-sm leading-relaxed">
          {state.message || 'Проводятся технические работы для улучшения сервиса.'}
        </p>

        {/* Время восстановления */}
        {state.until && (
          <div className="mb-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-xs mb-1 font-montserrat">Ожидаемое время восстановления:</p>
            <p className="text-white font-bold font-montserrat">{formatUntil(state.until)}</p>
          </div>
        )}

        {/* Кнопки */}
        <div className="space-y-3">
          <button
            onClick={handleFeedback}
            className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 font-montserrat text-sm"
          >
            Обратная связь
          </button>
          
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200 font-montserrat text-sm"
          >
            Обновить страницу
          </button>
        </div>

        {/* Дополнительная информация */}
        <div className="mt-6 pt-4 border-t border-gray-700">
          <p className="text-gray-500 text-xs font-montserrat">
            Приносим извинения за неудобства. Мы работаем над решением проблемы.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceOverlay;
