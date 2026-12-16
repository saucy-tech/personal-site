import { notFound } from 'next/navigation';

import { AUTHOR_NAME } from '@/utils/constants';
import { formatPostDate } from '@/utils/helpers';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/utils/og-card';
import { getAllPostsMeta, getPostBySlug } from '@/utils/posts';

export const alt = 'Blog post preview image';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamicParams = false;

export async function generateStaticParams() {
  return getAllPostsMeta().map((post) => ({ slug: post.slug }));
}

export default async function OGImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return renderOgCard({
    label: post.categoryLabel,
    meta: formatPostDate(post.date),
    title: post.title,
    body: post.excerpt,
    footer: post.series ? `${AUTHOR_NAME} · ${post.series}` : AUTHOR_NAME,
  });
}
