/**
 * @jest-environment node
 */

import { GET, OPTIONS } from './route';

describe('GET /.well-known/lnurlp/brandon', () => {
  it('serves a LUD-06 payRequest that any origin can read', async () => {
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(data).toMatchObject({
      tag: 'payRequest',
      callback: expect.stringMatching(/\/api\/lnurlp\/brandon\/callback$/),
      minSendable: 1000,
      maxSendable: 1_000_000_000,
      commentAllowed: 280,
    });
  });

  it('identifies the Lightning Address in the metadata (LUD-16)', async () => {
    const { metadata } = await (await GET()).json();
    expect(JSON.parse(metadata)).toContainEqual(['text/identifier', 'brandon@saucy.tech']);
  });

  it('answers CORS preflight', () => {
    const response = OPTIONS();
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('access-control-allow-methods')).toContain('GET');
  });
});
