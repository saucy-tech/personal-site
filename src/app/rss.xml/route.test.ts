/** @jest-environment node */
import { statSync } from 'node:fs';

import { GET } from '@/app/rss.xml/route';
import { absoluteUrl } from '@/utils/constants';
import { getAllPostsMeta } from '@/utils/posts';

jest.mock('@/utils/posts', () => {
  const actual = jest.requireActual<typeof import('@/utils/posts')>('@/utils/posts');
  return { ...actual, getAllPostsMeta: jest.fn(actual.getAllPostsMeta) };
});

describe('rss.xml', () => {
  it('dates the build by the newest post', async () => {
    const xml = await (await GET()).text();
    const newest = new Date(getAllPostsMeta()[0]!.date).toUTCString();
    expect(xml).toContain(`<lastBuildDate>${newest}</lastBuildDate>`);
  });

  it('adds an enclosure with the real byte length for each recorded post', async () => {
    // No current post has a recording, so give one of them a file that exists.
    const [first, ...rest] = getAllPostsMeta();
    const recorded = [{ ...first!, audio: '/audio/2026-05-08-till-he-come.mp3' }];
    jest.mocked(getAllPostsMeta).mockReturnValueOnce([...recorded, ...rest]);
    const xml = await (await GET()).text();

    expect(xml.match(/<enclosure /g)).toHaveLength(recorded.length);
    for (const { audio } of recorded) {
      const { size } = statSync(`public${audio}`);
      expect(xml).toContain(
        `<enclosure url="${absoluteUrl(audio)}" length="${size}" type="audio/mpeg" />`
      );
    }
  });
});
