# WalletConnect v2 (TRON) — QR интеграция

Это краткая инструкция по настройке и проверке QR-флоу WalletConnect v2 для TRON, реализованного в этом проекте.

## Быстрый старт

1) Получите Project ID в WalletConnect Cloud:
- https://cloud.walletconnect.com/

2) Создайте локальный .env:
- Скопируйте `.env.example` в `.env.local` или `.env`
- Заполните переменную:
  - `VITE_WC_PROJECT_ID=ВАШ_PROJECT_ID`

3) Запустите проект в dev-режиме и откройте попап “Connect Wallet” → вкладка “QR CODE”.
- Отсканируйте QR кошельком, совместимым с WalletConnect v2 и namespace `tron`
- После подтверждения в UI должен появиться ваш TRON-адрес и статус “Connected” у TronLink в списке кошельков

## Переменные окружения

- Обязательные:
  - `VITE_WC_PROJECT_ID` — Project ID из WalletConnect Cloud.
- Опциональные:
  - `VITE_WC_RELAY_URL` — адрес relay-сервера (по умолчанию `wss://relay.walletconnect.com`).
  - `VITE_TRON_CHAIN_ID` — цепочка в формате CAIP-2 (по умолчанию `tron:mainnet`).

Пример — см. файл `.env.example` в корне.

## Где находится код

- Сервис WalletConnect TRON:
  - `src/services/walletconnectTron.ts`
  - API:
    - `connect(onUri: (uri: string) => void, signal?: AbortSignal): Promise<{ address: string; session: unknown }>`
      - Инициализирует клиент, отдаёт URI для генерации QR через `onUri`, ждёт approval и возвращает TRON-адрес
    - `disconnect(): Promise<void>` — минимальный метод (на данный момент специальных действий не требуется)

- UI (QR-флоу в попапе “Connect Wallet”):
  - `src/components/ui/PopUpConnectWallet/index.tsx`
  - При переходе на вкладку “QR CODE” сервис автоматически запускается
  - Отрисовка QR происходит через `react-qr-code`
  - Кнопки: Copy (копирует URI), Refresh (перезапускает флоу)

## Типовой сценарий в коде (сервис)

- Инициализация клиента (один раз) по `VITE_WC_PROJECT_ID`
- Вызов `client.connect({ requiredNamespaces })`
  - В `onUri` отдаём URI — UI рисует QR
  - Ждём `approval()` — получаем сессию
- Извлекаем адрес из `namespaces.tron.accounts[0]` (CAIP-10 вида `tron:chain:address`)

## Троблшутинг

- Ошибка: “VITE_WC_PROJECT_ID is required for WalletConnect”
  - Добавьте ключ в `.env.local` и перезапустите dev-сервер

- QR не показывается
  - Проверьте интернет/доступ к `relay.walletconnect.com`
  - Нажмите “Refresh” во вкладке QR

- Подключение не завершается
  - Убедитесь, что используемый кошелёк поддерживает WalletConnect v2 и namespace `tron`
  - Проверьте, что подтверждение в кошельке выполнено (approval)

- Мобильный сценарий
  - Можно отсканировать QR мобильным кошельком; вкладка “DESKTOPE” по-прежнему открывает сайты/deeplink-и кошельков

## Заметки по безопасности

- Не храните приватные ключи в клиенте, session-объект используется только для извлечения адреса
- Храните `VITE_WC_PROJECT_ID` в `.env.local` и не коммитьте реальные значения

## Идеи для улучшений

- Добавить кнопку Disconnect с завершением сессии через WalletConnect API
- Сохранять подключённый адрес в глобальный контекст/профиль пользователя
- Обработать таймауты/ретраи более явно в UI
