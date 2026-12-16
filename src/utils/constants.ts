export const SITE_NAME = 'Saucy.Tech';
export const AUTHOR_NAME = 'Brandon Sauceda';
export const SOCIAL_PROFILES = {
  linkedIn: 'https://linkedin.com/in/saucytech',
  github: 'https://github.com/saucy-tech',
  x: 'https://x.com/Saucy_Tech',
} as const;
export const LEGAL_ENTITY = 'Saucy Tech LLC';
export const SITE_DESCRIPTION = 'Love Jesus, Explore Ideas, Create Things, Save in Bitcoin';
export const SITE_DESCRIPTION_HIRING =
  'Brandon Sauceda, IT Applications and GIS Manager and software engineer. He builds and runs The Morning Portion, GIS Plugins, Train Every Day, and The Home Hive, and takes on a few client projects a year.';

function normalizeSiteUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function getSiteUrl(): string {
  const configuredUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!configuredUrl) {
    return 'https://saucy.tech';
  }
  return normalizeSiteUrl(configuredUrl);
}

export const SITE_URL = getSiteUrl();

export function absoluteUrl(pathname = '/'): string {
  return new URL(pathname, `${SITE_URL}/`).toString();
}
