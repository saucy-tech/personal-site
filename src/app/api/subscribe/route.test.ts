/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/subscribe/route';

const originalFormId = process.env.CONVERTKIT_FORM_ID;
const originalApiKey = process.env.CONVERTKIT_API_KEY;

let ipSeed = 200;

function uniqueIP(): string {
  return `192.168.${Math.floor(ipSeed / 255)}.${ipSeed++ % 255}`;
}

function makeRequest(body: string | object, ip = uniqueIP()) {
  return new NextRequest('http://localhost/api/subscribe', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  global.fetch = jest.fn();
  process.env.CONVERTKIT_FORM_ID = 'test-form-id';
  process.env.CONVERTKIT_API_KEY = 'test-api-key';
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(() => {
  if (originalFormId === undefined) {
    delete process.env.CONVERTKIT_FORM_ID;
  } else {
    process.env.CONVERTKIT_FORM_ID = originalFormId;
  }

  if (originalApiKey === undefined) {
    delete process.env.CONVERTKIT_API_KEY;
  } else {
    process.env.CONVERTKIT_API_KEY = originalApiKey;
  }
});

describe('POST /api/subscribe', () => {
  it('returns 400 for malformed JSON bodies', async () => {
    const response = await POST(makeRequest('{'));

    await expect(response.json()).resolves.toEqual({ error: 'Invalid request body' });
    expect(response.status).toBe(400);
  });

  it('returns 413 when payload exceeds request-size limit', async () => {
    const response = await POST(
      makeRequest({ email: 'user@example.com', notes: 'x'.repeat(1_200_000) })
    );

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({ error: 'Request too large' });
  });

  it('returns 200 with success=true on the happy path', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ subscriber: { id: 767 } }), { status: 201 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ subscriber: { id: 767 } }), { status: 201 })
      );

    const response = await POST(makeRequest({ email: 'user@example.com' }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe('https://api.kit.com/v4/subscribers');
    expect((global.fetch as jest.Mock).mock.calls[1][0]).toBe(
      'https://api.kit.com/v4/forms/test-form-id/subscribers/767'
    );
  });

  it('returns 200 when honeypot company field is filled (silent drop)', async () => {
    const response = await POST(makeRequest({ email: 'user@example.com', company: 'Evil Corp' }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('answers the same for new and existing subscribers', async () => {
    const answers: Array<{ status: number; body: string }> = [];
    // Kit answers 201 for a new subscriber and 200 for one it already has.
    for (const kitStatus of [201, 200]) {
      (global.fetch as jest.Mock).mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ subscriber: { id: 767 } }), { status: kitStatus })
        )
      );
      const response = await POST(makeRequest({ email: 'user@example.com' }));
      answers.push({ status: response.status, body: await response.text() });
    }

    expect(answers[0]).toEqual({ status: 200, body: '{"success":true}' });
    expect(answers[1]).toEqual(answers[0]);
  });

  it('returns 400 when Kit rejects the email address', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response(JSON.stringify({ errors: ['user@example.com is invalid'] }), { status: 422 })
    );

    const response = await POST(makeRequest({ email: 'user@example.com' }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'Please check your email address and try again.',
    });
    expect(JSON.stringify(error.mock.calls)).not.toContain('user@example.com');
  });

  it('returns 400 for an invalid email', async () => {
    const response = await POST(makeRequest({ email: 'not-an-email' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toMatch(/invalid email/i);
  });

  it('returns 400 for an empty email', async () => {
    const response = await POST(makeRequest({ email: '' }));

    expect(response.status).toBe(400);
  });

  it('returns 502 when Kit returns a non-2xx status', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response(JSON.stringify({ errors: ['server error'] }), { status: 500 })
    );

    const response = await POST(makeRequest({ email: 'user@example.com' }));

    expect(response.status).toBe(502);
  });

  it('returns 503 when ConvertKit credentials are missing', async () => {
    delete process.env.CONVERTKIT_FORM_ID;
    delete process.env.CONVERTKIT_API_KEY;

    const response = await POST(makeRequest({ email: 'user@example.com' }));
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toMatch(/temporarily unavailable/i);
  });

  it('returns 429 after exceeding the rate limit for one IP', async () => {
    const ip = uniqueIP();

    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({ subscriber: { id: 767 } }), { status: 200 }))
    );

    for (let i = 0; i < 5; i += 1) {
      await POST(makeRequest({ email: `user${i}@example.com` }, ip));
    }

    const response = await POST(makeRequest({ email: 'overflow@example.com' }, ip));

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).not.toBeNull();
    expect(response.headers.get('X-RateLimit-Limit')).toBe('5');
  });
});
