import fs from 'fs';
import path from 'path';

import {
  extractPostHeadings,
  getReadingTimeFromContent,
  parsePostSource,
} from '@/utils/post-source';
import { POST_HTML, POSTS } from '@/utils/posts-data.generated';

const POSTS_DIR = path.join(process.cwd(), 'src', 'posts');

describe('post source parsing', () => {
  it('extracts headings and reading time from mdx content', () => {
    const content = `---
title: "Sample"
date: "2026-04-05"
excerpt: "Sample excerpt"
category: "Biblical Reflection"
---

## First Heading

Some words in a paragraph.

### Child Heading

\`\`\`ts
const hidden = "code block should not count";
\`\`\`
`;

    expect(getReadingTimeFromContent(content)).toBe(1);
    expect(extractPostHeadings(content)).toEqual([
      { id: 'first-heading', text: 'First Heading', level: 2 },
      { id: 'child-heading', text: 'Child Heading', level: 3 },
    ]);
  });

  it('deduplicates repeated heading ids in order', () => {
    const content = `## Takeaway
### Takeaway
## Takeaway`;

    expect(extractPostHeadings(content)).toEqual([
      { id: 'takeaway', text: 'Takeaway', level: 2 },
      { id: 'takeaway-1', text: 'Takeaway', level: 3 },
      { id: 'takeaway-2', text: 'Takeaway', level: 2 },
    ]);
  });

  it('rejects invalid frontmatter, naming the file and every bad field', () => {
    const raw = `---
title: ""
date: "2026-02-31"
excerpt: "Sample excerpt"
category: "Not a category"
---

Body
`;

    const parse = () => parsePostSource('bad-post', raw);
    expect(parse).toThrow('Frontmatter validation failed for "bad-post.mdx"');
    expect(parse).toThrow('title: title must be a non-empty string');
    expect(parse).toThrow('date: date must be a real calendar date in YYYY-MM-DD format');
    expect(parse).toThrow('category: "Not a category" is not a valid category');
  });

  it('parses CRLF and LF sources to the same result', () => {
    const raw = `---
title: "Sample"
date: "2026-04-05"
excerpt: "Sample excerpt"
category: "Biblical Reflection"
tags: "one, two"
---

## First Heading

Some words.
`;

    const parsed = parsePostSource('sample', raw);
    expect(parsed.meta).toMatchObject({
      slug: 'sample',
      category: 'biblical-reflection',
      tags: ['one', 'two'],
    });
    expect(parsePostSource('sample', raw.replace(/\n/g, '\r\n'))).toEqual(parsed);
  });

  it('matches the committed generated metadata for every post', () => {
    const parsed = fs
      .readdirSync(POSTS_DIR)
      .filter((file) => /\.mdx?$/.test(file))
      .sort()
      .map((file) => {
        const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8');
        const { meta, headings } = parsePostSource(file.replace(/\.mdx?$/, ''), raw);
        return { meta, headings };
      });

    // A failure here means src/posts changed without running `pnpm gen:posts`.
    expect(POSTS).toEqual(parsed);
    expect(Object.keys(POST_HTML)).toEqual(parsed.map(({ meta }) => meta.slug));
  });

  it('extracts the same h2/h3 ids, in order, that rehype-slug wrote into every post', () => {
    for (const { meta, headings } of POSTS) {
      const htmlIds = [...POST_HTML[meta.slug]!.matchAll(/<h[23] id="([^"]*)">/g)].map(
        (match) => match[1]
      );
      expect({ slug: meta.slug, ids: headings.map(({ id }) => id) }).toEqual({
        slug: meta.slug,
        ids: htmlIds,
      });
    }
    expect(POSTS.some(({ headings }) => headings.length > 0)).toBe(true);
  });
});
