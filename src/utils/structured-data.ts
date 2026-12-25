import { portfolioAbout } from '@/data/portfolio-about';
import {
  SITE_DESCRIPTION,
  SITE_DESCRIPTION_HIRING,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from '@/utils/constants';

interface SiteJsonLdInput {
  authorName: string;
  authorImagePath: string;
  sameAs: string[];
}

interface ProfilePageJsonLdInput {
  path: string;
  name: string;
  jobTitle: string;
  description: string;
  imagePath: string;
  sameAs: string[];
  dateModified?: string;
}

type JsonLdGraphNode = {
  '@type': string;
  [key: string]: unknown;
};

export function getSiteJsonLd(input: SiteJsonLdInput): {
  '@context': string;
  '@graph': JsonLdGraphNode[];
} {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: input.authorName,
        url: SITE_URL,
        image: absoluteUrl(input.authorImagePath),
        jobTitle: portfolioAbout.title,
        description: SITE_DESCRIPTION_HIRING,
        sameAs: input.sameAs,
      },
      {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
      },
    ],
  };
}

export function getProfilePageJsonLd(input: ProfilePageJsonLdInput): Record<string, unknown> {
  const pageUrl = absoluteUrl(input.path);

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: pageUrl,
    name: input.name,
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    mainEntity: {
      '@type': 'Person',
      name: input.name,
      url: SITE_URL,
      image: absoluteUrl(input.imagePath),
      jobTitle: input.jobTitle,
      description: input.description,
      sameAs: input.sameAs,
    },
  };
}
