import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import PostTableOfContents from '@/components/PostTableOfContents';
import { installMatchMediaMock } from '@/test-utils/mockMatchMedia';
import type { PostHeading } from '@/utils/post-taxonomy';

const headings: PostHeading[] = [
  { id: 'one', text: 'One', level: 2 },
  { id: 'two', text: 'Two', level: 3 },
];

describe('PostTableOfContents', () => {
  it('marks only the active heading as the current location', () => {
    render(<PostTableOfContents headings={headings} />);

    expect(screen.getByRole('link', { name: 'One' })).toHaveAttribute('aria-current', 'location');
    expect(screen.getByRole('link', { name: 'Two' })).not.toHaveAttribute('aria-current');
  });

  it.each([
    [true, 'auto'],
    [false, 'smooth'],
  ])('when reduced motion is %s, scrolls to top with behavior %s', (reduced, behavior) => {
    installMatchMediaMock(reduced);
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(<PostTableOfContents headings={headings} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
    scrollTo.mockRestore();
  });
});
