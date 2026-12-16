import Link from 'next/link';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import BlogArchive from '@/components/BlogArchive';
import PageLayout from '@/components/PageLayout';
import { pageMetadata } from '@/utils/open-graph';
import SubscribeForm from '@/components/SubscribeForm';
import { formatPostDate } from '@/utils/helpers';
import { getAllPostsMeta } from '@/utils/posts';
import { POST_CATEGORIES } from '@/utils/post-taxonomy';

const cardClass = 'rounded-md border border-(--surface-border) bg-(--surface) p-5';
const eyebrowClass = 'text-sm uppercase tracking-widest text-(--text-secondary)';
const linkClass =
  'a11y-focus-ring inline-flex rounded-xs text-sm font-medium text-(--accent) underline underline-offset-4 transition hover:text-(--text-primary)';
const chipClass =
  'rounded-full border border-(--surface-border) bg-(--surface) px-3 py-1 text-xs text-(--text-secondary)';

export const metadata: Metadata = pageMetadata({
  title: 'Articles & Reflections',
  description: 'Essays, field notes, and biblical reflections.',
  path: '/blog',
});

export default function BlogIndex() {
  const posts = getAllPostsMeta();
  const latest = posts[0];
  const seriesCount = new Set(posts.map((post) => post.series).filter(Boolean)).size;
  const categoryCards = Object.entries(POST_CATEGORIES).map(([category, details]) => {
    const categoryPosts = posts.filter((post) => post.category === category);

    return {
      key: category,
      label: details.label,
      description: details.description,
      href: 'href' in details ? details.href : undefined,
      count: categoryPosts.length,
      latest: categoryPosts[0],
    };
  });

  const statCards = [
    { label: 'Posts', value: posts.length },
    { label: 'Series', value: seriesCount },
    { label: 'Categories', value: Object.keys(POST_CATEGORIES).length },
  ];

  return (
    <PageLayout title="Articles & Reflections" backHref="/" backLabel="Back to Home">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)]">
        <section>
          <p className={eyebrowClass}>Writing Library</p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold leading-tight">
            Biblical reflections, daily devotions, and essays with room to browse.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-(--text-secondary)">
            Search by topic, filter by category, or jump into the newest post without digging
            through an archive.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#library"
              className="a11y-focus-ring inline-flex min-h-11 items-center rounded-sm bg-(--accent) px-5 text-sm font-medium text-(--on-accent) transition hover:bg-(--accent-dark)"
            >
              Browse the library
            </a>
            <a
              href="#subscribe"
              className="a11y-focus-ring inline-flex min-h-11 items-center rounded-sm border border-(--accent-border) px-5 text-sm font-medium text-(--accent) transition hover:bg-(--accent-transparent)"
            >
              Subscribe for updates
            </a>
          </div>

          <dl className="mt-8 grid grid-cols-3 gap-3">
            {statCards.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col-reverse justify-end gap-1 rounded-sm border border-(--surface-border) bg-(--surface) px-4 py-3"
              >
                <dt className="text-sm leading-snug text-(--text-secondary)">{stat.label}</dt>
                <dd className="text-lg font-semibold leading-tight sm:text-xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {latest && (
          <section aria-labelledby="latest-post" className={cardClass}>
            <h2 id="latest-post" className={eyebrowClass}>
              Latest Post
            </h2>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className={chipClass}>{latest.categoryLabel}</span>
              <span className={chipClass}>{formatPostDate(latest.date)}</span>
              {latest.series && <span className={chipClass}>{latest.series}</span>}
            </div>

            <h3 className="mt-4 text-xl font-semibold leading-tight">{latest.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">{latest.excerpt}</p>

            <Link href={`/blog/${latest.slug}`} className={`mt-4 ${linkClass}`}>
              Read the latest article →
            </Link>
          </section>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {categoryCards.map((category) => (
          <section
            key={category.key}
            aria-labelledby={`category-${category.key}`}
            className={cardClass}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={`category-${category.key}`} className="text-lg font-semibold leading-tight">
                {category.label}
              </h2>
              <span className={chipClass}>{category.count} posts</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">
              {category.description}
            </p>
            <div className="mt-4 flex flex-col items-start gap-2">
              {category.key === 'daily-word' && (
                <a
                  href="https://morningportion.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Read new entries at morningportion.com →
                </a>
              )}
              {category.href && (
                <Link href={category.href} className={linkClass}>
                  Browse the archive →
                </Link>
              )}
              {category.latest && (
                <Link href={`/blog/${category.latest.slug}`} className={linkClass}>
                  Latest: {category.latest.title}
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>

      <section id="library" aria-labelledby="library-heading" className="scroll-mt-8 space-y-4">
        <h2 id="library-heading" className="text-2xl font-semibold">
          Explore the Library
        </h2>
        <p className="text-base leading-relaxed text-(--text-secondary)">
          Search by topic, filter by category, and browse recent writing without digging through a
          long archive.
        </p>
        <Suspense fallback={<p className="text-sm text-(--text-secondary)">Loading filters…</p>}>
          <BlogArchive posts={posts} />
        </Suspense>
      </section>

      <section id="subscribe" aria-labelledby="subscribe-heading" className="scroll-mt-8 space-y-4">
        <h2 id="subscribe-heading" className="text-2xl font-semibold">
          Subscribe
        </h2>
        <p className="text-base leading-relaxed text-(--text-secondary)">
          New essays, field notes, and writing — straight to your inbox.
        </p>
        <SubscribeForm />
      </section>
    </PageLayout>
  );
}
