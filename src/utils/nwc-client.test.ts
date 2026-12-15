/**
 * @jest-environment node
 */

import { NWCClient } from '@getalby/sdk';

import { NWC_TIMEOUT_MS, NWCTimeoutError, nwcFailureEvent, withNWCClient } from './nwc-client';

jest.mock('@getalby/sdk', () => ({ NWCClient: jest.fn() }));

const NWC_URL = 'nwc://test-url';
const mockNWCClient = jest.mocked(NWCClient);
const mockClose = jest.fn();

beforeEach(() => {
  mockClose.mockClear();
  mockNWCClient.mockReset();
  mockNWCClient.mockImplementation(() => ({ close: mockClose }) as unknown as NWCClient);
});

describe('withNWCClient', () => {
  it('returns the call result and closes the relay connection', async () => {
    await expect(withNWCClient(NWC_URL, async () => 'ok')).resolves.toBe('ok');

    expect(mockNWCClient).toHaveBeenCalledWith({ nostrWalletConnectUrl: NWC_URL });
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  // A client cached across Workers requests fails every later publish.
  it('opens a separate client for every call', async () => {
    const clients: unknown[] = [];
    await withNWCClient(NWC_URL, async (client) => clients.push(client));
    await withNWCClient(NWC_URL, async (client) => clients.push(client));

    expect(mockNWCClient).toHaveBeenCalledTimes(2);
    expect(clients[0]).not.toBe(clients[1]);
  });

  it('closes the connection and rethrows when the call fails', async () => {
    const failure = new Error('wallet said no');
    await expect(withNWCClient(NWC_URL, () => Promise.reject(failure))).rejects.toBe(failure);
    expect(mockClose).toHaveBeenCalledTimes(1);
    expect(nwcFailureEvent(failure)).toBe('nwc_request_failed');
  });

  it('gives up after the timeout, closes the connection and leaves no timer', async () => {
    jest.useFakeTimers();
    try {
      const outcome = withNWCClient(NWC_URL, () => new Promise(() => {})).catch((e) => e);
      await jest.advanceTimersByTimeAsync(NWC_TIMEOUT_MS - 1);
      expect(mockClose).not.toHaveBeenCalled();

      await jest.advanceTimersByTimeAsync(1);
      const error = await outcome;
      expect(error).toBeInstanceOf(NWCTimeoutError);
      expect(nwcFailureEvent(error)).toBe('nwc_timeout');
      expect(mockClose).toHaveBeenCalledTimes(1);

      await withNWCClient(NWC_URL, async () => 'ok');
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});
