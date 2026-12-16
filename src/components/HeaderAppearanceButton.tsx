'use client';

import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';

import { useAppearance } from '@/hooks/useAppearance';
import { applyAppearance } from '@/utils/theme';
import { cn } from '@/utils/helpers';

/** Compact light/dark switch for the header bar. A toggle button: pressed means dark mode. */
export default function HeaderAppearanceButton({ className }: { className?: string }) {
  const mode = useAppearance();
  const isDark = mode === 'dark';
  const Icon = isDark ? MoonIcon : SunIcon;

  return (
    <button
      type="button"
      onClick={() => applyAppearance(isDark ? 'light' : 'dark')}
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'a11y-focus-ring inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-(--accent-border) bg-(--accent-transparent) text-(--accent) transition-colors hover:bg-(--accent-hover)',
        className
      )}
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
