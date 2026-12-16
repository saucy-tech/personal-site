import type { Metadata } from 'next';
import Link from 'next/link';

import PageLayout from '@/components/PageLayout';
import { pageMetadata } from '@/utils/open-graph';
import { formatPostDate } from '@/utils/helpers';
import { getAllPostsMeta } from '@/utils/posts';

const chipClass =
  'rounded-full border border-(--surface-border) bg-(--surface) px-2.5 py-0.5 text-xs text-(--text-secondary)';

export const metadata: Metadata = pageMetadata({
  title: 'The Daily Word',
  description: "Archive of weekday scripture reflections from Brandon's Sunday School series.",
  path: '/daily-word',
});

export default function DailyWordPage() {
  const allPosts = getAllPostsMeta();
  const posts = allPosts.filter((post) => post.category === 'daily-word');
  const currentSeries = posts[0]?.series;

  return (
    <PageLayout title="The Daily Word" backHref="/" backLabel="Back to Home">
      <section>
        <p className="max-w-2xl text-base leading-relaxed text-(--text-secondary)">
          A weekday scripture reflection series rooted in the Sunday School lessons. Each post is a
          2-minute read. This archive runs through May 2026. New entries now publish at The Morning
          Portion.
        </p>

        {currentSeries && (
          <p className="mt-4 text-sm text-(--text-secondary)">
            Final Series on Archive:{' '}
            <span className="font-medium text-(--text-primary)">{currentSeries}</span>
          </p>
        )}

        <a
          href="https://morningportion.com"
          target="_blank"
          rel="noopener noreferrer"
          className="a11y-focus-ring mt-6 inline-flex min-h-11 items-center rounded-sm bg-(--accent) px-5 py-2 text-sm font-medium text-(--on-accent) transition hover:bg-(--accent-dark)"
        >
          Read new entries at morningportion.com →
        </a>
      </section>

      {/* Post list */}
      <section aria-labelledby="all-posts" className="space-y-4">
        <h2 id="all-posts" className="text-2xl font-semibold">
          All Posts — {posts.length} total
        </h2>

        <div className="grid gap-3">
          {posts.map((post) => (
            // The title link stretches over the card, as in BlogArchive.
            <article
              key={post.slug}
              className="group relative rounded-md border border-(--surface-border) bg-(--surface) p-5 transition-colors hover:border-(--accent-border) focus-within:border-(--accent-border)"
            >
              <div className="flex flex-wrap items-center gap-2">
                <time dateTime={post.date} className="text-xs text-(--text-secondary)">
                  {formatPostDate(post.date)}
                </time>
                {post.series && <span className={chipClass}>{post.series}</span>}
              </div>
              <h3 className="mt-2 text-base font-semibold leading-snug">
                <Link
                  href={`/blog/${post.slug}`}
                  className="a11y-focus-ring rounded-xs transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-(--accent)"
                >
                  {post.title}
                </Link>
              </h3>
              {post.excerpt && (
                <p className="mt-1.5 text-sm leading-relaxed text-(--text-secondary) line-clamp-2">
                  {post.excerpt}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </PageLayout>
  );
}
