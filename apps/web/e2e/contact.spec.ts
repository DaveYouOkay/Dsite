import { expect, test, type Page } from '@playwright/test';
import { mockStatus } from './helpers';

/** Answer each POST /api/contact with the next status code, and record what the form sent. */
async function mockContact(page: Page, codes: number[]) {
  const sent: Record<string, string>[] = [];
  await page.route('**/api/contact', (route) => {
    sent.push(route.request().postDataJSON());
    const status = codes[sent.length - 1] ?? 500;
    return route.fulfill({ status, json: { ok: status === 200 } });
  });
  return sent;
}

test.describe('contact form', () => {
  test.beforeEach(async ({ page }) => {
    await mockStatus(page, 503);
    await page.goto('/en/contact/');
    await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace');
    await page.getByLabel('Email', { exact: true }).fill('ada@example.com');
    await page.getByLabel('Message', { exact: true }).fill('Hello, I have a job for you!');
  });

  test('sends the message, confirms and clears the form', async ({ page }) => {
    const sent = await mockContact(page, [200]);
    await page.getByRole('button', { name: 'Send' }).click();

    await expect(page.locator('[data-form-status]')).toContainText('Thanks!');
    await expect(page.getByLabel('Message', { exact: true })).toHaveValue('');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'Hello, I have a job for you!',
      lang: 'en',
      website: '',
    });
    expect(Number(sent[0]!.ts)).toBeGreaterThan(0);
  });

  test('keeps the text after a failure, and a quick retry does not look like a bot', async ({
    page,
  }) => {
    const sent = await mockContact(page, [502, 200]);
    const send = page.getByRole('button', { name: 'Send' });
    await send.click();
    await expect(page.locator('[data-form-status]')).toContainText('sending failed');
    await expect(page.getByLabel('Message', { exact: true })).toHaveValue(/a job for you/);

    await send.click();
    await expect(page.locator('[data-form-status]')).toContainText('Thanks!');
    // The API drops sends made under 3 s after `ts`: it must stay the page-load time.
    expect(sent[1]!.ts).toBe(sent[0]!.ts);
  });

  test('explains the rate limit', async ({ page }) => {
    await mockContact(page, [429]);
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('[data-form-status]')).toContainText('Too many messages');
    await expect(page.getByLabel('Message', { exact: true })).toHaveValue(/a job for you/);
  });
});
