import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from '@/utils/og-card';

export const alt = "Support Brandon Sauceda's writing and projects";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OGImage() {
  return renderOgCard({
    label: 'Support',
    title: 'Support my work',
    subtitle: 'Writing, projects, and family savings',
    footer: 'Brandon Sauceda',
  });
}
