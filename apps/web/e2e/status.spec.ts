import { expect, test } from '@playwright/test';
import { many, stress } from './fixtures/status';
import { measureOverflow, mockStatus, open } from './helpers';

test.describe('status page', () => {
  test('shows the newest heartbeats, labelled with the count on screen', async ({
    page,
    viewport,
  }) => {
    await mockStatus(page, stress);
    await open(page, '/en/status/');

    const card = page.locator('[data-services] > li').nth(1); // the API, down on its last 5 beats
    const strip = card.locator('[data-beats]');
    const bars = strip.locator('i');
    const box = (await strip.boundingBox())!;

    // The newest beat (the outage) is on screen, inside the strip.
    const newest = (await bars.last().boundingBox())!;
    expect(newest.x + newest.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
    expect(newest.x + newest.width).toBeLessThanOrEqual(viewport!.width);

    // The kicker and the screen reader label count the bars that are actually shown.
    const visible = await bars.evaluateAll(
      (els) => els.filter((e) => e.getBoundingClientRect().width > 0).length,
    );
    expect(visible).toBe(viewport!.width < 640 ? 48 : 100);
    await expect(card.locator('[data-checks]')).toHaveText(`Last ${visible} checks`);
    await expect(strip).toHaveAttribute('role', 'img');
    await expect(strip).toHaveAttribute('aria-label', new RegExp(`/${visible} .*, 5 Down`));

    // State is also given as text, not by colour alone.
    await expect(card.locator('[data-incident]')).toContainText('Last incident:');
    await expect(card.locator('[data-incident]')).toContainText('Down');
    await expect(
      page.locator('[data-services] > li').first().locator('[data-incident]'),
    ).toHaveText('No incidents in these checks.');

    // Missing numbers show a dash, not "null" or "NaN".
    const third = page.locator('[data-services] > li').nth(2);
    await expect(third.locator('[data-u24]')).toHaveText('–');
    await expect(third.locator('[data-ping]')).toHaveText('–');
  });

  test('a dozen monitors still fit', async ({ page, viewport }) => {
    await mockStatus(page, many);
    await open(page, '/statut/');
    await expect(page.locator('[data-services] > li')).toHaveCount(12);
    const r = await measureOverflow(page);
    expect(r.innerWidth).toBe(viewport!.width);
    expect(r.escapes).toEqual([]);
  });

  test('says so when monitoring is down', async ({ page }) => {
    await mockStatus(page, 503);
    await page.goto('/en/status/');
    await expect(page.locator('[data-overall-text]')).toHaveText(
      'Monitoring data is unavailable right now.',
    );
    await expect(page.locator('[data-overall-text]')).toHaveAttribute('role', 'status');
  });
});
