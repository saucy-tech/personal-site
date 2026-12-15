/** @jest-environment node */
import { logApiEvent, logStructured } from './logger';

afterEach(() => jest.restoreAllMocks());

function captureWarn() {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  return () => JSON.parse(warn.mock.calls[0][0]) as Record<string, unknown>;
}

it('retains event and status while dropping private provider and request data', () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  logApiEvent('error', '/api/subscribe', 'kit_create_subscriber_error', {
    status: 422,
    responseData: { email: 'private@example.com', apiKey: 'secret' },
    message: 'request failed with secret',
    email: 'private@example.com',
    ip: '192.0.2.1',
  });
  expect(JSON.parse(error.mock.calls[0][0])).toEqual({
    ts: expect.any(String),
    level: 'error',
    event: 'kit_create_subscriber_error',
    endpoint: '/api/subscribe',
    status: 422,
  });
});

it('keeps security event counts without retaining client identifiers', () => {
  const logged = captureWarn();
  logStructured('warn', 'security_rate_limit_exceeded', {
    endpoint: '/api/invoice',
    ip: '192.0.2.1',
    userAgent: 'private',
  });
  expect(logged()).toEqual({
    ts: expect.any(String),
    level: 'warn',
    event: 'security_rate_limit_exceeded',
    endpoint: '/api/invoice',
  });
});

it('logs every safe operational field callers rely on', () => {
  const logged = captureWarn();
  const fields = {
    endpoint: '/api/example',
    status: 502,
    reason: 'Amount too small (min: 1 sats)',
    key: 'csp-report',
    detail: 'No rate-limiting binding and no Upstash config; this limit is per-isolate.',
    errorName: 'TypeError',
    contentType: 'application/csp-report',
    directive: 'script-src-elem',
    blockedUri: 'https://evil.example',
    disposition: 'enforce',
    documentPath: '/blog/2026-05-11-honesty-under-the-olive-press',
    sourceHost: 'blog.example:8443',
    sourcePath: '/2026/reply',
    targetPath: '/blog/post',
  };
  logStructured('warn', 'example', fields);
  expect(logged()).toEqual({ ts: expect.any(String), level: 'warn', event: 'example', ...fields });
});

it.each([
  ['an email', 'rejected reader+tag@example.com', 'rejected [redacted]'],
  ['a percent-encoded email', '/u/reader%40example.com', '[redacted]'],
  ['an IPv4 address', 'blocked 192.0.2.1 today', 'blocked [redacted] today'],
  ['an IPv6 address', 'blocked 2001:db8::1 today', 'blocked [redacted] today'],
  ['a long hex secret', `hash ${'a1'.repeat(32)}`, 'hash [redacted]'],
  ['a wallet connection URL', 'nostr+walletconnect://abc?secret=1 failed', '[redacted] failed'],
  ['a Kit API key', 'key kit_0a1b2c3d rejected', 'key [redacted] rejected'],
  ['an invoice', `paid lnbc10u1p${'q'.repeat(40)}`, 'paid [redacted]'],
  ['control characters', 'line one\nline two\u0000', 'line one line two'],
])('scrubs %s from free-text fields', (_label, reason, expected) => {
  const logged = captureWarn();
  logStructured('warn', 'example', { reason });
  expect(logged().reason).toBe(expected);
});

it('drops identifier fields that do not look like identifiers', () => {
  const logged = captureWarn();
  logStructured('warn', 'example', {
    key: 'subscribe:192.0.2.1',
    directive: 'script-src https://evil.example/?token=1',
    errorName: 'failed for private@example.com',
    contentType: 'text/html; private@example.com',
  });
  expect(logged()).toEqual({ ts: expect.any(String), level: 'warn', event: 'example' });
});

it('ignores values of the wrong type and caps long ones', () => {
  const logged = captureWarn();
  // Cast because the point is the runtime filter: route input is not typed.
  logStructured('warn', 'example', {
    status: '200',
    reason: 'x'.repeat(5_000),
    detail: { nested: 'private@example.com' },
  } as unknown as Record<string, never>);
  expect(logged()).not.toHaveProperty('status');
  expect(logged()).not.toHaveProperty('detail');
  expect(logged().reason).toHaveLength(200);
});
