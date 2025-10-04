/// <reference types="vite/client" />

/**
 * Interface для объекта TronWeb
 */
interface TronWebLike {
  defaultAddress?: {
    base58?: string;
    hex?: string;
  };
}

/**
 * Interface для провайдера TronLink
 */
interface TronLinkProviderLike {
  request?: (args: { method: string }) => Promise<unknown>;
  tronWeb?: TronWebLike;
}

declare global {
  interface Window {
    tronLink?: TronLinkProviderLike;
    tronWeb?: TronWebLike;
  }
}

/**
 * Расширение типизации переменных окружения Vite
 */
declare module 'vite/client' {
  interface ImportMetaEnv {
    readonly VITE_TELEGRAM_URL: string;
    readonly VITE_ADMIN_PASSWORD: string;
  }
}

export {};
