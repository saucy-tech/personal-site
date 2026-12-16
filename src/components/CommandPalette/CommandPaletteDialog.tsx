'use client';

import { useRouter } from 'next/navigation';
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';

import { cn } from '@/utils/helpers';

import { type Command, searchCommands } from './commands';

export type CommandPaletteDialogProps = {
  /** Called after the dialog has closed and focus is back where it was. */
  onClose: () => void;
};

/** Modal search over pages, projects, notes, posts and theme switches. Open while mounted. */
export default function CommandPaletteDialog({ onClose }: CommandPaletteDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const results = useMemo(() => searchCommands(query), [query]);
  const options = results.flatMap((group) => group.commands);

  useEffect(() => {
    // Strict Mode runs this twice, and showModal() throws on an open dialog.
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    inputRef.current?.focus();
  }, []);

  // Native close() returns focus to the opener, then fires `close`, which unmounts us.
  const close = () => dialogRef.current?.close();

  function moveTo(index: number) {
    setActiveIndex(index);
    listRef.current
      ?.querySelectorAll('[role="option"]')
      [index]?.scrollIntoView({ block: 'nearest' });
  }

  function select(command: Command) {
    close();
    if ('run' in command) {
      command.run();
      return;
    }

    const url = new URL(command.href, window.location.href);
    if (url.hash && url.pathname === window.location.pathname) {
      // The router changes same-page hashes without a `hashchange` event, which
      // PortfolioHashDisclosure needs. The browser fires one, except for the current hash.
      const isCurrentHash = url.hash === window.location.hash;
      window.location.assign(url.hash);
      if (isCurrentHash) window.dispatchEvent(new HashChangeEvent('hashchange'));
      return;
    }
    router.push(command.href);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter and arrows belong to the IME while it is composing.
    if (event.nativeEvent.isComposing || options.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveTo((activeIndex + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveTo((activeIndex - 1 + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      select(options[activeIndex]!);
    }
  }

  function onDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;

    // showModal() makes the page inert but lets Tab leave for the browser UI; wrap instead.
    const controls = event.currentTarget.querySelectorAll<HTMLElement>('input, button');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search"
      onClose={onClose}
      onKeyDown={onDialogKeyDown}
      onClick={(event) => {
        // The panel covers the dialog, so a direct hit is the backdrop.
        if (event.target === event.currentTarget) close();
      }}
      className="mx-auto mt-[10dvh] mb-auto w-[calc(100%-2rem)] max-w-xl rounded-xl border border-(--accent-border) bg-(--background) p-0 text-(--text-primary) shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex max-h-[min(70dvh,32rem)] flex-col">
        <div className="flex items-center gap-2 border-b border-(--surface-border) p-2">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search the site"
            aria-expanded={options.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={options.length > 0 ? optionId(activeIndex) : undefined}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="Pages, projects, notes, posts…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
              listRef.current?.scrollTo?.({ top: 0 });
            }}
            onKeyDown={onInputKeyDown}
            className="a11y-focus-ring min-h-10 min-w-0 flex-1 rounded-sm bg-transparent px-2 text-base placeholder:text-(--text-muted) focus-visible:ring-inset focus-visible:ring-offset-0"
          />
          <button
            type="button"
            onClick={close}
            className="a11y-focus-ring min-h-10 rounded-sm px-3 text-sm text-(--text-secondary) hover:text-(--text-primary) focus-visible:ring-inset focus-visible:ring-offset-0"
          >
            Close
          </button>
        </div>

        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Results"
          tabIndex={-1}
          className="overflow-y-auto overscroll-contain p-2 empty:hidden"
        >
          {results.map(({ group, commands }) => (
            <div key={group} role="group" aria-labelledby={`${baseId}-${group}`}>
              <div
                id={`${baseId}-${group}`}
                role="presentation"
                className="px-3 pt-3 pb-1 text-xs uppercase tracking-widest text-(--text-secondary)"
              >
                {group}
              </div>
              {commands.map((command) => {
                const index = options.indexOf(command);
                const active = index === activeIndex;
                return (
                  <div
                    key={command.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={active}
                    // Keep focus in the input so arrow keys work after a click or tap.
                    onMouseDown={(event) => event.preventDefault()}
                    onPointerMove={() => setActiveIndex(index)}
                    onClick={() => select(command)}
                    className={cn(
                      'flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-sm border-l-2 border-transparent px-3 py-2 text-sm',
                      active && 'border-(--accent) bg-(--accent-transparent)'
                    )}
                  >
                    {command.label}
                    {'isCurrent' in command && command.isCurrent() && (
                      <span className="text-xs text-(--text-secondary)">Current</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <p
          role="status"
          className={cn(
            'px-5 py-6 text-sm text-(--text-secondary)',
            options.length > 0 && 'sr-only'
          )}
        >
          {options.length > 0
            ? `${options.length} ${options.length === 1 ? 'result' : 'results'}`
            : `No matches for “${query.trim()}”`}
        </p>
      </div>
    </dialog>
  );
}
