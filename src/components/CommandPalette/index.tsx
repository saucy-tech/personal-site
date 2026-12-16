'use client';

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { type ComponentType, useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { cn } from '@/utils/helpers';

import type { CommandPaletteDialogProps } from './CommandPaletteDialog';

const noopSubscribe = () => () => {};

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest('input, textarea, select') !== null)
  );
}

/**
 * Header search button plus the Cmd/Ctrl+K shortcut. The dialog and its search index are a
 * separate chunk, fetched on first use.
 */
export default function CommandPalette({ className }: { className?: string }) {
  const [Dialog, setDialog] = useState<ComponentType<CommandPaletteDialogProps> | null>(null);
  const [open, setOpen] = useState(false);
  // False in the server HTML: without JavaScript the button would do nothing, so it stays
  // invisible (but keeps its space, so hydration does not shift the header).
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const openPalette = useCallback(async () => {
    try {
      const { default: LoadedDialog } = await import('./CommandPaletteDialog');
      setDialog(() => LoadedDialog);
      setOpen(true);
    } catch (error) {
      // Offline, or a stale chunk after a deploy. The site works without the palette.
      console.warn('Command palette failed to load', error);
    }
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isShortcut =
        event.key.toLowerCase() === 'k' &&
        event.metaKey !== event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey;
      if (!isShortcut || event.defaultPrevented || isEditable(event.target)) return;
      // Never stack on top of another modal.
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      void openPalette();
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openPalette]);

  return (
    <>
      <button
        type="button"
        onClick={() => void openPalette()}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        title="Search (Ctrl+K or ⌘K)"
        className={cn(
          'a11y-focus-ring inline-flex size-10 shrink-0 items-center justify-center rounded-full text-(--text-secondary) transition-colors hover:bg-(--surface-hover) hover:text-(--text-primary)',
          !hydrated && 'invisible',
          className
        )}
      >
        <MagnifyingGlassIcon aria-hidden="true" className="size-5" />
      </button>
      {open && Dialog && <Dialog onClose={() => setOpen(false)} />}
    </>
  );
}
