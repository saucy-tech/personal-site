/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { POST } from '@/app/api/webmention/route';

const TARGET = 'https://saucy.tech/blog/post';
const SOURCE = 'https://blog.example/2026/reply?utm_source=private#top';

let ipSeed = 0;
const uniqueIP = () => `10.20.${Math.floor(ipSeed / 250)}.${ipSeed++ % 250}`;

function post(body: BodyInit, contentType: string, ip = uniqueIP()) {
  return POST(
    new NextRequest('http://localhost/api/webmention', {
      method: 'POST',
      headers: { 'content-type': contentType, 'cf-connecting-ip': ip },
      body,
    })
  );
}

const postForm = (fields: Record<string, string>, ip?: string) =>
  post(new URLSearchParams(fields).toString(), 'application/x-www-form-urlencoded', ip);

const postJson = (body: unknown) => post(JSON.stringify(body), 'application/json; charset=utf-8');

describe('POST /api/webmention', () => {
  const originalSiteUrl = process.env.SITE_URL;
  let info: jest.SpyInstance;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    process.env.SITE_URL = 'https://saucy.tech';
    info = jest.spyOn(console, 'log').mockImplementation(() => {});
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalSiteUrl === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = originalSiteUrl;
  });

  it('accepts a form-encoded mention and logs where it came from', async () => {
    const response = await postForm({ source: SOURCE, target: TARGET });

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toEqual({ status: 'accepted' });
    expect(JSON.parse(info.mock.calls[0][0])).toEqual({
      ts: expect.any(String),
      level: 'info',
      event: 'webmention_received',
      endpoint: '/api/webmention',
      sourceHost: 'blog.example',
      sourcePath: '/2026/reply',
      targetPath: '/blog/post',
    });
  });

  it('accepts a JSON mention', async () => {
    expect((await postJson({ source: SOURCE, target: TARGET })).status).toBe(202);
  });

  it.each(['http://saucy.tech/blog/post', 'https://www.saucy.tech/blog/post'])(
    'treats %s as this site',
    async (target) => {
      expect((await postForm({ source: SOURCE, target })).status).toBe(202);
    }
  );

  it('matches the apex when the configured site URL is the www host', async () => {
    process.env.SITE_URL = 'https://www.saucy.tech';
    expect((await postForm({ source: SOURCE, target: TARGET })).status).toBe(202);
  });

  it.each([
    'https://evil.example/blog/post',
    'https://saucy.tech.evil.example/',
    'https://notsaucy.tech/',
    'https://saucy.tech:8443/',
    'https://saucy.tech@evil.example/',
  ])('rejects off-site target %s', async (target) => {
    const response = await postForm({ source: SOURCE, target });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: 'target must be on this site' });
  });

  it.each(['ftp://saucy.tech/file', 'javascript:alert(1)', '/blog/post'])(
    'rejects non-http target %s',
    async (target) => {
      expect((await postForm({ source: SOURCE, target })).status).toBe(400);
    }
  );

  it.each([
    'not a url',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'ftp://blog.example/reply',
    `https://blog.example/${'a'.repeat(2_048)}`,
  ])('rejects invalid source %s', async (source) => {
    const response = await postForm({ source, target: TARGET });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'source must be a valid http(s) URL',
    });
    expect(info).not.toHaveBeenCalled();
  });

  it.each([
    TARGET,
    `${TARGET}#comments`,
    'http://saucy.tech/blog/post',
    'https://www.saucy.tech/blog/post',
  ])('rejects source %s naming the same page as target', async (source) => {
    const response = await postForm({ source, target: TARGET });
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'source and target must be different URLs',
    });
  });

  it('accepts one page on this site mentioning another', async () => {
    const response = await postForm({ source: 'https://saucy.tech/blog/other', target: TARGET });
    expect(response.status).toBe(202);
  });

  it.each([{}, null, [], { source: 1, target: {} }, { source: SOURCE }])(
    'rejects incomplete JSON payload %j',
    async (payload) => {
      const response = await postJson(payload);
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({ error: 'source and target are required' });
    }
  );

  it('rejects malformed JSON', async () => {
    expect((await post('{', 'application/json')).status).toBe(400);
  });

  it('rejects unsupported content types', async () => {
    expect((await post('hello', 'text/plain')).status).toBe(415);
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
    const request = new Request('http://localhost/api/webmention', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'cf-connecting-ip': uniqueIP(),
      },
      body: endless,
      duplex: 'half',
    } as RequestInit);

    expect((await POST(request as NextRequest)).status).toBe(413);
    expect(chunksSent).toBeLessThan(50);
  });

  it('rate limits a single caller', async () => {
    const ip = uniqueIP();
    for (let i = 0; i < 60; i += 1) {
      expect((await postForm({ source: SOURCE, target: TARGET }, ip)).status).toBe(202);
    }
    const response = await postForm({ source: SOURCE, target: TARGET }, ip);
    expect(response.status).toBe(429);
    expect(response.headers.get('X-RateLimit-Limit')).toBe('60');
    expect(warn.mock.calls.map(([line]) => JSON.parse(line).event)).toContain(
      'security_rate_limit_exceeded'
    );
  });
});
