/**
 * Raster versions of public/favicon.svg, rendered at build time so they never drift from it.
 * /favicon.ico is what search engines and older browsers ask for by default; the SVG stays the
 * icon modern browsers use (see the <link rel="icon"> tags in Base.astro).
 */
import { join } from 'node:path';
import sharp from 'sharp';

const svg = join(process.cwd(), 'public/favicon.svg');

/** The favicon as a square PNG, optionally on a solid background (iOS fills transparency black). */
export const faviconPng = (size: number, background?: string) => {
  const img = sharp(svg, { density: Math.max(72, Math.ceil((72 * size) / 68) * 2) }).resize(
    size,
    size,
  );
  return (background ? img.flatten({ background }) : img).png().toBuffer();
};

/** An .ico holding PNG images (supported by every browser since IE Vista-era and by crawlers). */
export async function faviconIco(sizes: number[]) {
  const images = await Promise.all(sizes.map((s) => faviconPng(s)));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((png, i) => {
    const entry = 6 + 16 * i;
    const size = sizes[i]!;
    header.writeUInt8(size >= 256 ? 0 : size, entry); // width (0 means 256)
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1); // height
    header.writeUInt8(0, entry + 2); // palette size
    header.writeUInt8(0, entry + 3); // reserved
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images]);
}
