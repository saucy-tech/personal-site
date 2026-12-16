import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import DevotionAudio from '@/components/DevotionAudio';
import PageLayout from '@/components/PageLayout';
import PostTableOfContents from '@/components/PostTableOfContents';
import ReadingProgress from '@/components/ReadingProgress';
import ShareButtons from '@/components/ShareButtons';
import SubscribeCard from '@/components/SubscribeCard';
import { cn, formatPostDate } from '@/utils/helpers';
import {
  getAllPostsMeta,
  getPostBySlug,
  getPostOgImageUrl,
  getPostOgMeta,
  getRelatedPosts,
  getSeriesChronoNeighbors,
} from '@/utils/posts';
import { AUTHOR_NAME, absoluteUrl } from '@/utils/constants';
import { siteOpenGraph, siteTwitter } from '@/utils/open-graph';
import { getPostJsonLd } from '@/utils/structured-data';

/** Uses the shared `--surface` token when defined, else a light/dark-safe foreground tint. */
const surface = 'bg-[var(--surface,color-mix(in_srgb,var(--foreground)_4%,transparent))]';

const chipClass = cn(
  'rounded-full border border-(--surface-border) px-3 py-1 text-xs text-(--text-secondary)',
  surface
);

export async function generateStaticParams() {
  return getAllPostsMeta().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const metadata = await getPostOgMeta(slug);
  if (!metadata) {
    notFound();
  }

  // getPostOgMeta sets only the post-specific fields; add the site-wide ones.
  return {
    ...metadata,
    openGraph: siteOpenGraph(metadata.openGraph ?? {}),
    twitter: siteTwitter(metadata.twitter ?? {}),
  };
}

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }
  const relatedPosts = getRelatedPosts(post, 3);
  const seriesNeighbors = getSeriesChronoNeighbors(post);
  const showTableOfContents = post.headings.length >= 3;

  const jsonLd = getPostJsonLd({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    category: post.category,
    tags: post.tags,
    imageUrl: getPostOgImageUrl(post.slug),
    authorName: AUTHOR_NAME,
  });

  return (
    <PageLayout title={post.title} backHref="/blog" backLabel="Back to Blog">
      <ReadingProgress />
      <script
        suppressHydrationWarning
        type="application/ld+json"
        {...(nonce ? { nonce } : {})}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto grid max-w-6xl gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div id="post-top" className="space-y-10">
          <section className="overflow-hidden rounded-4xl border border-(--accent-border) bg-[radial-gradient(circle_at_top_right,rgb(var(--accent-rgb)/0.18),transparent_42%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-(--accent-border) bg-(--accent-transparent) px-3 py-1 text-xs uppercase tracking-[0.18em] text-(--accent)">
                {post.categoryLabel}
              </span>
              <span className={chipClass}>{formatPostDate(post.date)}</span>
              <span className={chipClass}>{post.readingTimeMinutes} min read</span>
              {post.series && <span className={chipClass}>{post.series}</span>}
            </div>

            {post.excerpt && (
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-(--text-secondary) sm:text-xl">
                {post.excerpt}
              </p>
            )}

            {post.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span key={tag} className={chipClass}>
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </section>

          {post.audio && <DevotionAudio src={post.audio} title={post.title} />}

          {(seriesNeighbors.previous || seriesNeighbors.next) && (
            <section
              aria-label="Series navigation"
              className="rounded-2xl border border-(--accent-border) bg-(--accent-transparent) px-4 py-3 text-sm"
            >
              <p className="text-xs uppercase tracking-[0.18em] text-(--accent)">In this series</p>
              <div className="mt-2 flex flex-wrap gap-4">
                {seriesNeighbors.previous && (
                  <Link
                    href={`/blog/${seriesNeighbors.previous.slug}`}
                    className="a11y-focus-ring font-medium text-(--text-primary) hover:text-(--accent)"
                  >
                    ← {seriesNeighbors.previous.title}
                  </Link>
                )}
                {seriesNeighbors.next && (
                  <Link
                    href={`/blog/${seriesNeighbors.next.slug}`}
                    className="a11y-focus-ring font-medium text-(--text-primary) hover:text-(--accent)"
                  >
                    {seriesNeighbors.next.title} →
                  </Link>
                )}
              </div>
            </section>
          )}

          {showTableOfContents && (
            <div className="xl:hidden">
              <PostTableOfContents headings={post.headings} />
            </div>
          )}

          <article className="prose prose-invert prose-p:text-[1.05rem] prose-p:leading-8 prose-headings:scroll-mt-24 prose-headings:font-semibold prose-headings:text-(--text-primary) prose-h2:mt-12 prose-h2:border-t prose-h2:border-(--surface-border) prose-h2:pt-8 prose-h2:text-2xl prose-h3:mt-10 prose-h3:text-xl prose-a:text-(--accent) prose-a:no-underline prose-a:decoration-[0.1em] prose-a:underline-offset-[0.2em] prose-a:hover:text-(--text-primary) focus-visible:prose-a:rounded-xs focus-visible:prose-a:outline-hidden focus-visible:prose-a:ring-2 focus-visible:prose-a:ring-(--focus-ring) focus-visible:prose-a:ring-offset-2 focus-visible:prose-a:ring-offset-(--background) [&_a]:prose-headings:no-underline [&_a]:prose-headings:text-(--accent) [&_a]:prose-headings:hover:text-(--text-primary) prose-strong:text-(--text-primary) prose-blockquote:rounded-2xl prose-blockquote:border-l-4 prose-blockquote:border-(--accent) prose-blockquote:bg-[var(--surface,color-mix(in_srgb,var(--foreground)_4%,transparent))] prose-blockquote:px-6 prose-blockquote:py-4 prose-blockquote:text-(--text-primary) prose-hr:border-(--surface-border) prose-img:rounded-3xl prose-img:border prose-img:border-(--surface-border) prose-img:shadow-[0_18px_40px_rgba(0,0,0,0.25)] prose-figcaption:text-sm prose-figcaption:text-(--text-secondary) editorial-measure">
            {/* Compiled from markdown at build time (gen:posts); Workers cannot
                run next-mdx-remote's request-time compile (no dynamic codegen). */}
            <div dangerouslySetInnerHTML={{ __html: post.html }} />
          </article>

          <ShareButtons
            title={post.title}
            url={absoluteUrl(`/blog/${post.slug}`)}
            excerpt={post.excerpt}
          />

          {relatedPosts.length > 0 && (
            <section
              className={cn('rounded-4xl border border-(--surface-border) p-6 sm:p-8', surface)}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.18em] text-(--accent)">
                    Related Posts
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-(--text-primary)">
                    Keep reading
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="a11y-focus-ring rounded-xs text-sm font-medium text-(--accent) transition hover:text-(--text-primary)"
                >
                  Browse all posts
                </Link>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {relatedPosts.map((relatedPost) => (
                  <Link
                    key={relatedPost.slug}
                    href={`/blog/${relatedPost.slug}`}
                    className={cn(
                      'a11y-focus-ring group rounded-3xl border border-(--accent-border) p-5 transition hover:border-(--accent) hover:bg-(--accent-transparent)',
                      surface
                    )}
                  >
                    <p className="text-xs uppercase tracking-[0.18em] text-(--accent)">
                      {formatPostDate(relatedPost.date)}
                    </p>
                    <h3 className="mt-3 text-xl font-semibold leading-tight text-(--text-primary) transition group-hover:text-(--accent)">
                      {relatedPost.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">
                      {relatedPost.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Subscribe">
            <SubscribeCard context="post" />
          </section>
        </div>

        {showTableOfContents && (
          <aside className="hidden xl:block">
            <PostTableOfContents headings={post.headings} />
          </aside>
        )}
      </div>
    </PageLayout>
  );
}
