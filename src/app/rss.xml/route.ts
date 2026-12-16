import { statSync } from 'node:fs';
import { join } from 'node:path';

import { NextResponse } from 'next/server';

import { SITE_NAME, absoluteUrl } from '@/utils/constants';
import { getAllPostsMeta } from '@/utils/posts';

export const dynamic = 'force-static';

function cdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

/**
 * `<enclosure>` for a post's recorded audio. RSS requires the byte length, read
 * from `public/` while the feed prerenders; without it the tag is left out.
 */
function enclosure(audio: string | undefined): string {
  if (!audio?.startsWith('/audio/')) {
    return '';
  }
  try {
    // The ignore comment keeps file tracing from copying public/ into the server bundle.
    const { size } = statSync(join(/* turbopackIgnore: true */ process.cwd(), 'public', audio));
    const url = absoluteUrl(audio).replace(/&/g, '&amp;');
    return `
        <enclosure url="${url}" length="${size}" type="audio/mpeg" />`;
  } catch {
    return '';
  }
}

export async function GET() {
  const posts = getAllPostsMeta();
  // Newest post date, so an unchanged feed stays byte-identical between builds.
  const lastBuildDate = posts[0] && new Date(posts[0].date).toUTCString();
  const selfUrl = absoluteUrl('/rss.xml');

  const items = posts
    .map((post) => {
      const link = absoluteUrl(`/blog/${post.slug}`);
      const guid = link;
      return `<item>
        <title>${cdata(post.title)}</title>
        <link>${link}</link>
        <guid isPermaLink="true">${guid}</guid>
        <pubDate>${new Date(post.date).toUTCString()}</pubDate>
        <category>${cdata(post.categoryLabel)}</category>
        <description>${cdata(post.excerpt ?? '')}</description>${enclosure(post.audio)}
      </item>`;
    })
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} — Writing</title>
    <link>${absoluteUrl('/')}</link>
    <description>Essays, field notes, and biblical reflections.</description>
    <language>en-us</language>
    ${lastBuildDate ? `<lastBuildDate>${lastBuildDate}</lastBuildDate>` : ''}
    <atom:link href="${selfUrl}" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
}
