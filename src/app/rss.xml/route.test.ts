/** @jest-environment node */
import { statSync } from 'node:fs';

import { GET } from '@/app/rss.xml/route';
import { absoluteUrl } from '@/utils/constants';
import { getAllPostsMeta } from '@/utils/posts';

describe('rss.xml', () => {
  it('dates the build by the newest post', async () => {
    const xml = await (await GET()).text();
    const newest = new Date(getAllPostsMeta()[0]!.date).toUTCString();
    expect(xml).toContain(`<lastBuildDate>${newest}</lastBuildDate>`);
  });

  it('adds an enclosure with the real byte length for each recorded post', async () => {
    const xml = await (await GET()).text();
    const recorded = getAllPostsMeta().filter((post) => post.audio);

    expect(recorded.length).toBeGreaterThan(0);
    expect(xml.match(/<enclosure /g)).toHaveLength(recorded.length);
    for (const { audio } of recorded) {
      const { size } = statSync(`public${audio}`);
      expect(xml).toContain(
        `<enclosure url="${absoluteUrl(audio)}" length="${size}" type="audio/mpeg" />`
      );
    }
  });
});
