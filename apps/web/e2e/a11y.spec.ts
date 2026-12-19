import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { stress } from './fixtures/status';
import { mockStatus, open, sitePages } from './helpers';

/**
 * The dark theme only changes colours, which come from the templates, not the content:
 * one page per template is enough there. Light runs on every page (content can add issues,
 * e.g. an image without alt text in a project write-up).
 */
const darkSample = [
  '/',
  '/projets/',
  '/projets/harmonie-wfc/', // WFC Lab
  '/projets/2d-to-3d/', // gallery
  '/projets/multivers/', // trailer
  '/statut/',
  '/a-propos/',
  '/contact/',
  '/mentions-legales/',
  '/404.html',
];

/** axe-core against WCAG 2.2 AA (only the phone-320 project runs it). */
test.describe('accessibility', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const path of theme === 'light' ? sitePages() : darkSample) {
      test(`axe (${theme}): ${path}`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
        await mockStatus(page, stress);
        await open(page, path);

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const summary = violations.map(
          (v) =>
            `${v.impact} ${v.id}: ${v.help}\n    ${v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join('\n    ')}`,
        );
        expect(summary, `axe found problems on ${path} (${theme})`).toEqual([]);
      });
    }
  }
});
