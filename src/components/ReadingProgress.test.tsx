import React from 'react';
import { fireEvent, render } from '@testing-library/react';

import ReadingProgress from '@/components/ReadingProgress';

function renderWithArticle(rect: { top: number; height: number }) {
  const { container } = render(
    <>
      <ReadingProgress targetId="post-body" />
      <article id="post-body" />
    </>
  );
  const article = container.querySelector('article')!;
  const scrollTo = (top: number) => {
    article.getBoundingClientRect = () =>
      ({ top, height: rect.height, bottom: top + rect.height }) as DOMRect;
    fireEvent.scroll(window);
  };
  scrollTo(rect.top);
  return { bar: container.querySelector<HTMLElement>('[aria-hidden="true"] > div')!, scrollTo };
}

describe('ReadingProgress', () => {
  beforeEach(() => {
    window.innerHeight = 500;
  });

  it('tracks the article, not the page, with a transform', () => {
    const { bar, scrollTo } = renderWithArticle({ top: 300, height: 1500 });
    expect(bar.style.transform).toBe('scaleX(0)');

    scrollTo(-500);
    expect(bar.style.transform).toBe('scaleX(0.5)');

    // Article end reached; anything below it (share, related posts) adds nothing.
    scrollTo(-1000);
    expect(bar.style.transform).toBe('scaleX(1)');
    scrollTo(-1400);
    expect(bar.style.transform).toBe('scaleX(1)');
    expect(bar.style.width).toBe('');
  });

  it('completes an article shorter than the viewport once its end shows', () => {
    const { bar, scrollTo } = renderWithArticle({ top: 400, height: 200 });
    expect(bar.style.transform).toBe('scaleX(0)');
    scrollTo(250);
    expect(bar.style.transform).toBe('scaleX(1)');
  });
});
