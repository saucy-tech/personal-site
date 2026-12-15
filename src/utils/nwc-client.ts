import { NWCClient } from '@getalby/sdk';

/** Upper bound on one wallet call, including the relay handshake. */
export const NWC_TIMEOUT_MS = 10_000;

export class NWCTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`NWC call exceeded ${timeoutMs}ms`);
    this.name = 'NWCTimeoutError';
  }
}

/** Log event name for a failed withNWCClient() call. */
export function nwcFailureEvent(error: unknown): 'nwc_timeout' | 'nwc_request_failed' {
  return error instanceof NWCTimeoutError ? 'nwc_timeout' : 'nwc_request_failed';
}

/**
 * Run one wallet call on its own NWC client, bounded by a timeout, and always
 * close the relay connection afterwards.
 *
 * Do not cache the client across requests. Workers ties a WebSocket to the
 * request that opened it, so a client reused by a later request in the same
 * isolate fails every publish until that isolate is recycled.
 *
 * A timeout stops waiting; it cannot recall a request the wallet already received.
 */
export async function withNWCClient<T>(
  nostrWalletConnectUrl: string,
  call: (client: NWCClient) => Promise<T>,
  timeoutMs: number = NWC_TIMEOUT_MS
): Promise<T> {
  const client = new NWCClient({ nostrWalletConnectUrl });
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      call(client),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new NWCTimeoutError(timeoutMs)), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    client.close();
  }
}
