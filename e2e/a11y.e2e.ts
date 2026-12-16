import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { PALETTES, ROUTES, openRoute, storePalette } from './site';

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const route of ROUTES) {
  for (const { theme, appearance } of PALETTES) {
    test(`axe: ${route} in ${theme} ${appearance}`, async ({ page }) => {
      await storePalette(page, theme, appearance);
      await openRoute(page, route);

      // Without this, a broken boot script would scan the default palette four times.
      const html = page.locator('html');
      expect(await html.getAttribute('data-theme')).toBe(theme === 'green' ? 'green' : null);
      expect(await html.getAttribute('data-appearance')).toBe(
        appearance === 'light' ? 'light' : null
      );

      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
      const found = violations.flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id}: ${node.target.join(' ')} (${node.failureSummary})`)
      );
      expect(found, found.join('\n')).toEqual([]);
    });
  }
}
