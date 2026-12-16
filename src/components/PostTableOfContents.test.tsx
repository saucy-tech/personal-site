import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import PostTableOfContents from '@/components/PostTableOfContents';
import type { PostHeading } from '@/utils/post-taxonomy';

const headings: PostHeading[] = [
  { id: 'one', text: 'One', level: 2 },
  { id: 'two', text: 'Two', level: 3 },
];

// jsdom has no matchMedia; answer only the reduced-motion query the component asks.
function stubReducedMotion(reduce: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: reduce && query === '(prefers-reduced-motion: reduce)',
      media: query,
    }) as MediaQueryList;
}

describe('PostTableOfContents', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('marks only the active heading as the current location', () => {
    render(<PostTableOfContents headings={headings} />);

    expect(screen.getByRole('link', { name: 'One' })).toHaveAttribute('aria-current', 'location');
    expect(screen.getByRole('link', { name: 'Two' })).not.toHaveAttribute('aria-current');
  });

  it.each([
    [true, 'auto'],
    [false, 'smooth'],
  ])('when reduced motion is %s, scrolls to top with behavior %s', (reduced, behavior) => {
    stubReducedMotion(reduced);
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(<PostTableOfContents headings={headings} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
    scrollTo.mockRestore();
  });
});
