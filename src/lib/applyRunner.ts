export interface BridgeResponse<T = unknown> {
  ok: boolean;
  offline: boolean;
  message: string;
  data?: T;
}

export interface ApplyRunner {
  baseUrl: string;
  run(applicationId: string): Promise<BridgeResponse>;
  syncRadar(): Promise<BridgeResponse>;
  syncGmail(): Promise<BridgeResponse>;
}

const DEFAULT_BRIDGE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_LOCAL_BRIDGE_URL) ||
  'http://localhost:4000';

async function postToBridge<T = unknown>(
  baseUrl: string,
  path: string,
  body?: Record<string, unknown>,
  timeoutMs = 6000,
): Promise<BridgeResponse<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${baseUrl.replace(/\/+$/, '')}${path}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return {
        ok: false,
        offline: false,
        message: text || `Local bridge returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json().catch(() => undefined)) as T | undefined;
    return {
      ok: true,
      offline: false,
      message: 'Local bridge request completed.',
      data,
    };
  } catch {
    clearTimeout(timer);
    return {
      ok: false,
      offline: true,
      message: `Local bridge is offline at ${baseUrl}. Start your local companion runner or use manual assist.`,
    };
  }
}

export function createLocalBridgeRunner(baseUrl: string = DEFAULT_BRIDGE_URL): ApplyRunner {
  return {
    baseUrl,
    run: (applicationId: string) =>
      postToBridge(baseUrl, '/api/apply/run', { applicationId }),
    syncRadar: () => postToBridge(baseUrl, '/api/radar/sync'),
    syncGmail: () => postToBridge(baseUrl, '/api/gmail/sync'),
  };
}

export const applyRunner = createLocalBridgeRunner();
