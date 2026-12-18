import { join } from 'node:path';
import type { APIRoute } from 'astro';
import sharp from 'sharp';

/** /me.png: the avatar as a square raster image, for the Person JSON-LD (see src/lib/schema.ts). */
export const GET: APIRoute = async () => {
  const png = await sharp(join(process.cwd(), 'public/assets/me.svg'), { density: 300 })
    .resize(1200, 1200)
    .flatten({ background: '#fff8f0' })
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
