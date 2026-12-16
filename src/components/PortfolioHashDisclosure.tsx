'use client';

import { useEffect } from 'react';

/** Matches the `scroll-mt-24` on project cards, which clears the sticky section bar. */
const STICKY_OFFSET_PX = 96;

/** Opens the "Build details" of the project card named in the URL hash, if there is one. */
function revealHashTarget() {
  const id = window.location.hash.slice(1);
  const card = id ? document.getElementById(id) : null;
  // Section hashes (#awards, #projects-apps) are not cards; leave them to the browser.
  if (card?.tagName !== 'ARTICLE') return;

  const details = card.querySelector('details');
  const summary = details?.querySelector('summary');
  if (!details || !summary) return;

  details.open = true;
  summary.focus({ preventScroll: true });

  // Start at the card title, unless the card is too tall to show its details from there.
  const cardFits = card.getBoundingClientRect().height + STICKY_OFFSET_PX <= window.innerHeight;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
  if (cardFits) {
    card.scrollIntoView({ block: 'start', behavior });
  } else {
    details.scrollIntoView({ block: 'center', behavior });
  }
}

/**
 * Makes `/portfolio#<project-id>` links land on open build details. Renders nothing;
 * mount it once on the portfolio page. Without JavaScript the link still jumps to the card.
 */
export default function PortfolioHashDisclosure() {
  useEffect(() => {
    // Chrome clears focus when it finishes scrolling to a fragment, just before `load`.
    // Reveal again only if that happened, so a reader who moved on is left alone.
    function restoreDroppedFocus() {
      if (document.activeElement === document.body) revealHashTarget();
    }

    revealHashTarget();
    window.addEventListener('load', restoreDroppedFocus);
    window.addEventListener('hashchange', revealHashTarget);
    return () => {
      window.removeEventListener('load', restoreDroppedFocus);
      window.removeEventListener('hashchange', revealHashTarget);
    };
  }, []);

  return null;
}
