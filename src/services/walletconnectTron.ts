/**
 * WalletConnect v2 — TRON namespace helper
 *
 * Минимальный сервис для подключения TRON-кошелька через WalletConnect v2.
 * Использует официальный SDK @walletconnect/sign-client и поток из двух шагов:
 * 1) client.connect -> отдаёт URI (его нужно показать как QR)
 * 2) ожидаем approval() -> получаем сессию и адрес
 *
 * Пример использования (в React-компоненте):
 *  const aborter = new AbortController();
 *  const svc = WalletConnectTronService.get();
 *  const { address } = await svc.connect((uri) => setQrUri(uri), aborter.signal);
 *
 * Требуется projectId (получите в WalletConnect Cloud) через VITE_WC_PROJECT_ID.
 * Необязательные env:
 *  - VITE_WC_RELAY_URL (по умолчанию wss://relay.walletconnect.com)
 *  - VITE_TRON_CHAIN_ID (по умолчанию tron:mainnet)
 */

import SignClient from '@walletconnect/sign-client';

export type TronChainId = string; // CAIP-2, например: 'tron:mainnet'

export interface ConnectResult {
  address: string;
  session: unknown;
}

// Узкий тип для частей WalletConnect-сессии, которые нам нужны
type WCNamespace = { accounts?: string[] };
type WCSessionLike = { namespaces?: Record<string, WCNamespace> };

export class WalletConnectTronService {
  private static instance: WalletConnectTronService | null = null;
  private client: SignClient | null = null;
  // Текущая сессия и параметры цепочки для дальнейших запросов (подпись и т.п.)
  private session: WCSessionLike | null = null;
  private tronChainId: TronChainId | null = null;

  static get(): WalletConnectTronService {
    if (!this.instance) this.instance = new WalletConnectTronService();
    return this.instance;
  }

  /**
   * Инициализация клиента при первом вызове.
   */
  private async ensureClient(): Promise<SignClient> {
    if (this.client) return this.client;

    const projectId = import.meta.env.VITE_WC_PROJECT_ID as string | undefined;
    if (!projectId) {
      throw new Error('VITE_WC_PROJECT_ID is required for WalletConnect');
    }
    const relayUrl = (import.meta.env.VITE_WC_RELAY_URL as string | undefined) || 'wss://relay.walletconnect.com';

    this.client = await SignClient.init({ projectId, relayUrl });
    return this.client;
  }

  /**
   * Подключение TRON кошелька через QR-код.
   * onUri будет вызван, когда появится URI для генерации QR.
   * Можно передать AbortSignal, чтобы отменить ожидание (например, при закрытии модалки).
   */
  async connect(onUri: (uri: string) => void, signal?: AbortSignal): Promise<ConnectResult> {
    const client = await this.ensureClient();

    const tronChain: TronChainId = (import.meta.env.VITE_TRON_CHAIN_ID as string | undefined) || 'tron:mainnet';
    this.tronChainId = tronChain;

    const requiredNamespaces: Record<string, { methods: string[]; chains: string[]; events: string[] }> = {
      tron: {
        methods: ['tron_signTransaction', 'tron_signMessage'],
        chains: [tronChain],
        events: ['accountsChanged', 'chainChanged'],
      },
    };

  const { uri, approval } = await client.connect({ requiredNamespaces });
    if (uri) onUri(uri);

    // Возможность отмены ожидания одобрения
  const approvalPromise = approval();
  let result: unknown;
    try {
      result = await (signal ? this.withAbort(approvalPromise, signal) : approvalPromise);
    } catch {
      throw new Error('WalletConnect approval rejected or expired');
    }

    // Достаём адрес из CAIP-10 аккаунтов: "tron:chainId:address"
  const ns = (result as WCSessionLike | null)?.namespaces;
  const tronNs = ns?.tron;
  const account = Array.isArray(tronNs?.accounts) ? tronNs.accounts[0] : undefined; // tron:mainnet:TXYZ...
    if (!account || typeof account !== 'string') {
      throw new Error('No TRON account returned in session');
    }
    // Сохраним сессию для последующих запросов (подписей и т.д.)
    this.session = result as WCSessionLike;
    const address = account.split(':').pop() as string;
    return { address, session: result };
  }

  /** Завершение сессии (опционально). */
  async disconnect(): Promise<void> {
    // В минимальном примере специальных действий не требуется.
    return Promise.resolve();
  }

  private async withAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
    if (!signal) return promise;
    if (signal.aborted) throw new Error('Aborted');
    return new Promise<T>((resolve, reject) => {
      const onAbort = () => reject(new Error('Aborted'));
      signal.addEventListener('abort', onAbort, { once: true });
      promise.then(
        (v) => {
          signal.removeEventListener('abort', onAbort);
          resolve(v);
        },
        (e) => {
          signal.removeEventListener('abort', onAbort);
          reject(e);
        }
      );
    });
  }

  /** Подписать произвольное сообщение (например, server nonce) через WalletConnect */
  async signMessage(message: string): Promise<string> {
    const client = await this.ensureClient();
    if (!this.session || !('namespaces' in this.session)) {
      throw new Error('WalletConnect session is not established');
    }
    if (!this.tronChainId) {
      throw new Error('TRON chainId is not set');
    }
    const topic = (this.session as any).topic as string | undefined;
    if (!topic) throw new Error('WalletConnect topic is missing');

    // Метод указан в requiredNamespaces: 'tron_signMessage'
    const result = await client.request<string>({
      topic,
      chainId: this.tronChainId,
      request: {
        method: 'tron_signMessage',
        params: [message],
      },
    });
    return result;
  }
}

export default WalletConnectTronService;
