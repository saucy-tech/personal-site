import { about } from '@/data/about';
import { portfolioAbout } from '@/data/portfolio-about';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/utils/og-card';
import { DEFAULT_OG_IMAGE } from '@/utils/open-graph';

// Site-wide share card: used by the homepage and by every page that does not
// ship its own card.
export const alt = DEFAULT_OG_IMAGE.alt;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OGImage() {
  return renderOgCard({
    label: 'Software engineer',
    title: portfolioAbout.headline,
    subtitle: 'Independent software engineer building his own products',
    footer: about.products.map((product) => product.name).join(' · '),
  });
}
