'use client';

import { useEffect, useMemo, useState } from 'react';

import { cn } from '@/utils/helpers';
import type { PostHeading } from '@/utils/post-taxonomy';

interface PostTableOfContentsProps {
  headings: PostHeading[];
}

function scrollToTop() {
  // Take keyboard focus along, or the next Tab jumps back down to this button.
  document.getElementById('main-content')?.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

export default function PostTableOfContents({ headings }: PostTableOfContentsProps) {
  const headingIds = useMemo(() => headings.map((heading) => heading.id), [headings]);
  const [activeId, setActiveId] = useState<string | null>(headingIds[0] ?? null);

  useEffect(() => {
    if (headingIds.length === 0) {
      return;
    }

    const observedElements = headingIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (observedElements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visibleEntries.length > 0) {
          setActiveId(visibleEntries[0]!.target.id);
        }
      },
      {
        rootMargin: '-20% 0% -65% 0%',
        threshold: [0, 1],
      }
    );

    for (const element of observedElements) {
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
    };
  }, [headingIds]);

  if (headings.length === 0) {
    return null;
  }

  const resolvedActiveId = activeId ?? headingIds[0] ?? null;

  return (
    <div className="space-y-3 rounded-md border border-(--surface-border) bg-(--surface) p-5 xl:sticky xl:top-24 print:hidden">
      <p className="text-xs uppercase tracking-widest text-(--text-secondary)">On this page</p>
      <nav aria-label="Table of contents">
        <ul className="space-y-2">
          {headings.map((heading, index) => (
            <li key={`${heading.id}-${index}`}>
              <a
                href={`#${heading.id}`}
                aria-current={resolvedActiveId === heading.id ? 'location' : undefined}
                className={cn(
                  'a11y-focus-ring block rounded-sm px-2 py-1 text-sm transition',
                  heading.level === 3 && 'pl-5',
                  resolvedActiveId === heading.id
                    ? 'bg-(--accent-transparent) text-(--text-primary)'
                    : 'text-(--text-secondary) hover:text-(--text-primary)'
                )}
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={scrollToTop}
        className="a11y-focus-ring rounded-xs text-sm font-medium text-(--accent) transition hover:text-(--text-primary)"
      >
        Back to top
      </button>
    </div>
  );
}
