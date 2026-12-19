import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Page } from '@playwright/test';
import type { StatusReport } from '../src/lib/status-client';

const dist = new URL('../dist/', import.meta.url).pathname;

/** Every page of the built site: `/`, `/projets/dcv/`, `/404.html`… (the CV redirects and the
 *  third-party game build are not ours to lay out). */
export function sitePages(): string[] {
  if (!existsSync(dist)) throw new Error('No dist/ to test: run `pnpm build` first.');
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith('.html')) {
        const rel = '/' + relative(dist, path).split(sep).join('/');
        out.push(rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel);
      }
    }
  };
  walk(dist);
  return out.filter((p) => !/^\/(en\/)?cv\/|^\/games\//.test(p)).sort();
}

export const isStatusPage = (path: string) => /^\/(statut|en\/status)\/$/.test(path);

/** Serve a fixture (or an error status) for /api/status. */
export async function mockStatus(page: Page, body: StatusReport | number) {
  await page.route('**/api/status', (route) =>
    typeof body === 'number' ? route.fulfill({ status: body }) : route.fulfill({ json: body }),
  );
}

/** Open a page and let it settle: fonts loaded and, on the status page, the cards rendered. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  if (isStatusPage(path)) await page.locator('[data-services] > li').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Scale the text like Android's font size setting does (the site sizes everything in rem). */
export async function scaleText(page: Page, factor: number) {
  await page.addStyleTag({ content: `html { font-size: ${factor * 100}% !important; }` });
  await page.evaluate(() => document.fonts.ready);
}

export interface OverflowReport {
  innerWidth: number;
  scrollWidth: number;
  /** Elements that stick out of the viewport or out of a box that clips them. */
  escapes: string[];
  /** Text wider than its own box (it spills over its neighbours). */
  spills: string[];
}

/**
 * Measure horizontal overflow. Decorative layers (`aria-hidden`), hidden elements and anything
 * inside a horizontal scroller (`overflow-x: auto | scroll`, e.g. <pre>) are left out on purpose.
 * Edges are checked against the device width, not the current viewport: once a page is too wide
 * the phone's viewport grows to match, and the culprit would no longer look out of bounds.
 */
export function measureOverflow(page: Page): Promise<OverflowReport> {
  const deviceWidth = page.viewportSize()!.width;
  return page.evaluate((vw) => {
    const label = (el: Element) => {
      const cls =
        typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 4) : [];
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
      return `<${el.tagName.toLowerCase()}${cls.length ? '.' + cls.join('.') : ''}> "${text}"`;
    };
    const shown = (el: Element) =>
      !el.closest(
        '[aria-hidden="true"], [hidden], .sr-only, template, dialog:not([open]), details:not([open]) > :not(summary)',
      ) && getComputedStyle(el).visibility !== 'hidden';

    const escapes: string[] = [];
    const spills: string[] = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!shown(el)) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;

      // Nearest ancestor that clips or scrolls horizontally.
      let clip: Element | null = null;
      let scrolls = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if (o === 'auto' || o === 'scroll') {
          scrolls = true;
          break;
        }
        if (o === 'hidden' || o === 'clip') {
          clip = clip ?? p;
        }
      }
      if (scrolls) continue;

      if (box.right > vw + 1 || box.left < -1) {
        escapes.push(`${label(el)} spans ${Math.round(box.left)}→${Math.round(box.right)}px`);
      } else if (clip && el.children.length === 0) {
        const c = clip.getBoundingClientRect();
        if (box.right > c.right + 1 || box.left < c.left - 1)
          escapes.push(`${label(el)} is clipped by ${label(clip)}`);
      }

      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      if (
        hasText &&
        el.clientWidth &&
        el.scrollWidth > el.clientWidth + 2 &&
        getComputedStyle(el).overflowX === 'visible' &&
        !el.closest('pre')
      ) {
        spills.push(`${label(el)} text is ${el.scrollWidth}px in a ${el.clientWidth}px box`);
      }
    }
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      escapes,
      spills,
    };
  }, deviceWidth);
}
