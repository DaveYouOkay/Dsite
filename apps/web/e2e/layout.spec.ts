import { expect, test } from '@playwright/test';
import { stress } from './fixtures/status';
import { measureOverflow, mockStatus, open, scaleText, sitePages } from './helpers';

/**
 * No page may be wider than the screen (WCAG 1.4.10 Reflow), also with text at 200% (1.4.4).
 * One load per page: measured at normal size, then again after scaling the text.
 * Landscape is checked at normal size only.
 */
for (const path of sitePages()) {
  test(`fits the screen: ${path}`, async ({ page, viewport }, testInfo) => {
    const scales = testInfo.project.name.startsWith('landscape') ? [1] : [1, 2];
    await mockStatus(page, stress);
    await open(page, path);

    for (const scale of scales) {
      await test.step(`text at ${scale * 100}%`, async () => {
        if (scale !== 1) await scaleText(page, scale);
        const r = await measureOverflow(page);
        const where = `${path} at ${viewport!.width}px, text ${scale * 100}%`;

        // Named culprits first, so a failure says which element is too wide.
        expect(r.escapes, `content cut off or off-screen on ${where}`).toEqual([]);
        expect(r.spills, `text overflows its box on ${where}`).toEqual([]);
        // A too-wide page makes a phone widen its layout viewport (the whole page zooms out),
        // even when nothing above is flagged (e.g. a rotated box).
        expect(r.innerWidth, `layout viewport widened on ${where}`).toBe(viewport!.width);
        expect(r.scrollWidth, `page scrolls sideways on ${where}`).toBeLessThanOrEqual(
          viewport!.width,
        );
      });
    }
  });
}
