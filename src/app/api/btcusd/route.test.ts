/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server';

const mockRateLimit = jest.fn();

jest.mock('@/utils/security', () => ({
  ...jest.requireActual('@/utils/security'),
  rateLimit: (...args: unknown[]) => mockRateLimit(...args),
}));

const coinbase = (amount: string) =>
  new Response(JSON.stringify({ data: { amount, base: 'BTC', currency: 'USD' } }), { status: 200 });
const kraken = (price: string) =>
  new Response(JSON.stringify({ error: [], result: { XXBTZUSD: { c: [price, '0.01'] } } }), {
    status: 200,
  });

const makeRequest = () =>
  new NextRequest('http://localhost/api/btcusd', {
    headers: { 'cf-connecting-ip': '203.0.113.9' },
  });

describe('GET /api/btcusd', () => {
  let fetchMock: jest.Mock;
  let error: jest.SpyInstance;
  let warn: jest.SpyInstance;

  const events = (spy: jest.SpyInstance) => spy.mock.calls.map(([line]) => JSON.parse(line).event);

  /** A fresh module per test, so each starts with an empty price cache. */
  async function loadRoute() {
    return (await import('@/app/api/btcusd/route')).GET;
  }

  beforeEach(() => {
    jest.resetModules();
    mockRateLimit.mockResolvedValue({
      allowed: true,
      resetTime: Date.now() + 60_000,
      remaining: 59,
    });
    fetchMock = jest.fn();
    global.fetch = fetchMock;
    error = jest.spyOn(console, 'error').mockImplementation(() => {});
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('returns MISS with cache-control header on first fetch', async () => {
    fetchMock.mockResolvedValueOnce(coinbase('65000.00'));
    const GET = await loadRoute();
    const response = await GET(makeRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ usd: 65000 });
    expect(response.headers.get('X-Cache-Status')).toBe('MISS');
    expect(response.headers.get('Cache-Control')).toContain('s-maxage=300');
  });

  it('returns HIT when cached value exists', async () => {
    fetchMock.mockResolvedValueOnce(coinbase('65000.00'));
    const GET = await loadRoute();
    await GET(makeRequest());
    const second = await GET(makeRequest());

    expect(second.status).toBe(200);
    expect(second.headers.get('X-Cache-Status')).toBe('HIT');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 429 with the API tier limit when the rate limit rejects', async () => {
    mockRateLimit.mockResolvedValueOnce({
      allowed: false,
      resetTime: Date.now() + 10_000,
      remaining: 0,
    });
    const GET = await loadRoute();
    const response = await GET(makeRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get('X-RateLimit-Limit')).toBe('60');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shares one upstream request between concurrent callers', async () => {
    let respond: (response: Response) => void = () => {};
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (respond = resolve)));
    const GET = await loadRoute();

    const pending = Promise.all([GET(makeRequest()), GET(makeRequest()), GET(makeRequest())]);
    await new Promise((resolve) => setImmediate(resolve));
    respond(coinbase('65000.00'));

    for (const response of await pending) {
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ usd: 65000 });
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not wait forever on a shared request that never settles', async () => {
    jest.useFakeTimers();
    // On Workers a shared fetch dies silently if its owning request is canceled.
    fetchMock.mockReturnValueOnce(new Promise<Response>(() => {}));
    const GET = await loadRoute();

    void GET(makeRequest());
    await jest.advanceTimersByTimeAsync(0);
    const joined = GET(makeRequest());
    await jest.advanceTimersByTimeAsync(60_000);
    expect((await joined).status).toBe(504);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(coinbase('66000.00'));
    expect((await GET(makeRequest())).status).toBe(200);
  });

  it('gives each upstream a short timeout', async () => {
    const timeout = jest.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValueOnce(coinbase('65000.00'));
    const GET = await loadRoute();
    await GET(makeRequest());

    expect(timeout.mock.calls[0][0]).toBeLessThanOrEqual(5_000);
    expect(fetchMock.mock.calls[0][1].signal).toBe(timeout.mock.results[0].value);
  });

  it('uses the secondary source when the primary fails', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(kraken('64000.5'));
    const GET = await loadRoute();
    const response = await GET(makeRequest());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ usd: 64000.5 });
    expect(JSON.parse(error.mock.calls[0][0])).toMatchObject({
      event: 'coinbase_error_response',
      status: 503,
    });
  });

  it('serves the last good price when every source fails, then recovers', async () => {
    jest.useFakeTimers();
    fetchMock.mockResolvedValueOnce(coinbase('65000.00'));
    const GET = await loadRoute();
    await GET(makeRequest());

    jest.advanceTimersByTime(5 * 60_000);
    fetchMock.mockRejectedValue(new TypeError('connect failed to 192.0.2.1'));
    const stale = await GET(makeRequest());

    expect(stale.status).toBe(200);
    await expect(stale.json()).resolves.toEqual({ usd: 65000 });
    expect(stale.headers.get('X-Cache-Status')).toBe('STALE');
    expect(stale.headers.get('Cache-Control')).toBe('public, max-age=15, s-maxage=15');
    expect(events(error)).toEqual(['coinbase_request_failed', 'kraken_request_failed']);
    expect(events(warn)).toContain('btcusd_served_stale');
    expect(JSON.stringify(error.mock.calls)).not.toContain('192.0.2.1');

    fetchMock.mockReset().mockResolvedValueOnce(coinbase('67000.00'));
    const fresh = await GET(makeRequest());
    expect(fresh.headers.get('X-Cache-Status')).toBe('MISS');
    await expect(fresh.json()).resolves.toEqual({ usd: 67000 });
  });

  it('refuses to serve a price older than the stale limit', async () => {
    jest.useFakeTimers();
    fetchMock.mockResolvedValueOnce(coinbase('65000.00'));
    const GET = await loadRoute();
    await GET(makeRequest());

    jest.advanceTimersByTime(31 * 60_000);
    fetchMock.mockRejectedValue(new TypeError('down'));
    expect((await GET(makeRequest())).status).toBe(502);
  });

  it.each([['not-a-number'], ['-1'], ['0']])(
    'returns 502 when no source has a usable price (%s)',
    async (amount) => {
      fetchMock
        .mockResolvedValueOnce(coinbase(amount))
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: ['EGeneral'] })));
      const GET = await loadRoute();
      const response = await GET(makeRequest());

      expect(response.status).toBe(502);
      await expect(response.json()).resolves.toEqual({ error: 'Failed to parse price data' });
      expect(events(error)).toEqual(['coinbase_invalid_payload', 'kraken_invalid_payload']);
    }
  );

  it('returns 504 when the primary times out and the fallback fails', async () => {
    fetchMock
      .mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'))
      .mockRejectedValueOnce(new TypeError('down'));
    const GET = await loadRoute();
    const response = await GET(makeRequest());

    expect(response.status).toBe(504);
    expect(events(error)).toEqual(['coinbase_timeout', 'kraken_request_failed']);
  });
});
