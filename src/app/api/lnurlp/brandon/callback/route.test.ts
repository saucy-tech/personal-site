/**
 * @jest-environment node
 */

import { createHash } from 'node:crypto';
import { NWCClient } from '@getalby/sdk';
import { NextRequest } from 'next/server';

import { GET as getPayRequest } from '@/app/.well-known/lnurlp/brandon/route';
import { NWC_TIMEOUT_MS } from '@/utils/nwc-client';
import { GET, OPTIONS } from './route';

jest.mock('@getalby/sdk', () => ({ NWCClient: jest.fn() }));

const mockNWCClient = jest.mocked(NWCClient);
const mockMakeInvoice = jest.fn();
const mockClose = jest.fn();

const originalNwcUrl = process.env.NOSTR_WALLET_CONNECT_URL;

let ipSeed = 1;

// Each request gets its own IP so the rate limiter only matters where a test wants it.
function makeRequest(query = '', ip = `10.0.0.${ipSeed++}`) {
  return new NextRequest(`http://localhost/api/lnurlp/brandon/callback${query}`, {
    headers: { 'cf-connecting-ip': ip },
  });
}

async function expectLnurlError(response: Response, status: number, reason: RegExp) {
  expect(response.status).toBe(status);
  expect(response.headers.get('access-control-allow-origin')).toBe('*');
  await expect(response.json()).resolves.toEqual({
    status: 'ERROR',
    reason: expect.stringMatching(reason),
  });
}

beforeEach(() => {
  process.env.NOSTR_WALLET_CONNECT_URL = 'nwc://test-url';
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockMakeInvoice.mockReset();
  mockMakeInvoice.mockResolvedValue({ invoice: 'lnbc1test' });
  mockNWCClient.mockReset();
  mockNWCClient.mockImplementation(
    () => ({ makeInvoice: mockMakeInvoice, close: mockClose }) as unknown as NWCClient
  );
  mockClose.mockClear();
});

afterEach(() => {
  jest.mocked(console.error).mockRestore();
  jest.mocked(console.warn).mockRestore();
});

afterAll(() => {
  if (originalNwcUrl === undefined) {
    delete process.env.NOSTR_WALLET_CONNECT_URL;
  } else {
    process.env.NOSTR_WALLET_CONNECT_URL = originalNwcUrl;
  }
});

describe('GET /api/lnurlp/brandon/callback', () => {
  it('returns the invoice to any origin and closes the wallet connection', async () => {
    const response = await GET(makeRequest('?amount=1000'));

    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    await expect(response.json()).resolves.toEqual({ pr: 'lnbc1test', routes: [] });
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('commits the invoice to the metadata the wallet was served (LUD-06)', async () => {
    const { metadata } = await (await getPayRequest()).json();
    await GET(makeRequest('?amount=21000'));

    expect(mockMakeInvoice).toHaveBeenCalledWith({
      amount: 21_000,
      description_hash: createHash('sha256').update(metadata, 'utf8').digest('hex'),
    });
  });

  it('sends a LUD-12 comment as metadata without changing the description hash', async () => {
    await GET(makeRequest('?amount=1000'));
    await GET(makeRequest('?amount=1000&comment=Great%20post%20%E2%9A%A1'));

    const [plain, commented] = mockMakeInvoice.mock.calls.map(([args]) => args);
    expect(commented).toEqual({ ...plain, metadata: { comment: 'Great post ⚡' } });
    expect(commented).not.toHaveProperty('description');
  });

  it('rejects an overlong comment', async () => {
    const response = await GET(makeRequest(`?amount=1000&comment=${'x'.repeat(281)}`));
    await expectLnurlError(response, 400, /too long/i);
    expect(mockNWCClient).not.toHaveBeenCalled();
  });

  it.each([
    ['', /missing/i],
    ['?amount=1000abc', /positive integer/i],
    ['?amount=1e6', /positive integer/i],
    ['?amount=-1000', /positive integer/i],
    ['?amount=1500', /whole number of satoshis/i],
    ['?amount=2000000000', /between/i],
  ])('rejects %j without contacting the wallet', async (query, reason) => {
    await expectLnurlError(await GET(makeRequest(query)), 400, reason);
    expect(mockNWCClient).not.toHaveBeenCalled();
  });

  it('reads the wallet URL on every request', async () => {
    delete process.env.NOSTR_WALLET_CONNECT_URL;
    await expectLnurlError(await GET(makeRequest('?amount=1000')), 500, /configuration/i);

    process.env.NOSTR_WALLET_CONNECT_URL = 'nwc://rotated';
    expect((await GET(makeRequest('?amount=1000'))).status).toBe(200);
    expect(mockNWCClient).toHaveBeenCalledWith({ nostrWalletConnectUrl: 'nwc://rotated' });
  });

  it('does not expose wallet errors', async () => {
    mockMakeInvoice.mockRejectedValueOnce(new Error('secret relay detail'));
    const response = await GET(makeRequest('?amount=1000'));
    await expectLnurlError(response, 500, /^Unable to process payment request\.$/);
  });

  it('gives up when the wallet does not answer', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    try {
      let onCalled = () => {};
      const called = new Promise<void>((resolve) => {
        onCalled = resolve;
      });
      mockMakeInvoice.mockImplementationOnce(() => {
        onCalled();
        return new Promise(() => {});
      });

      const pending = GET(makeRequest('?amount=1000'));
      await called;
      await jest.advanceTimersByTimeAsync(NWC_TIMEOUT_MS);

      await expectLnurlError(await pending, 500, /unable to process/i);
      expect(mockClose).toHaveBeenCalledTimes(1);
      expect(jest.mocked(console.error).mock.calls.join()).toContain('nwc_timeout');
    } finally {
      jest.useRealTimers();
    }
  });

  it('reports rate limiting as an LNURL error', async () => {
    const ip = '10.9.9.9';
    for (let i = 0; i < 10; i += 1) await GET(makeRequest('?amount=1000', ip));
    const response = await GET(makeRequest('?amount=1000', ip));

    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
    await expectLnurlError(response, 429, /too many requests/i);
    expect(mockMakeInvoice).toHaveBeenCalledTimes(10);
  });

  it('answers CORS preflight', () => {
    const response = OPTIONS();
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
  });
});
