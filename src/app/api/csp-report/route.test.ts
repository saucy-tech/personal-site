/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { POST } from '@/app/api/csp-report/route';

let ipSeed = 0;
const uniqueIP = () => `10.30.${Math.floor(ipSeed / 250)}.${ipSeed++ % 250}`;

function post(body: unknown, contentType = 'application/csp-report', ip = uniqueIP()) {
  return POST(
    new NextRequest('http://localhost/api/csp-report', {
      method: 'POST',
      headers: { 'content-type': contentType, 'cf-connecting-ip': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );
}

const legacyReport = {
  'csp-report': {
    'document-uri': 'https://saucy.tech/notes?email=private@example.com',
    referrer: 'https://private.example/',
    'violated-directive': 'img-src',
    'effective-directive': 'img-src',
    'original-policy': "default-src 'self'",
    'blocked-uri': 'https://www.google.com/s2/favicons?domain=private.example',
    disposition: 'enforce',
    'script-sample': 'var secret = 1',
    'status-code': 200,
  },
};

function reportingApiReport(overrides: Record<string, unknown> = {}) {
  return {
    type: 'csp-violation',
    age: 10,
    url: 'https://saucy.tech/blog/post?token=private',
    user_agent: 'private agent',
    body: {
      documentURL: 'https://saucy.tech/blog/post?token=private',
      effectiveDirective: 'script-src-elem',
      blockedURL: 'inline',
      disposition: 'report',
      sample: 'var secret = 1',
      ...overrides,
    },
  };
}

describe('POST /api/csp-report', () => {
  let warn: jest.SpyInstance;

  /** Log lines for an event, without the rate limiter's own no-binding warning. */
  const logged = (event: string) =>
    warn.mock.calls.map(([line]) => JSON.parse(line)).filter((entry) => entry.event === event);

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('logs the useful, sanitized parts of a legacy report', async () => {
    const response = await post(legacyReport);

    expect(response.status).toBe(204);
    expect(logged('csp_violation_report')).toEqual([
      {
        ts: expect.any(String),
        level: 'warn',
        event: 'csp_violation_report',
        endpoint: '/api/csp-report',
        contentType: 'application/csp-report',
        directive: 'img-src',
        blockedUri: 'https://www.google.com',
        documentPath: '/notes',
        disposition: 'enforce',
      },
    ]);
  });

  it('falls back to violated-directive, keeping only its name', async () => {
    await post({
      'csp-report': {
        'violated-directive': "script-src 'self' https://x.example",
        'blocked-uri': 'eval',
      },
    });
    expect(logged('csp_violation_report')[0]).toMatchObject({
      directive: 'script-src',
      blockedUri: 'eval',
    });
  });

  it('logs each violation in a Reporting API batch and skips other report types', async () => {
    const response = await post(
      [
        reportingApiReport(),
        { type: 'deprecation', body: { id: 'x' } },
        reportingApiReport({
          effectiveDirective: 'connect-src',
          blockedURL: 'wss://relay.example/path?secret=1',
        }),
      ],
      'application/reports+json'
    );

    expect(response.status).toBe(204);
    expect(logged('csp_violation_report')).toEqual([
      expect.objectContaining({
        contentType: 'application/reports+json',
        directive: 'script-src-elem',
        blockedUri: 'inline',
        documentPath: '/blog/post',
        disposition: 'report',
      }),
      expect.objectContaining({ directive: 'connect-src', blockedUri: 'wss://relay.example' }),
    ]);
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(/secret|token|private/);
  });

  it('reduces extension and data URLs to their scheme', async () => {
    await post({
      'csp-report': {
        'effective-directive': 'script-src',
        'blocked-uri': 'chrome-extension://abcdefgh/inject.js',
      },
    });
    expect(logged('csp_violation_report')[0].blockedUri).toBe('chrome-extension');
  });

  it('bounds how many violations one request can log', async () => {
    await post(
      Array.from({ length: 30 }, () => reportingApiReport()),
      'application/reports+json'
    );
    expect(logged('csp_violation_report').length).toBe(10);
  });

  it.each([
    ['malformed JSON', '{', 'application/csp-report', 'Invalid JSON'],
    ['an empty body', '', 'application/csp-report', 'Invalid JSON'],
    [
      'a payload with no violation',
      { hello: 1 },
      'application/json',
      'No CSP violation in payload',
    ],
    ['JSON null', null, 'application/json', 'No CSP violation in payload'],
    ['an unsupported content type', legacyReport, 'text/plain', 'Unsupported content type'],
    ['an oversized body', 'x'.repeat(17_000), 'application/csp-report', 'Report too large'],
  ])('ignores %s and says why', async (_label, body, contentType, reason) => {
    const response = await post(body, contentType);
    expect(response.status).toBe(204);
    expect(logged('csp_violation_report')).toEqual([]);
    expect(logged('csp_report_ignored')).toEqual([
      expect.objectContaining({ endpoint: '/api/csp-report', reason }),
    ]);
  });

  it('stops reading an oversized body instead of buffering it', async () => {
    let chunksSent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksSent += 1;
        if (chunksSent > 1_000) controller.close();
        else controller.enqueue(new Uint8Array(1_024).fill(97));
      },
    });
    await POST(
      new Request('http://localhost/api/csp-report', {
        method: 'POST',
        headers: { 'content-type': 'application/csp-report', 'cf-connecting-ip': uniqueIP() },
        body: endless,
        duplex: 'half',
      } as RequestInit) as NextRequest
    );
    expect(chunksSent).toBeLessThan(50);
  });

  it('rate limits a single caller', async () => {
    const ip = uniqueIP();
    for (let i = 0; i < 60; i += 1) {
      expect((await post(legacyReport, 'application/csp-report', ip)).status).toBe(204);
    }
    const response = await post(legacyReport, 'application/csp-report', ip);
    expect(response.status).toBe(429);
    expect(logged('csp_violation_report').length).toBe(60);
  });
});
