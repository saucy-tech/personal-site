'use client';

import { ArrowRightIcon, EnvelopeIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/utils/helpers';

import SubscribeForm from './SubscribeForm';

interface SubscribeCardProps {
  className?: string;
  eyebrow?: string;
  title?: string;
  meta?: string;
  description?: string;
  align?: 'center' | 'left';
  context?: 'default' | 'post';
}

export default function SubscribeCard({
  className,
  eyebrow,
  title,
  meta,
  description,
  align = 'left',
  context = 'default',
}: SubscribeCardProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();

  useEffect(() => {
    if (open) {
      dialogRef.current?.showModal();
      dialogRef.current?.querySelector<HTMLInputElement>('input[type="email"]')?.focus();
    }
  }, [open]);

  function closeDialog() {
    dialogRef.current?.close();
    setOpen(false);
  }

  const defaultsByContext = {
    default: {
      eyebrow: 'Newsletter',
      title: 'Saucy.tech Updates',
      modalTitle: 'Saucy.tech Updates',
      meta: undefined,
      description: 'New essays, field notes, and writing — straight to your inbox.',
    },
    post: {
      eyebrow: 'Keep Reading',
      title: 'Enjoyed this post?',
      modalTitle: 'Subscribe — Saucy.tech Updates',
      meta: 'Get new posts in your inbox.',
      description: 'New essays, field notes, and writing — straight to your inbox.',
    },
  } as const;

  const contextDefaults = defaultsByContext[context];
  const resolvedEyebrow = eyebrow ?? contextDefaults.eyebrow;
  const resolvedTitle = title ?? contextDefaults.title;
  const resolvedModalTitle = contextDefaults.modalTitle;
  const resolvedMeta = meta ?? contextDefaults.meta;
  const resolvedDescription = description ?? contextDefaults.description;

  return (
    <>
      {/* Phrasing content only: a button can't contain headings, paragraphs, or divs. */}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          'a11y-focus-ring group flex w-full gap-4 rounded-md border border-(--surface-border) bg-(--surface) p-5 transition-colors hover:border-(--accent-border) hover:bg-(--surface-hover)',
          align === 'left' ? 'items-start text-left' : 'items-center text-center',
          className
        )}
      >
        <EnvelopeIcon aria-hidden="true" className="size-6 shrink-0 text-(--accent)" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs uppercase tracking-widest text-(--text-secondary)">
            {resolvedEyebrow}
          </span>
          <span className="mt-2 block wrap-break-word text-base font-semibold leading-snug text-(--text-primary)">
            {resolvedTitle}
          </span>
          {resolvedMeta ? (
            <span className="mt-2 block text-xs text-(--text-secondary)">{resolvedMeta}</span>
          ) : null}
          {resolvedDescription ? (
            <span className="mt-2 block text-sm leading-relaxed text-(--text-secondary)">
              {resolvedDescription}
            </span>
          ) : null}
        </span>
        <ArrowRightIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-(--accent) transition-transform motion-safe:group-hover:translate-x-0.5"
        />
      </button>

      {open && (
        <dialog
          ref={dialogRef}
          aria-labelledby={dialogTitleId}
          aria-describedby={dialogDescriptionId}
          className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-4 text-(--text-primary) open:flex backdrop:bg-black/70"
          onClose={() => setOpen(false)}
          onCancel={(event) => {
            event.preventDefault();
            closeDialog();
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return;
            const controls = event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), a[href], input:not([tabindex="-1"]):not(:disabled)'
            );
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first?.focus();
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            className="relative w-full max-w-md rounded-md border border-(--surface-border) bg-(--background) p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              onClick={closeDialog}
              className="a11y-focus-ring absolute top-2 right-2 inline-flex size-10 items-center justify-center rounded-sm text-(--text-secondary) hover:text-(--text-primary)"
            >
              <XMarkIcon aria-hidden="true" className="size-5" />
            </button>
            <h2 id={dialogTitleId} className="mb-2 px-8 text-center text-xl font-semibold">
              {resolvedModalTitle}
            </h2>
            {resolvedMeta ? (
              <p className="text-sm text-(--text-secondary) text-center">{resolvedMeta}</p>
            ) : null}
            <p
              id={dialogDescriptionId}
              className="text-sm text-(--text-secondary) text-center mb-4"
            >
              {resolvedDescription}
            </p>
            <SubscribeForm />
          </div>
        </dialog>
      )}
    </>
  );
}
