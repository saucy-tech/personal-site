import { render, screen, within } from '@testing-library/react';
import { usePathname } from 'next/navigation';

import SiteNav from '@/components/layout/SiteNav';
import type { SiteNavItem } from '@/config/site-nav';

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }));

const items: SiteNavItem[] = [
  { href: '/portfolio', label: 'Portfolio', match: 'exact' },
  { href: '/blog', label: 'Blog', match: 'prefix' },
  { href: '/blog/series', label: 'Series', match: 'exact' },
  { href: 'https://example.com/shop', label: 'Shop', match: 'exact' },
];

function renderAt(pathname: string | null) {
  jest.mocked(usePathname).mockReturnValue(pathname as string);
  render(<SiteNav items={items} />);
}

function currentLabels() {
  return screen
    .getAllByRole('link')
    .filter((link) => link.hasAttribute('aria-current'))
    .map((link) => link.textContent);
}

describe('SiteNav', () => {
  it('lists every item in order inside a labelled landmark', () => {
    renderAt('/');

    const nav = screen.getByRole('navigation', { name: 'Site sections' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual(items.map(({ label, href }) => [label, href]));
  });

  it('accepts its own landmark label so header and footer can be told apart', () => {
    jest.mocked(usePathname).mockReturnValue('/');
    render(<SiteNav items={items} ariaLabel="Footer" />);

    expect(screen.getByRole('navigation', { name: 'Footer' })).toBeInTheDocument();
  });

  it.each([
    ['/portfolio', ['Portfolio']],
    ['/portfolio/extra', []],
    ['/blog', ['Blog']],
    ['/blog/a-post', ['Blog']],
    ['/blogging', []],
    // The exact match wins, so only one link is ever current.
    ['/blog/series', ['Series']],
    ['/', []],
    [null, []],
  ])('marks the current page for %s', (pathname, expected) => {
    renderAt(pathname);

    expect(currentLabels()).toEqual(expected);
  });

  it('opens only external links in a new tab', () => {
    renderAt('/');

    const external = screen.getByRole('link', { name: 'Shop' });
    expect(external).toHaveAttribute('target', '_blank');
    expect(external).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: 'Blog' })).not.toHaveAttribute('target');
  });
});
