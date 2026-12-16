import fs from 'fs';
import os from 'os';
import path from 'path';

import { createDraftBroadcast, loadLatestPost } from './auto-broadcast';

describe('auto-broadcast post selection', () => {
  let postsDir: string;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-05-18T16:00:00.000Z'));
    postsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-broadcast-posts-'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    fs.rmSync(postsDir, { recursive: true, force: true });
  });

  function writePost(slug: string, date: string) {
    fs.writeFileSync(
      path.join(postsDir, `${slug}.mdx`),
      `---\ntitle: "${slug}"\ndate: "${date}"\nexcerpt: "Excerpt"\n---\n\nBody`
    );
  }

  it('selects the latest published post and ignores future-dated posts', () => {
    writePost('2026-05-17-yesterday', '2026-05-17');
    writePost('2026-05-18-today', '2026-05-18');
    writePost('2026-05-19-tomorrow', '2026-05-19');

    expect(loadLatestPost(postsDir).slug).toBe('2026-05-18-today');
  });

  it('does not rely on localized date string order when comparing publish dates', () => {
    jest.spyOn(Intl, 'DateTimeFormat').mockImplementation((() => ({
      format: () => '05/18/2026',
      formatToParts: () => [
        { type: 'month', value: '05' },
        { type: 'literal', value: '/' },
        { type: 'day', value: '18' },
        { type: 'literal', value: '/' },
        { type: 'year', value: '2026' },
      ],
    })) as unknown as typeof Intl.DateTimeFormat);

    writePost('2026-05-17-yesterday', '2026-05-17');
    writePost('2026-05-18-today', '2026-05-18');
    writePost('2026-05-19-tomorrow', '2026-05-19');

    expect(loadLatestPost(postsDir).slug).toBe('2026-05-18-today');
  });
});

describe('createDraftBroadcast', () => {
  const originalFetch = global.fetch;
  const draft = { subject: 'Title', previewText: 'Excerpt', content: '<p>Body</p>' };

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('saves an unsent, unpublished draft and keeps the key out of the URL', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    await createDraftBroadcast('kit_test', draft);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.kit.com/v4/broadcasts');
    expect(init.headers['X-Kit-Api-Key']).toBe('kit_test');
    expect(JSON.parse(init.body)).toEqual({
      subject: 'Title',
      preview_text: 'Excerpt',
      content: '<p>Body</p>',
      public: false,
      send_at: null,
    });
  });

  it('throws with the status when Kit rejects the request', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 401, text: async () => 'unauthorized' });

    await expect(createDraftBroadcast('bad', draft)).rejects.toThrow('Kit error 401: unauthorized');
  });
});
