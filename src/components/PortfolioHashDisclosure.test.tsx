import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import PortfolioHashDisclosure from '@/components/PortfolioHashDisclosure';

const scrollIntoView = jest.fn();

/** jsdom has no matchMedia; the component only asks about prefers-reduced-motion. */
function preferReducedMotion(matches: boolean) {
  window.matchMedia = ((media: string) => ({
    matches,
    media,
  })) as unknown as typeof window.matchMedia;
}

function renderCards() {
  return render(
    <>
      <PortfolioHashDisclosure />
      <section id="awards">
        <details data-testid="award-details">
          <summary>Award details</summary>
        </details>
      </section>
      {['hubble', 'warp'].map((id) => (
        <article key={id} id={id}>
          <details data-testid={id}>
            <summary>{id} build details</summary>
          </details>
        </article>
      ))}
    </>
  );
}

function goToHash(hash: string) {
  window.history.replaceState(null, '', hash);
  fireEvent(window, new HashChangeEvent('hashchange'));
}

describe('PortfolioHashDisclosure', () => {
  beforeEach(() => {
    preferReducedMotion(false);
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState(null, '', '/portfolio');
  });

  it('opens, scrolls to and focuses the hash target on load', () => {
    window.history.replaceState(null, '', '/portfolio#hubble');
    renderCards();

    expect(screen.getByTestId('hubble')).toHaveAttribute('open');
    expect(screen.getByTestId('warp')).not.toHaveAttribute('open');
    expect(screen.getByText('hubble build details')).toHaveFocus();
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('hubble'));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });
  });

  it('restores focus the browser dropped by page load, but not focus the reader moved', () => {
    window.history.replaceState(null, '', '/portfolio#hubble');
    renderCards();
    const summary = screen.getByText('hubble build details');

    summary.blur();
    fireEvent(window, new Event('load'));
    expect(summary).toHaveFocus();

    const other = screen.getByText('warp build details');
    other.tabIndex = 0;
    other.focus();
    fireEvent(window, new Event('load'));
    expect(other).toHaveFocus();
  });

  it('follows later hash changes', () => {
    renderCards();
    expect(scrollIntoView).not.toHaveBeenCalled();

    goToHash('#warp');

    expect(screen.getByTestId('warp')).toHaveAttribute('open');
    expect(screen.getByText('warp build details')).toHaveFocus();
  });

  it('centers the details when the card is taller than the viewport', () => {
    renderCards();
    const card = document.getElementById('warp')!;
    card.getBoundingClientRect = () => ({ height: window.innerHeight }) as DOMRect;

    goToHash('#warp');

    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByTestId('warp'));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
  });

  it('jumps without animation when reduced motion is preferred', () => {
    preferReducedMotion(true);
    renderCards();
    goToHash('#warp');

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
  });

  it.each(['#awards', '#missing', '#'])('ignores %s', (hash) => {
    renderCards();
    goToHash(hash);

    expect(document.querySelector('details[open]')).toBeNull();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
