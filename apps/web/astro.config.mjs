// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://david-bezin.fr',
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  // Short, shareable CV links (put these on LinkedIn / emails).
  redirects: {
    '/cv': '/cv/david-bezin-cv-fr.pdf',
    '/en/cv': '/cv/david-bezin-cv-en.pdf',
  },
  vite: {
    plugins: [tailwindcss()],
    // In dev, `/api/*` goes to the local Hono server (pnpm dev runs both).
    server: { proxy: { '/api': 'http://localhost:8787' } },
  },
});
