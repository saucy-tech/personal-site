import { about } from '@/data/about';
import { portfolioAbout } from '@/data/portfolio-about';
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/utils/og-card';

export const alt = `${portfolioAbout.headline}, ${portfolioAbout.title}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OGImage() {
  return renderOgCard({
    label: 'Portfolio',
    title: portfolioAbout.headline,
    subtitle: portfolioAbout.title,
    footer: about.products.map((product) => product.name).join(' · '),
  });
}
