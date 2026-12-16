import { expect, test, type Page } from '@playwright/test';

import { ROUTES, openRoute } from './site';

type Stop = {
  name: string;
  landmark: string | undefined;
  visible: boolean;
  hasIndicator: boolean;
  /** False when focus moved backwards in the document. */
  inOrder: boolean;
};

/** Describes the focused element, or returns null once focus has left the page. */
function readStop(page: Page): Promise<Stop | null> {
  return page.evaluate(() => {
    const state = window as typeof window & { previousStop?: Element };
    const element = document.activeElement;
    if (!element || element === document.body) return null;
    const previous = state.previousStop;
    state.previousStop = element;
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      name:
        element.getAttribute('aria-label') ||
        element.textContent?.trim().slice(0, 60) ||
        element.tagName,
      landmark: element.closest('header, main, footer')?.tagName.toLowerCase(),
      visible: box.width > 1 && box.height > 1,
      hasIndicator: style.outlineStyle !== 'none' || style.boxShadow !== 'none',
      inOrder:
        !previous ||
        Boolean(previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
}

test('the skip link is the first stop and moves focus to the main content', async ({ page }) => {
  await openRoute(page, '/');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();

  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

for (const route of ROUTES) {
  test(`tab order: ${route}`, async ({ page }) => {
    await openRoute(page, route);

    const stops: Stop[] = [];
    // The limit turns a focus trap into a failure instead of a hang.
    for (let presses = 0; presses < 400; presses++) {
      await page.keyboard.press('Tab');
      const stop = await readStop(page);
      // Focus either leaves the page or wraps round to the skip link.
      if (!stop || (stops.length > 0 && stop.name === stops[0]?.name)) break;
      stops.push(stop);
    }

    expect(stops[0]?.name).toBe('Skip to content');
    expect(stops.filter((stop) => !stop.inOrder)).toEqual([]);
    expect(stops.filter((stop) => !stop.visible)).toEqual([]);
    expect(stops.filter((stop) => !stop.hasIndicator)).toEqual([]);
    // Reaching the footer last also proves nothing trapped focus on the way.
    expect([...new Set(stops.map((stop) => stop.landmark))]).toEqual(['header', 'main', 'footer']);
  });
}
