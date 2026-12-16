import EmailLink from '@/components/EmailLink';
import AppearanceToggle from '@/components/AppearanceToggle';
import ThemeToggle from '@/components/ThemeToggle';
import SiteNav from '@/components/layout/SiteNav';
import type { SiteNavItem } from '@/config/site-nav';
import { BaseProps } from '@/types';
import { LEGAL_ENTITY, SOCIAL_PROFILES } from '@/utils/constants';
import { cn } from '@/utils/helpers';

type FooterProps = BaseProps & {
  navItems: SiteNavItem[];
};

export default function Footer({ className, navItems }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={cn('border-t border-(--surface-border) py-6', className)}>
      <div className="mx-auto flex w-full max-w-[min(100%,80rem)] flex-col items-center gap-4 px-4 sm:px-6">
        <SiteNav items={navItems} ariaLabel="Footer" />
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          <EmailLink className="text-(--accent) a11y-focus-ring hover:underline underline-offset-4" />
          <a
            href={SOCIAL_PROFILES.linkedIn}
            target="_blank"
            rel="noopener noreferrer"
            className="text-(--accent) a11y-focus-ring hover:underline underline-offset-4"
          >
            LinkedIn
          </a>
        </div>
        <div
          className="flex flex-wrap justify-center items-center gap-4"
          role="group"
          aria-label="Site appearance"
        >
          <ThemeToggle />
          <AppearanceToggle />
        </div>
        <p className="text-(--text-secondary) text-sm">
          &copy; {currentYear} {LEGAL_ENTITY}
        </p>
      </div>
    </footer>
  );
}
