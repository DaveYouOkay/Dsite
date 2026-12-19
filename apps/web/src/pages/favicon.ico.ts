import type { APIRoute } from 'astro';
import { faviconIco } from '../lib/favicon';

/** /favicon.ico: 16, 32 and 48px (Google's minimum for search results is 48px). */
export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await faviconIco([16, 32, 48])), {
    headers: { 'Content-Type': 'image/x-icon' },
  });
