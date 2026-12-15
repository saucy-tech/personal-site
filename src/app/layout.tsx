import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getFooterNavItems, getSiteNavItems } from '@/config/site-nav';
import {
  AUTHOR_NAME,
  SITE_DESCRIPTION_HIRING,
  SITE_NAME,
  SITE_URL,
  SOCIAL_PROFILES,
} from '@/utils/constants';
import { DEFAULT_OG_IMAGE_PATH, siteOpenGraph } from '@/utils/open-graph';
import { getSiteJsonLd } from '@/utils/structured-data';
import { APPEARANCE_STORAGE_KEY, THEME_STORAGE_KEY } from '@/utils/theme';

const ibmSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0a0e0c',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  title: {
    default: `${AUTHOR_NAME}, Software Engineer | ${SITE_NAME}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION_HIRING,
  keywords: [
    'software engineer',
    'independent developer',
    'Saucy Tech',
    'The Morning Portion',
    'Train Every Day',
    'The Home Hive',
    'Health Dashboard',
    'full-stack developer',
    'Next.js',
    'Cloudflare Workers',
    'Brandon Sauceda',
  ],
  authors: [{ name: AUTHOR_NAME }],
  creator: AUTHOR_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: siteOpenGraph({
    url: '/',
    title: SITE_NAME,
    description: SITE_DESCRIPTION_HIRING,
  }),
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION_HIRING,
    images: [DEFAULT_OG_IMAGE_PATH],
    creator: '@Saucy_Tech',
  },
  icons: {
    icon: [{ url: '/favicon.ico' }],
    shortcut: [{ url: '/favicon.ico' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.json',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers() opts every page into per-request rendering, on purpose: a
  // nonce in script-src makes browsers ignore 'unsafe-inline', so the scripts below
  // and Next's own inline hydration scripts all need this request's nonce.
  // Prerendered HTML has none, and the CSP would block them. not-found.tsx reads
  // headers() too, which is enough on its own to keep every page dynamic.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const navItems = getSiteNavItems();
  const footerNavItems = getFooterNavItems();
  // Site-level structured data (Person + WebSite), shared by every page.
  const siteJsonLd = getSiteJsonLd({
    authorName: AUTHOR_NAME,
    authorImagePath: '/headshot.jpeg',
    sameAs: Object.values(SOCIAL_PROFILES),
  });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Boot script: applies the stored color mode / appearance before first paint,
            then adds the theme-color meta that `syncThemeColor` (utils/theme) keeps current.
            The stylesheet precedes this script, so `--background` normally resolves right
            here; DOMContentLoaded is only the fallback if it has not loaded yet. */}
        <script
          suppressHydrationWarning
          {...(nonce ? { nonce } : {})}
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=${JSON.stringify(THEME_STORAGE_KEY)};var a=${JSON.stringify(APPEARANCE_STORAGE_KEY)};if(localStorage.getItem(t)==='green')document.documentElement.setAttribute('data-theme','green');if(localStorage.getItem(a)==='light')document.documentElement.setAttribute('data-appearance','light');}catch(e){}var s=function(){var c=getComputedStyle(document.documentElement).getPropertyValue('--background').trim();if(!c)return false;var m=document.createElement('meta');m.name='theme-color';m.content=c;m.setAttribute('data-active-theme-color','');document.head.prepend(m);return true;};if(!s())addEventListener('DOMContentLoaded',s);})();`,
          }}
        />
        <script
          suppressHydrationWarning
          type="application/ld+json"
          {...(nonce ? { nonce } : {})}
          // Escape `<` so no value can close the script element early.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body className={`${ibmSans.variable} ${ibmMono.variable} font-sans antialiased`}>
        <div className="relative min-h-screen bg-(--background)">
          <div className="relative z-10 flex flex-col min-h-screen">
            <Header navItems={navItems} />
            <main id="main-content" tabIndex={-1} className="grow">
              <div className="mx-auto w-full max-w-[min(100%,80rem)] px-4 sm:px-6">{children}</div>
            </main>
            <Footer navItems={footerNavItems} />
          </div>
        </div>
      </body>
    </html>
  );
}
