import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/utils/og-card';

export const alt = 'Bitcoin Resources: the ideas that shaped how I understand Bitcoin';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OGImage() {
  return renderOgCard({
    label: 'Bitcoin',
    title: 'Bitcoin Resources',
    subtitle: 'The ideas that shaped how I understand Bitcoin',
    footer: 'Brandon Sauceda',
  });
}
