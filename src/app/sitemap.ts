import { MetadataRoute } from 'next';

import { aboutLastUpdated } from '@/data/about';
import { awardsLastUpdated } from '@/data/awards';
import { fieldNotesLastUpdated } from '@/data/field-notes';
import { portfolioAboutLastUpdated } from '@/data/portfolio-about';
import { projectsLastUpdated } from '@/data/projects';
import { resumeLastUpdated } from '@/data/resume';
import { absoluteUrl } from '@/utils/constants';
import { getAllPostsMeta } from '@/utils/posts';

// Pages whose copy lives in the page file have no data-file date to read.
// Bump these when the page content changes.
const PRIVACY_LAST_UPDATED = '2026-09-22';
const SUPPORT_LAST_UPDATED = '2026-11-27';
const BITCOIN_LAST_UPDATED = '2026-12-25';

/** Newest of several ISO dates, which compare correctly as strings. */
function newest(...dates: string[]): string | undefined {
  return dates.sort().at(-1);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const allPosts = getAllPostsMeta();
  const posts = allPosts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: post.date,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  // `/links` is noindex, so it stays out.
  return [
    {
      url: absoluteUrl('/'),
      lastModified: newest(projectsLastUpdated, fieldNotesLastUpdated),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: absoluteUrl('/daily-word'),
      lastModified: allPosts.find((post) => post.category === 'daily-word')?.date,
      changeFrequency: 'yearly',
      priority: 0.6,
    },
    {
      url: absoluteUrl('/about'),
      lastModified: aboutLastUpdated,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: absoluteUrl('/blog'),
      lastModified: allPosts[0]?.date,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: absoluteUrl('/support'),
      lastModified: SUPPORT_LAST_UPDATED,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: absoluteUrl('/portfolio'),
      lastModified: newest(portfolioAboutLastUpdated, projectsLastUpdated, awardsLastUpdated),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/notes'),
      lastModified: fieldNotesLastUpdated,
      changeFrequency: 'weekly',
      priority: 0.65,
    },
    {
      url: absoluteUrl('/resume'),
      lastModified: resumeLastUpdated,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: absoluteUrl('/bitcoin'),
      lastModified: BITCOIN_LAST_UPDATED,
      changeFrequency: 'monthly',
      priority: 0.55,
    },
    {
      url: absoluteUrl('/privacy'),
      lastModified: PRIVACY_LAST_UPDATED,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    ...posts,
  ];
}
