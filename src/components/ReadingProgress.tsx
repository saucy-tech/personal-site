'use client';

import { useEffect, useRef } from 'react';

interface ReadingProgressProps {
  /** id of the element being read. The bar fills from its top reaching the viewport top to its end showing. */
  targetId: string;
}

/** Thin top progress bar for one article (complements the TOC on mobile). */
export default function ReadingProgress({ targetId }: ReadingProgressProps) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const bar = barRef.current;
      const target = document.getElementById(targetId);
      if (!bar || !target) return;

      const { top, bottom, height } = target.getBoundingClientRect();
      const distance = height - window.innerHeight;
      // An article shorter than the viewport has nothing to scroll: it is read once its end shows.
      const progress =
        distance > 0
          ? Math.min(1, Math.max(0, -top / distance))
          : Number(bottom <= window.innerHeight);
      bar.style.transform = `scaleX(${progress})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [targetId]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 print:hidden"
      aria-hidden="true"
    >
      <div
        ref={barRef}
        className="h-full origin-left bg-(--accent) transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
