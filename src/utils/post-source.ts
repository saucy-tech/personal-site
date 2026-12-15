/**
 * Build-time parsing of archived post sources: frontmatter, reading time and
 * table-of-contents headings. Used by `scripts/generate-posts-data.ts` and tests.
 *
 * Do not import this from anything the Worker serves: it pulls in gray-matter,
 * js-yaml, github-slugger and zod. Runtime code reads the generated data through
 * `src/utils/posts.ts`. Imports here are relative because `pnpm gen:posts` runs
 * under ts-node without the `@/` path alias.
 */
import GithubSlugger from 'github-slugger';
import matter from 'gray-matter';
import { load as yamlLoad } from 'js-yaml';

import { frontmatterSchema } from './frontmatter-schema';
import { toPostMeta, type PostHeading, type PostRecord } from './post-taxonomy';

const WORDS_PER_MINUTE = 200;

function stripMdxFrontmatter(value: string): string {
  return value.replace(/^---[\s\S]*?---\s*/, '');
}

function stripMdxCodeFences(value: string): string {
  return value.replace(/```[\s\S]*?```/g, ' ');
}

function normalizeHeadingText(value: string): string {
  return value
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ids must match the ones rehype-slug writes into the compiled HTML (both use github-slugger). */
export function extractPostHeadings(content: string): PostHeading[] {
  const withoutFrontmatter = stripMdxFrontmatter(content);
  const withoutCodeBlocks = stripMdxCodeFences(withoutFrontmatter);
  const lines = withoutCodeBlocks.split('\n');
  const headings: PostHeading[] = [];
  const slugger = new GithubSlugger();

  for (const line of lines) {
    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) {
      continue;
    }

    const level = match[1]!.length as 2 | 3;
    const text = normalizeHeadingText(match[2]!);
    if (!text) {
      continue;
    }

    headings.push({
      id: slugger.slug(text),
      text,
      level,
    });
  }

  return headings;
}

export function getReadingTimeFromContent(content: string): number {
  const plainText = stripMdxCodeFences(stripMdxFrontmatter(content))
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_~[\](){}|\\/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = plainText ? plainText.split(' ').length : 0;
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
}

/**
 * Parses one raw MDX file, throwing with the file name and every issue when the
 * frontmatter is invalid. `content` is the markdown body without frontmatter.
 */
export function parsePostSource(slug: string, raw: string): PostRecord & { content: string } {
  // Windows checkouts may use CRLF; normalize so generated output is identical everywhere.
  const { data, content } = matter(raw.replace(/\r\n/g, '\n'), {
    // gray-matter targets js-yaml 3; the repo uses js-yaml 5 (no safeLoad),
    // so supply the engine explicitly.
    engines: {
      yaml: { parse: (str: string) => yamlLoad(str) as Record<string, unknown> },
    },
  });
  const result = frontmatterSchema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Frontmatter validation failed for "${slug}.mdx":\n${issues}`);
  }

  return {
    meta: toPostMeta(slug, result.data, getReadingTimeFromContent(content)),
    headings: extractPostHeadings(content),
    content,
  };
}
