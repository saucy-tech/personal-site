import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import DevotionAudio from '@/components/DevotionAudio';
import PageLayout from '@/components/PageLayout';
import PostTableOfContents from '@/components/PostTableOfContents';
import ReadingProgress from '@/components/ReadingProgress';
import ShareButtons from '@/components/ShareButtons';
import SubscribeCard from '@/components/SubscribeCard';
import { formatPostDate } from '@/utils/helpers';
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

const chipClass =
  'rounded-full border border-(--surface-border) bg-(--surface) px-3 py-1 text-xs text-(--text-secondary)';

const POST_BODY_ID = 'post-body';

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
      <ReadingProgress targetId={POST_BODY_ID} />
      <script
        suppressHydrationWarning
        type="application/ld+json"
        {...(nonce ? { nonce } : {})}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="grid max-w-6xl gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div id="post-top" className="space-y-10">
          <div className="max-w-3xl">
            <div className="flex flex-wrap gap-2">
              <span className={chipClass}>{post.categoryLabel}</span>
              <span className={chipClass}>{formatPostDate(post.date)}</span>
              <span className={chipClass}>{post.readingTimeMinutes} min read</span>
              {post.series && <span className={chipClass}>{post.series}</span>}
            </div>

            {post.excerpt && (
              <p className="mt-6 text-lg leading-relaxed text-(--text-secondary)">{post.excerpt}</p>
            )}

            {post.tags.length > 0 && (
              <ul aria-label="Tags" className="mt-6 flex flex-wrap gap-1.5 print:hidden">
                {post.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-sm border border-(--surface-border) px-1.5 py-0.5 font-mono text-xs text-(--text-secondary)"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {post.audio && (
            <div className="print:hidden">
              <DevotionAudio src={post.audio} title={post.title} />
            </div>
          )}

          {(seriesNeighbors.previous || seriesNeighbors.next) && (
            <section
              aria-label="Series navigation"
              className="rounded-md border border-(--surface-border) bg-(--surface) px-5 py-4 text-sm print:hidden"
            >
              <p className="text-xs uppercase tracking-widest text-(--text-secondary)">
                In this series
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                {seriesNeighbors.previous && (
                  <Link
                    href={`/blog/${seriesNeighbors.previous.slug}`}
                    className="a11y-focus-ring rounded-xs font-medium text-(--accent) underline underline-offset-4 hover:text-(--text-primary)"
                  >
                    ← {seriesNeighbors.previous.title}
                  </Link>
                )}
                {seriesNeighbors.next && (
                  <Link
                    href={`/blog/${seriesNeighbors.next.slug}`}
                    className="a11y-focus-ring rounded-xs font-medium text-(--accent) underline underline-offset-4 hover:text-(--text-primary)"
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

          <article
            id={POST_BODY_ID}
            className="prose prose-invert prose-p:text-[1.05rem] prose-p:leading-8 prose-headings:scroll-mt-24 prose-headings:font-semibold prose-headings:text-(--text-primary) prose-h2:mt-12 prose-h2:border-t prose-h2:border-(--surface-border) prose-h2:pt-8 prose-h2:text-2xl prose-h3:mt-10 prose-h3:text-xl prose-a:text-(--accent) prose-a:underline prose-a:decoration-[0.1em] prose-a:underline-offset-[0.2em] prose-a:hover:text-(--text-primary) prose-a:a11y-focus-ring prose-a:rounded-xs prose-strong:text-(--text-primary) prose-blockquote:rounded-sm prose-blockquote:border-l-4 prose-blockquote:border-(--accent) prose-blockquote:bg-(--surface) prose-blockquote:px-6 prose-blockquote:py-4 prose-blockquote:text-(--text-primary) prose-hr:border-(--surface-border) prose-img:rounded-md prose-img:border prose-img:border-(--surface-border) prose-figcaption:text-sm prose-figcaption:text-(--text-secondary) editorial-measure"
          >
            {/* Compiled from markdown at build time (gen:posts); Workers cannot
                run next-mdx-remote's request-time compile (no dynamic codegen). */}
            <div dangerouslySetInnerHTML={{ __html: post.html }} />
          </article>

          <div className="print:hidden">
            <ShareButtons
              title={post.title}
              url={absoluteUrl(`/blog/${post.slug}`)}
              excerpt={post.excerpt}
            />
          </div>

          {relatedPosts.length > 0 && (
            <section aria-labelledby="related-posts" className="space-y-4 print:hidden">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <h2 id="related-posts" className="text-2xl font-semibold">
                  Keep reading
                </h2>
                <Link
                  href="/blog"
                  className="a11y-focus-ring rounded-xs text-sm font-medium text-(--accent) underline underline-offset-4 transition hover:text-(--text-primary)"
                >
                  Browse all posts
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {relatedPosts.map((relatedPost) => (
                  // The title link stretches over the card, as in BlogArchive.
                  <article
                    key={relatedPost.slug}
                    className="group relative rounded-md border border-(--surface-border) bg-(--surface) p-5 transition-colors hover:border-(--accent-border) focus-within:border-(--accent-border)"
                  >
                    <p className="text-xs uppercase tracking-wider text-(--text-secondary)">
                      {formatPostDate(relatedPost.date)}
                    </p>
                    <h3 className="mt-3 text-lg font-semibold leading-tight">
                      <Link
                        href={`/blog/${relatedPost.slug}`}
                        className="a11y-focus-ring rounded-xs transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-(--accent)"
                      >
                        {relatedPost.title}
                      </Link>
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">
                      {relatedPost.excerpt}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Subscribe" className="print:hidden">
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
