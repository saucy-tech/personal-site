'use client';

import {
  BookOpenIcon,
  FunnelIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';

import { cn, formatPostDate } from '@/utils/helpers';
import {
  POST_CATEGORIES,
  slugifyTag,
  type PostCategory,
  type PostMeta,
} from '@/utils/post-taxonomy';

type CategoryFilter = 'all' | PostCategory;

const FILTER_BASE = 'group a11y-focus-ring rounded-full border transition';
const FILTER_ACTIVE = 'border-(--accent) bg-(--accent-transparent) text-(--text-primary)';
const FILTER_INACTIVE =
  'border-(--surface-border) bg-(--surface) text-(--text-secondary) hover:border-(--accent-border) hover:text-(--text-primary)';
// Accent text fails 4.5:1 on the active chip's accent tint in light mode, so a pressed
// chip's count switches to the primary text color.
const COUNT_CLASS = 'text-(--accent) group-aria-pressed:text-(--text-primary)';

const chipClass =
  'rounded-full border border-(--surface-border) bg-(--surface) px-3 py-1 text-xs text-(--text-secondary)';

/** How long typing pauses before the search text is written to the URL. */
const QUERY_URL_DELAY_MS = 250;

/**
 * Edits filter params in the address bar; null or '' removes one. Next keeps
 * `useSearchParams` in step with `replaceState`, and unlike `router.replace` it does
 * not refetch this dynamic page. Reads the live URL so quick edits never use stale params.
 */
function replaceParams(changes: Record<string, string | null>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
  }
  const search = params.toString();
  const { pathname, hash } = window.location;
  window.history.replaceState(null, '', `${pathname}${search ? `?${search}` : ''}${hash}`);
}

interface BlogArchiveProps {
  posts: PostMeta[];
}

function CategoryIcon({ category, className }: { category: PostCategory; className?: string }) {
  switch (category) {
    case 'daily-word':
      return <SparklesIcon aria-hidden="true" className={className} />;
    case 'biblical-reflection':
      return <BookOpenIcon aria-hidden="true" className={className} />;
    case 'essays-ideas':
      return <LightBulbIcon aria-hidden="true" className={className} />;
  }
}

function getCategoryCount(posts: PostMeta[], category: PostCategory) {
  return posts.filter((post) => post.category === category).length;
}

function matchesQuery(post: PostMeta, query: string) {
  if (!query) {
    return true;
  }

  const haystack = [
    post.title,
    post.cardTitle,
    post.excerpt,
    post.categoryLabel,
    post.series,
    ...post.tags,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return haystack.includes(query);
}

export default function BlogArchive({ posts }: BlogArchiveProps) {
  // The URL owns every filter. Only the search box keeps a local draft, so typing
  // stays instant while its URL write waits for a pause.
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const activeCategory: CategoryFilter =
    categoryParam && Object.hasOwn(POST_CATEGORIES, categoryParam)
      ? (categoryParam as PostCategory)
      : 'all';
  const activeTagSlug = searchParams.get('tag') || 'all';
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  // The `q` this component last read from or wrote to the URL. Anything else in the
  // URL came from outside (back button, nav link) and replaces the draft.
  const syncedQuery = useRef(urlQuery);

  useEffect(() => {
    if (urlQuery !== syncedQuery.current) {
      syncedQuery.current = urlQuery;
      startTransition(() => setQuery(urlQuery));
    }
  }, [urlQuery]);

  function commitQuery(value: string) {
    const next = value.trim();
    if (next !== syncedQuery.current) {
      syncedQuery.current = next;
      replaceParams({ q: next });
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => commitQuery(query), QUERY_URL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const categoryScopedPosts =
    activeCategory === 'all' ? posts : posts.filter((post) => post.category === activeCategory);

  const visibleTags = useMemo(
    () =>
      Array.from(
        categoryScopedPosts.reduce((tagMap, post) => {
          post.tags.forEach((tag) => {
            tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
          });

          return tagMap;
        }, new Map<string, number>())
      )
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 8)
        .map(([tag]) => ({ label: tag, slug: slugifyTag(tag) })),
    [categoryScopedPosts]
  );

  const filteredPosts = categoryScopedPosts.filter((post) => {
    const matchesTag =
      activeTagSlug === 'all' || post.tags.some((tag) => slugifyTag(tag) === activeTagSlug);
    return matchesTag && matchesQuery(post, deferredQuery);
  });

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-(--surface-border) bg-(--surface) p-4 sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm text-(--text-secondary)">
            <FunnelIcon aria-hidden="true" className="h-4 w-4 text-(--accent)" />
            Browse by type, topic, or scripture passage.
          </div>

          <label htmlFor="blog-search" className="relative block">
            <span className="sr-only">Search posts</span>
            <MagnifyingGlassIcon
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-secondary)"
            />
            <input
              id="blog-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              // Commit before a click lands: a late URL write would cancel that navigation.
              onBlur={(event) => commitQuery(event.target.value)}
              placeholder="Search titles, excerpts, tags, or series"
              className="a11y-focus-ring w-full rounded-sm border border-(--control-border) bg-(--background) py-3 pl-10 pr-4 text-sm text-(--text-primary) placeholder:text-(--text-muted) transition focus:border-(--accent)"
            />
          </label>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => replaceParams({ category: null, tag: null })}
              aria-pressed={activeCategory === 'all'}
              className={cn(
                FILTER_BASE,
                'px-4 py-2 text-sm',
                activeCategory === 'all' ? FILTER_ACTIVE : FILTER_INACTIVE
              )}
            >
              All Posts
              <span className={cn('ml-2', COUNT_CLASS)}>{posts.length}</span>
            </button>

            {Object.entries(POST_CATEGORIES).map(([category, details]) => {
              const categoryKey = category as PostCategory;
              const isActive = activeCategory === categoryKey;

              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => replaceParams({ category: categoryKey, tag: null })}
                  aria-pressed={isActive}
                  className={cn(
                    FILTER_BASE,
                    'inline-flex items-center gap-2 px-4 py-2 text-sm',
                    isActive ? FILTER_ACTIVE : FILTER_INACTIVE
                  )}
                >
                  <CategoryIcon category={categoryKey} className="h-4 w-4" />
                  {details.label}
                  <span className={COUNT_CLASS}>{getCategoryCount(posts, categoryKey)}</span>
                </button>
              );
            })}
          </div>

          {visibleTags.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
              <button
                type="button"
                onClick={() => replaceParams({ tag: null })}
                aria-pressed={activeTagSlug === 'all'}
                className={cn(
                  FILTER_BASE,
                  'px-3 py-1.5 text-xs uppercase tracking-wider',
                  activeTagSlug === 'all' ? FILTER_ACTIVE : FILTER_INACTIVE
                )}
              >
                All Topics
              </button>

              {visibleTags.map(({ label, slug }) => (
                <button
                  key={slug}
                  type="button"
                  onClick={() => replaceParams({ tag: slug })}
                  aria-pressed={activeTagSlug === slug}
                  className={cn(
                    FILTER_BASE,
                    'px-3 py-1.5 text-xs uppercase tracking-wider',
                    activeTagSlug === slug ? FILTER_ACTIVE : FILTER_INACTIVE
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-(--text-secondary)">
        <p aria-live="polite" aria-atomic="true">
          Showing <span className="text-(--text-primary)">{filteredPosts.length}</span> of{' '}
          <span className="text-(--text-primary)">{posts.length}</span> posts
        </p>
        {(activeCategory !== 'all' || activeTagSlug !== 'all' || query) && (
          <button
            type="button"
            onClick={() => {
              syncedQuery.current = '';
              setQuery('');
              replaceParams({ category: null, tag: null, q: null });
            }}
            className="a11y-focus-ring rounded-xs text-(--accent) transition hover:text-(--text-primary)"
          >
            Clear filters
          </button>
        )}
      </div>

      {filteredPosts.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredPosts.map((post) => (
            // The title link stretches over the card (after:inset-0), so the whole card is
            // clickable while its accessible name stays the post title.
            <article
              key={post.slug}
              className="group relative flex h-full flex-col rounded-md border border-(--surface-border) bg-(--surface) p-5 transition-colors hover:border-(--accent-border) focus-within:border-(--accent-border)"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-(--text-secondary)">
                <CategoryIcon category={post.category} className="h-4 w-4 text-(--accent)" />
                <span>{post.categoryLabel}</span>
                <span aria-hidden="true">•</span>
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              </div>

              <h3 className="mt-4 text-xl font-semibold leading-tight">
                <Link
                  href={`/blog/${post.slug}`}
                  className="a11y-focus-ring rounded-xs text-(--text-primary) transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-(--accent)"
                >
                  {post.title}
                </Link>
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">{post.excerpt}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {post.series && <span className={chipClass}>{post.series}</span>}
                {post.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className={chipClass}>
                    {tag}
                  </span>
                ))}
              </div>

              {/* Visual cue only: the stretched title link already covers this. */}
              <p aria-hidden="true" className="mt-auto pt-5 text-sm font-medium text-(--accent)">
                Read article →
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-(--surface-border) bg-(--surface) p-8 text-center">
          <p className="text-lg font-medium text-(--text-primary)">No posts match that filter.</p>
          <p className="mt-2 text-sm text-(--text-secondary)">
            Try a broader category, clear the topic filter, or search a different keyword.
          </p>
        </div>
      )}
    </div>
  );
}
