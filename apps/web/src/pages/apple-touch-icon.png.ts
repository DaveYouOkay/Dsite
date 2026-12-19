import type { APIRoute } from 'astro';
import { faviconPng } from '../lib/favicon';

/** /apple-touch-icon.png: home-screen icon for iOS, on the site's cream (iOS paints transparency black). */
export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await faviconPng(180, '#fff8f0')), {
    headers: { 'Content-Type': 'image/png' },
  });
