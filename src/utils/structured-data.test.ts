import { getProfilePageJsonLd, getSiteJsonLd } from '@/utils/structured-data';
import { SITE_URL, absoluteUrl } from '@/utils/constants';

describe('structured data helpers', () => {
  it('describes the person and the website', () => {
    const jsonLd = getSiteJsonLd({
      authorName: 'Brandon Sauceda',
      authorImagePath: '/headshot.jpeg',
      sameAs: ['https://x.com/Saucy_Tech'],
    });

    const personNode = jsonLd['@graph'].find((node) => node['@type'] === 'Person');
    expect(personNode?.name).toBe('Brandon Sauceda');

    const websiteNode = jsonLd['@graph'].find((node) => node['@type'] === 'WebSite');
    expect(websiteNode).toBeDefined();
  });

  it('builds ProfilePage JSON-LD with a Person mainEntity', () => {
    const jsonLd = getProfilePageJsonLd({
      path: '/portfolio',
      name: 'Brandon Sauceda',
      jobTitle: 'IT Applications and GIS Manager · Software Engineer',
      description: 'Ten years in Georgia government technology.',
      imagePath: '/headshot.jpeg',
      sameAs: ['https://github.com/saucy-tech'],
      dateModified: '2026-05-21',
    });

    expect(jsonLd['@type']).toBe('ProfilePage');
    expect(jsonLd.url).toBe(absoluteUrl('/portfolio'));
    expect(jsonLd.dateModified).toBe('2026-05-21');
    expect(jsonLd.mainEntity).toEqual({
      '@type': 'Person',
      name: 'Brandon Sauceda',
      url: SITE_URL,
      image: absoluteUrl('/headshot.jpeg'),
      jobTitle: 'IT Applications and GIS Manager · Software Engineer',
      description: 'Ten years in Georgia government technology.',
      sameAs: ['https://github.com/saucy-tech'],
    });
  });

  it('omits dateModified from ProfilePage JSON-LD when not provided', () => {
    const jsonLd = getProfilePageJsonLd({
      path: '/portfolio',
      name: 'Brandon Sauceda',
      jobTitle: 'Software Engineer',
      description: 'Builder.',
      imagePath: '/headshot.jpeg',
      sameAs: [],
    });

    expect(jsonLd).not.toHaveProperty('dateModified');
  });
});
