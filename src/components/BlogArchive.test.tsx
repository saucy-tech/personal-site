import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import BlogArchive from '@/components/BlogArchive';
import type { PostMeta } from '@/utils/post-taxonomy';

// Stand-in for Next's router: `useSearchParams` follows `history.replaceState`.
jest.mock('next/navigation', () => {
  const { useSyncExternalStore, useMemo } = jest.requireActual<typeof import('react')>('react');
  return {
    useSearchParams: () => {
      const search = useSyncExternalStore(
        (onChange) => {
          window.addEventListener('test:urlchange', onChange);
          return () => window.removeEventListener('test:urlchange', onChange);
        },
        () => window.location.search
      );
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

const post = (slug: string, title: string, overrides: Partial<PostMeta> = {}): PostMeta => ({
  slug,
  title,
  date: '2026-03-02',
  excerpt: '',
  category: 'biblical-reflection',
  categoryLabel: 'Biblical Reflection',
  categoryDescription: '',
  tags: [],
  readingTimeMinutes: 2,
  ...overrides,
});

const posts = [
  post('light', 'Light and Darkness', { tags: ['John'] }),
  post('wealth', 'Five Types of Wealth', {
    category: 'essays-ideas',
    categoryLabel: 'Essays & Ideas',
  }),
];

const originalReplaceState = window.history.replaceState.bind(window.history);
let replaceState: jest.SpyInstance;

function navigate(url: string) {
  act(() => {
    originalReplaceState(null, '', url);
    window.dispatchEvent(new Event('test:urlchange'));
  });
}

const titles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

beforeEach(() => {
  jest.useFakeTimers();
  originalReplaceState(null, '', '/blog');
  replaceState = jest.spyOn(window.history, 'replaceState').mockImplementation((...args) => {
    originalReplaceState(...args);
    window.dispatchEvent(new Event('test:urlchange'));
  });
});

afterEach(() => {
  replaceState.mockRestore();
  jest.useRealTimers();
});

describe('BlogArchive', () => {
  it('filters as you type but writes ?q= once, after a pause', () => {
    render(<BlogArchive posts={posts} />);
    const search = screen.getByRole('searchbox', { name: 'Search posts' });

    for (const value of ['w', 'we', 'wea']) {
      fireEvent.change(search, { target: { value } });
    }
    expect(titles()).toEqual(['Five Types of Wealth']);
    expect(replaceState).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(250));
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe('?q=wea');
    expect(search).toHaveValue('wea');
  });

  it('writes the search text on blur, so no late write interrupts a navigation', () => {
    render(<BlogArchive posts={posts} />);
    const search = screen.getByRole('searchbox');

    fireEvent.change(search, { target: { value: 'light' } });
    fireEvent.blur(search);
    expect(window.location.search).toBe('?q=light');

    act(() => jest.advanceTimersByTime(250));
    expect(replaceState).toHaveBeenCalledTimes(1);
  });

  it('reads filters from the URL and follows outside navigation', () => {
    originalReplaceState(null, '', '/blog?q=light&category=biblical-reflection');
    render(<BlogArchive posts={posts} />);

    expect(screen.getByRole('searchbox')).toHaveValue('light');
    expect(screen.getByRole('button', { name: /Biblical Reflection/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(titles()).toEqual(['Light and Darkness']);

    navigate('/blog');
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(titles()).toHaveLength(2);
  });

  it('keeps unsaved typing when a category is picked, and clears everything on request', () => {
    render(<BlogArchive posts={posts} />);
    const search = screen.getByRole('searchbox');

    fireEvent.change(search, { target: { value: 'zzz' } });
    fireEvent.click(screen.getByRole('button', { name: /Essays & Ideas/ }));
    expect(search).toHaveValue('zzz');
    act(() => jest.advanceTimersByTime(250));
    expect(window.location.search).toBe('?category=essays-ideas&q=zzz');

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    act(() => jest.advanceTimersByTime(250));
    expect(window.location.search).toBe('');
    expect(search).toHaveValue('');
  });

  it('announces the result count and links each card by its title alone', () => {
    render(<BlogArchive posts={posts} />);

    expect(screen.getByText(/Showing/)).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('link', { name: 'Light and Darkness' })).toHaveAttribute(
      'href',
      '/blog/light'
    );
  });
});
