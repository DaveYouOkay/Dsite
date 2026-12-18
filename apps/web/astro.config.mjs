// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import http from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';

/**
 * Whether a language has a published blog post (no `draft: true`). The blog index is noindex
 * while empty (see BlogIndex.astro), so it must stay out of the sitemap until then.
 * @param {string} lang
 */
const hasPublishedPost = (lang) => {
  const dir = new URL(`./src/content/blog/${lang}/`, import.meta.url);
  try {
    return readdirSync(dir)
      .filter((f) => /\.mdx?$/.test(f))
      .some((f) => !/^draft:\s*true\s*$/m.test(readFileSync(new URL(f, dir), 'utf8')));
  } catch {
    return false;
  }
};
const emptyBlogs = [
  ...(hasPublishedPost('fr') ? [] : ['/blog/']),
  ...(hasPublishedPost('en') ? [] : ['/en/blog/']),
];

/**
 * Dev only: forward `/api/*` to the local Hono server (pnpm dev runs both).
 * Vite's own `server.proxy` never sees these requests: Astro's dev server unshifts its own
 * middlewares (trailingSlash 404) to the front of the stack in a post hook, so this one is
 * unshifted after it, in a later post hook.
 */
const apiDevProxy = {
  name: 'dsite-api-dev-proxy',
  apply: /** @type {const} */ ('serve'),
  /** @param {any} server Vite dev server (vite isn't a direct dependency, so no types here) */
  configureServer(server) {
    /**
     * @param {import('node:http').IncomingMessage} req
     * @param {import('node:http').ServerResponse} res
     */
    const forward = (req, res) => {
      const upstream = http.request(
        {
          host: 'localhost',
          port: 8787,
          path: '/api' + req.url,
          method: req.method,
          headers: req.headers,
        },
        (up) => {
          res.writeHead(up.statusCode ?? 502, up.headers);
          up.pipe(res);
        },
      );
      upstream.on('error', () => {
        res.statusCode = 502;
        res.end('API not running on :8787');
      });
      req.pipe(upstream);
    };
    return () => server.middlewares.stack.unshift({ route: '/api', handle: forward });
  },
};

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://david-bezin.fr',
  trailingSlash: 'always',
  integrations: [
    mdx(),
    // Noindex pages stay out of the sitemap: the status page (live data) and an empty blog.
    sitemap({
      filter: (page) =>
        !/\/(statut|en\/status)\/$/.test(page) && !emptyBlogs.includes(new URL(page).pathname),
    }),
  ],
  // Short, shareable CV links (put these on LinkedIn / emails).
  redirects: {
    '/cv': '/cv/david-bezin-cv-fr.pdf',
    '/en/cv': '/cv/david-bezin-cv-en.pdf',
  },
  vite: {
    plugins: [tailwindcss(), apiDevProxy],
  },
});
