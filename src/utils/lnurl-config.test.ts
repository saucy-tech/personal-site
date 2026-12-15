/**
 * @jest-environment node
 */

import { createHash } from 'node:crypto';

import {
  LNURL_CONFIG,
  getLnurlDescriptionHash,
  parseLnurlAmount,
  trackPaymentAttempt,
} from './lnurl-config';

describe('LNURL metadata', () => {
  it('includes exactly one text/plain entry and the LUD-16 identifier', () => {
    const metadata = JSON.parse(LNURL_CONFIG.metadata) as [string, string][];
    expect(metadata.filter(([type]) => type === 'text/plain')).toHaveLength(1);
    expect(metadata).toContainEqual(['text/identifier', 'brandon@saucy.tech']);
  });

  it('hashes the exact metadata string as lowercase hex SHA-256', async () => {
    const expected = createHash('sha256').update(LNURL_CONFIG.metadata, 'utf8').digest('hex');
    await expect(getLnurlDescriptionHash()).resolves.toBe(expected);
  });
});

describe('parseLnurlAmount', () => {
  it.each([
    ['1000', 1000],
    ['21000', 21_000],
    ['1000000000', 1_000_000_000],
  ])('accepts %s', (raw, amountMsats) => {
    expect(parseLnurlAmount(raw)).toEqual({ valid: true, amountMsats });
  });

  it.each([
    '1000abc',
    '1e6',
    '1000.0',
    '-1000',
    '+1000',
    ' 1000',
    '0x3e8',
    '',
    '0',
    '999',
    '1500',
    '1000001000',
    '9'.repeat(400),
  ])('rejects %j', (raw) => {
    expect(parseLnurlAmount(raw)).toEqual({ valid: false, error: expect.any(String) });
  });
});

describe('trackPaymentAttempt', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts no interval when the module loads', () => {
    const setIntervalSpy = jest.spyOn(globalThis, 'setInterval');
    jest.isolateModules(() => {
      require('./lnurl-config');
    });
    expect(setIntervalSpy).not.toHaveBeenCalled();
    setIntervalSpy.mockRestore();
  });

  it('rejects a second attempt within a second without affecting other clients', () => {
    expect(trackPaymentAttempt('rapid')).toBe(true);
    expect(trackPaymentAttempt('rapid')).toBe(false);
    expect(trackPaymentAttempt('someone-else')).toBe(true);

    jest.advanceTimersByTime(1000);
    expect(trackPaymentAttempt('rapid')).toBe(true);
  });

  it('caps attempts per window, and rejected attempts do not extend it', () => {
    for (let i = 0; i < 10; i += 1) {
      expect(trackPaymentAttempt('busy')).toBe(true);
      jest.advanceTimersByTime(1000);
    }
    expect(trackPaymentAttempt('busy')).toBe(false);

    jest.advanceTimersByTime(29 * 60 * 1000);
    expect(trackPaymentAttempt('busy')).toBe(false);

    jest.advanceTimersByTime(60 * 1000);
    expect(trackPaymentAttempt('busy')).toBe(true);
  });

  it('stays bounded by evicting the oldest client', () => {
    expect(trackPaymentAttempt('oldest')).toBe(true);
    for (let i = 0; i < 1000; i += 1) trackPaymentAttempt(`client-${i}`);

    // Still inside the one-second guard, so only eviction explains this.
    expect(trackPaymentAttempt('oldest')).toBe(true);
    expect(trackPaymentAttempt('client-999')).toBe(false);
  });
});
