// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import http from 'node:http';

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
    // The status page is live data with noindex: keep it out of the sitemap.
    sitemap({ filter: (page) => !/\/(statut|en\/status)\/$/.test(page) }),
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
