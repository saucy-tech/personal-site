import { SITE_NAME } from './constants';
import { DEFAULT_OG_IMAGE, pageMetadata, siteOpenGraph } from './open-graph';

describe('siteOpenGraph', () => {
  it('keeps the site-wide fields when a page only sets a url', () => {
    expect(siteOpenGraph({ url: '/blog' })).toEqual({
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      images: [DEFAULT_OG_IMAGE],
      url: '/blog',
    });
  });

  it('declares the default card as a 1200x630 PNG', () => {
    expect(DEFAULT_OG_IMAGE).toMatchObject({
      url: '/opengraph-image',
      width: 1200,
      height: 630,
      type: 'image/png',
    });
  });

  it('lets a page override the type and image', () => {
    const images = [{ url: '/custom.png', width: 1200, height: 630 }];
    expect(siteOpenGraph({ type: 'profile', images })).toMatchObject({
      type: 'profile',
      images,
      siteName: SITE_NAME,
    });
  });
});

describe('pageMetadata', () => {
  const page = { title: 'About', description: 'Who I am.', path: '/about' };

  it('gives Open Graph and Twitter the page text, the default card and site fields', () => {
    expect(pageMetadata(page)).toEqual({
      title: 'About',
      description: 'Who I am.',
      alternates: { canonical: '/about' },
      openGraph: {
        type: 'website',
        locale: 'en_US',
        siteName: SITE_NAME,
        title: 'About',
        description: 'Who I am.',
        url: '/about',
        images: [DEFAULT_OG_IMAGE],
      },
      twitter: {
        card: 'summary_large_image',
        creator: '@Saucy_Tech',
        title: 'About',
        description: 'Who I am.',
        images: [DEFAULT_OG_IMAGE],
      },
    });
  });

  it('points at the route card when the page ships one', () => {
    const image = { url: '/about/opengraph-image', width: 1200, height: 630, alt: 'About card' };
    const metadata = pageMetadata({ ...page, ownCardAlt: 'About card' });
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining(image)]);
    expect(metadata.twitter?.images).toEqual([expect.objectContaining(image)]);
  });
});
