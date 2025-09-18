import React, { useState } from 'react';
import { useAdminPanelHotkey, useEscapeKey } from '../../../hooks/useHotkeys';
import { enableHotkeyDebug, disableHotkeyDebug } from '../../../utils/hotkeyDebug';

/**
 * Компонент для тестирования горячих клавиш
 * Помогает отладить работу комбинаций Ctrl+Shift+Insert и Ctrl+Shift+P
 */
const HotkeyTest: React.FC = () => {
  const [lastTriggered, setLastTriggered] = useState<string>('');
  const [triggerCount, setTriggerCount] = useState(0);
  const [showDialog, setShowDialog] = useState(false);

  const handleAdminHotkey = () => {
    const timestamp = new Date().toLocaleTimeString();
    setLastTriggered(`Admin hotkey pressed at ${timestamp}`);
    setTriggerCount(count => count + 1);
    console.log('Admin hotkey triggered!', timestamp);
  };

  const handleEscapeKey = () => {
    const timestamp = new Date().toLocaleTimeString();
    setLastTriggered(`ESC pressed at ${timestamp}`);
    setShowDialog(false);
    console.log('ESC key triggered!', timestamp);
  };

  // Подключаем горячие клавиши
  useAdminPanelHotkey(handleAdminHotkey, true);
  useEscapeKey(handleEscapeKey, showDialog);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-bebas text-4xl text-red-500 mb-8 text-center">
          🔧 Hotkey Testing Page
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Статистика */}
          <div className="bg-gray-800 border border-gray-600 rounded-lg p-6">
            <h2 className="font-bebas text-2xl text-white mb-4">Test Statistics</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block font-montserrat text-gray-300 text-sm">
                  Total Triggers:
                </label>
                <div className="text-3xl font-bebas text-green-400">
                  {triggerCount}
                </div>
              </div>

              <div>
                <label className="block font-montserrat text-gray-300 text-sm">
                  Last Event:
                </label>
                <div className="font-montserrat text-yellow-300 text-sm">
                  {lastTriggered || 'No events yet'}
                </div>
              </div>
            </div>
          </div>

          {/* Инструкции */}
          <div className="bg-gray-800 border border-gray-600 rounded-lg p-6">
            <h2 className="font-bebas text-2xl text-white mb-4">Test Instructions</h2>
            
            <div className="space-y-4 font-montserrat text-sm">
              <div className="flex items-center gap-2">
                <kbd className="bg-gray-700 px-2 py-1 rounded text-xs">
                  Ctrl+Alt+A
                </kbd>
                <span className="text-gray-300">Primary admin hotkey</span>
              </div>

              <div className="flex items-center gap-2">
                <kbd className="bg-gray-700 px-2 py-1 rounded text-xs">
                  Ctrl+Shift+P
                </kbd>
                <span className="text-gray-300">Alternative admin hotkey</span>
              </div>

              <div className="flex items-center gap-2">
                <kbd className="bg-gray-700 px-2 py-1 rounded text-xs">
                  Ctrl+Shift+Insert
                </kbd>
                <span className="text-gray-300">Legacy admin hotkey</span>
              </div>

              <div className="flex items-center gap-2">
                <kbd className="bg-gray-700 px-2 py-1 rounded text-xs">
                  ESC
                </kbd>
                <span className="text-gray-300">Close dialogs (when dialog is open)</span>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <button
                onClick={() => setShowDialog(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 
                           text-white rounded font-montserrat text-sm
                           transition-colors"
              >
                Open Test Dialog
              </button>
              
              <button
                onClick={enableHotkeyDebug}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 
                           text-white rounded font-montserrat text-sm
                           transition-colors ml-2"
              >
                Enable Debug (30s)
              </button>
              
              <button
                onClick={disableHotkeyDebug}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 
                           text-white rounded font-montserrat text-sm
                           transition-colors ml-2"
              >
                Disable Debug
              </button>
            </div>
          </div>

          {/* Консоль логов */}
          <div className="md:col-span-2 bg-gray-800 border border-gray-600 rounded-lg p-6">
            <h2 className="font-bebas text-2xl text-white mb-4">Event Log</h2>
            
            <div className="bg-black rounded p-4 font-mono text-sm">
              <p className="text-green-400">Console output:</p>
              <p className="text-gray-400">
                Open browser DevTools (F12) to see detailed hotkey debug information.
              </p>
              <p className="text-gray-400">
                Event counter: {triggerCount}
              </p>
              {lastTriggered && (
                <p className="text-yellow-300">
                  {lastTriggered}
                </p>
              )}
            </div>
          </div>

          {/* Состояние */}
          <div className="md:col-span-2 bg-blue-900 border border-blue-500 rounded-lg p-6">
            <h2 className="font-bebas text-2xl text-white mb-4">Current State</h2>
            
            <div className="grid grid-cols-2 gap-4 font-montserrat text-sm">
              <div>
                <span className="text-blue-300">Admin Hotkey Active:</span>
                <span className="ml-2 text-green-400">✅ YES</span>
              </div>
              <div>
                <span className="text-blue-300">ESC Hotkey Active:</span>
                <span className="ml-2 text-yellow-400">
                  {showDialog ? '✅ YES (dialog open)' : '❌ NO (dialog closed)'}
                </span>
              </div>
              <div>
                <span className="text-blue-300">Focus:</span>
                <span className="ml-2 text-white">Document</span>
              </div>
              <div>
                <span className="text-blue-300">Page Visible:</span>
                <span className="ml-2 text-green-400">✅ YES</span>
              </div>
            </div>
          </div>
        </div>

        {/* Тестовый диалог */}
        {showDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-red-500 rounded-lg p-8 max-w-md w-full mx-4">
              <h3 className="font-bebas text-2xl text-red-500 mb-4">Test Dialog</h3>
              
              <p className="font-montserrat text-gray-300 mb-6">
                This dialog is open. Press <kbd className="bg-gray-800 px-1 py-0.5 rounded">ESC</kbd> to close it.
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDialog(false)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 
                             text-white rounded font-montserrat text-sm
                             transition-colors"
                >
                  Close Dialog
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HotkeyTest;