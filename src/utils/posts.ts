import type { Metadata } from 'next';

import { POST_HTML, POSTS } from '@/utils/posts-data.generated';
import type { Post, PostMeta } from '@/utils/post-taxonomy';
import { absoluteUrl } from '@/utils/constants';

// This module runs in the Worker. Frontmatter, headings and HTML are all computed
// by `pnpm gen:posts`; keep parsers (gray-matter, js-yaml, zod, ...) out of it.

interface PostQueryOptions {
  includeFuture?: boolean;
}

const SITE_TIME_ZONE = 'America/New_York';

/** Same-series neighbors in chronological reading order (oldest → newest). */
export function getSeriesChronoNeighbors(post: Pick<PostMeta, 'slug' | 'series' | 'date'>): {
  previous: PostMeta | null;
  next: PostMeta | null;
} {
  if (!post.series) {
    return { previous: null, next: null };
  }
  const inSeries = getAllPostsMeta()
    .filter((p) => p.series === post.series)
    .sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  const idx = inSeries.findIndex((p) => p.slug === post.slug);
  if (idx === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: inSeries[idx - 1] ?? null,
    next: inSeries[idx + 1] ?? null,
  };
}

function getTodayDateString(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isPublishedDate(date: string): boolean {
  return !date || date <= getTodayDateString();
}

export function getAllPostsMeta(options: PostQueryOptions = {}): PostMeta[] {
  const { includeFuture = false } = options;

  return POSTS.map((entry) => entry.meta)
    .filter((post) => includeFuture || isPublishedDate(post.date))
    .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}

// Note: the post body is compiled to HTML at build time (gen:posts) because
// Cloudflare Workers disallow the runtime code generation next-mdx-remote uses.
export async function getPostBySlug(
  slug: string,
  options: PostQueryOptions = {}
): Promise<Post | null> {
  const { includeFuture = false } = options;
  const parsedPost = POSTS.find((entry) => entry.meta.slug === slug);
  if (!parsedPost) {
    return null;
  }
  const post = {
    ...parsedPost.meta,
    html: POST_HTML[slug] ?? '',
    headings: parsedPost.headings,
  };

  if (!includeFuture && !isPublishedDate(post.date)) {
    return null;
  }

  return post;
}

export function getRelatedPosts(
  post: Pick<PostMeta, 'slug' | 'category' | 'tags'>,
  limit = 3
): PostMeta[] {
  const candidates = getAllPostsMeta().filter((candidate) => candidate.slug !== post.slug);
  const normalizedPostTags = new Set(post.tags.map((tag) => tag.toLowerCase()));

  const primaryMatches = candidates
    .map((candidate) => {
      const sharedTagCount = candidate.tags.reduce((count, tag) => {
        return normalizedPostTags.has(tag.toLowerCase()) ? count + 1 : count;
      }, 0);
      const sameCategory = candidate.category === post.category;
      const score = (sameCategory ? 2 : 0) + sharedTagCount * 3;

      return {
        candidate,
        score,
        sharedTagCount,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      if (a.sharedTagCount !== b.sharedTagCount) {
        return b.sharedTagCount - a.sharedTagCount;
      }
      return b.candidate.date.localeCompare(a.candidate.date);
    })
    .map((item) => item.candidate);

  const related = [...primaryMatches];

  for (const candidate of candidates) {
    if (related.length >= limit) {
      break;
    }
    if (related.some((relatedPost) => relatedPost.slug === candidate.slug)) {
      continue;
    }
    related.push(candidate);
  }

  return related.slice(0, limit);
}

export function getPostOgImageUrl(slug: string): string {
  return absoluteUrl(`/blog/${slug}/opengraph-image`);
}

export async function getPostOgMeta(slug: string): Promise<Metadata | null> {
  const post = await getPostBySlug(slug);
  if (!post) {
    return null;
  }

  const { title, excerpt } = post;
  const imageUrl = getPostOgImageUrl(slug);
  const url = absoluteUrl(`/blog/${slug}`);

  return {
    title,
    description: excerpt,
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title,
      description: excerpt,
      type: 'article',
      url,
      publishedTime: post.date,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: excerpt,
      images: [imageUrl],
    },
  };
}
