'use client';

import { useAppearance } from '@/hooks/useAppearance';
import { applyAppearance } from '@/utils/theme';
import { cn } from '@/utils/helpers';

export default function AppearanceToggle({ className }: { className?: string }) {
  const mode = useAppearance();

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border border-(--accent-border) bg-(--accent-transparent) p-0.5 font-mono uppercase tracking-wider',
        className
      )}
      role="group"
      aria-label="Light or dark mode"
      suppressHydrationWarning
    >
      <button
        type="button"
        onClick={() => applyAppearance('light')}
        aria-pressed={mode === 'light'}
        className={cn(
          'a11y-focus-ring rounded-full px-3 py-1.5 text-xs transition',
          mode === 'light'
            ? 'bg-(--accent) text-(--on-accent) shadow-xs'
            : 'text-(--text-secondary) hover:text-(--text-primary)'
        )}
      >
        Light
      </button>
      <button
        type="button"
        onClick={() => applyAppearance('dark')}
        aria-pressed={mode === 'dark'}
        className={cn(
          'a11y-focus-ring rounded-full px-3 py-1.5 text-xs transition',
          mode === 'dark'
            ? 'bg-(--accent) text-(--on-accent) shadow-xs'
            : 'text-(--text-secondary) hover:text-(--text-primary)'
        )}
      >
        Dark
      </button>
    </div>
  );
}
