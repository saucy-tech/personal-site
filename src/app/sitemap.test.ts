import sitemap from '@/app/sitemap';

describe('sitemap', () => {
  it('includes individual blog post URLs', () => {
    const entries = sitemap();
    const blogEntries = entries.filter((entry) => entry.url.includes('/blog/'));

    expect(blogEntries.length).toBeGreaterThan(0);
    expect(
      blogEntries.some((entry) => entry.url.endsWith('/blog/2025-06-24-psalm-1-tale-of-two-ways'))
    ).toBe(true);
  });

  it('includes static pages and omits noindex, feed and retired blog index routes', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith('/links'))).toBe(false);
    expect(urls.some((u) => u.endsWith('/rss.xml'))).toBe(false);
    expect(urls.some((u) => u.endsWith('/about'))).toBe(true);
    expect(urls.some((u) => u.endsWith('/resume'))).toBe(true);
    expect(urls.some((u) => u.includes('/blog/tag/'))).toBe(false);
    expect(urls.some((u) => u.includes('/blog/category/'))).toBe(false);
    expect(urls.some((u) => u.includes('/blog/series'))).toBe(false);
    expect(urls.some((u) => u.includes('/blog/archive/'))).toBe(false);
  });

  it('gives every URL a real content date that does not depend on build time', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const entry of sitemap()) {
      expect(entry.lastModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(String(entry.lastModified) <= today).toBe(true);
    }
  });
});
