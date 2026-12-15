/**
 * Share images (Open Graph / Twitter cards), rendered at build time:
 * satori lays the card out as SVG (text turned into paths), sharp converts it to PNG.
 * Served at /og/<lang>.png (site card) and /og/<lang>/<slug>.png (one per project).
 */
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ImageMetadata } from 'astro';
import satori from 'satori';
import sharp from 'sharp';
import { profile } from '../data/profile';
import { useTranslations, type Lang } from '../i18n/ui';
import type { Project } from './content';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Light theme tokens from styles/global.css.
const c = {
  bg: '#fff8f0',
  surface: '#ffffff',
  ink: '#221338',
  muted: '#64537a',
  accent: '#c2187a',
  accent2: '#6d3be0',
  pink: '#f9c6e0',
  lilac: '#d9ccff',
  peach: '#ffe0cc',
  butter: '#ffe08a',
};
const tones = { web: c.pink, application: c.pink, game: c.lilac, vr: c.peach, tool: c.butter };

// satori reads woff/ttf, not woff2: these come from the static @fontsource packages.
const fontFile = (pkg: string, file: string) =>
  readFile(join(process.cwd(), 'node_modules/@fontsource', pkg, 'files', file));
let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all([
    fontFile('bricolage-grotesque', 'bricolage-grotesque-latin-800-normal.woff'),
    fontFile('figtree', 'figtree-latin-400-normal.woff'),
    fontFile('figtree', 'figtree-latin-600-normal.woff'),
  ]).then(([display, body, bodyBold]) => [
    { name: 'Display', data: display, weight: 800 as const, style: 'normal' as const },
    { name: 'Body', data: body, weight: 400 as const, style: 'normal' as const },
    { name: 'Body', data: bodyBold, weight: 600 as const, style: 'normal' as const },
  ]));

/** Tiny hyperscript for satori's element tree (no JSX in .ts files). */
type Node = { type: string; props: Record<string, unknown> };
const h = (
  type: string,
  style: Record<string, unknown>,
  ...children: (Node | string | false | undefined)[]
): Node => ({
  type,
  props: {
    style: { display: 'flex', ...style },
    children: children.filter((x) => x !== false && x !== undefined),
  },
});

const chip = (text: string, bg: string) =>
  h(
    'div',
    {
      padding: '6px 16px',
      border: `3px solid ${c.ink}`,
      borderRadius: 999,
      background: bg,
      fontSize: 24,
      fontWeight: 600,
    },
    text,
  );

const clamp = (s: string, max: number) =>
  s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;

/** The cover as a PNG data URI, cropped for the card. */
async function coverData(slug: string, cover: ImageMetadata | undefined) {
  // Astro exposes the source path of content images as a non-enumerable `fsPath`.
  let path = (cover as (ImageMetadata & { fsPath?: string }) | undefined)?.fsPath;
  if (!path || !existsSync(path)) {
    const dir = join(process.cwd(), 'src/content/projects', slug);
    const file = existsSync(dir)
      ? readdirSync(dir).find((f) => /^cover\.(png|jpe?g|webp|avif)$/.test(f))
      : undefined;
    path = file && join(dir, file);
  }
  if (!path) return undefined;
  const png = await sharp(path).resize(720, 860, { fit: 'cover' }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

function frame(lang: Lang, body: Node, side: Node) {
  return h(
    'div',
    // satori sizes are content-box: width/height exclude padding and borders.
    {
      width: OG_WIDTH - 80,
      height: OG_HEIGHT - 80,
      padding: 40,
      background: c.bg,
      fontFamily: 'Body',
      color: c.ink,
    },
    h(
      'div',
      {
        // Leaves room for the hard shadow (12), the border (2 × 5) and the padding (2 × 44).
        width: OG_WIDTH - 80 - 12 - 10 - 88,
        height: OG_HEIGHT - 80 - 12 - 10 - 88,
        border: `5px solid ${c.ink}`,
        borderRadius: 28,
        background: c.surface,
        boxShadow: `12px 12px 0 ${c.ink}`,
        padding: 44,
        gap: 40,
      },
      h(
        'div',
        { flex: 1, flexDirection: 'column', justifyContent: 'space-between' },
        body,
        h(
          'div',
          { alignItems: 'center', gap: 14, fontSize: 26, color: c.muted, fontWeight: 600 },
          h('div', { width: 18, height: 18, borderRadius: 999, background: c.accent }),
          `${profile.name} · david-bezin.fr${lang === 'en' ? '/en' : ''}`,
        ),
      ),
      side,
    ),
  );
}

async function render(tree: Node) {
  const svg = await satori(tree as never, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: await loadFonts(),
  });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function projectCard(project: Project) {
  const { data, lang, slug } = project;
  const t = useTranslations(lang);
  const cover = await coverData(slug, data.cover);
  const tone = tones[data.category[0]!];

  const body = h(
    'div',
    { flexDirection: 'column', gap: 22 },
    h(
      'div',
      { gap: 10, flexWrap: 'wrap' },
      ...data.category.map((cat) => chip(t(`cat.${cat}`), tones[cat])),
      chip(t(`role.${data.role}`), c.surface),
    ),
    h(
      'div',
      {
        fontFamily: 'Display',
        fontSize: data.title.length > 24 ? 64 : 84,
        lineHeight: 1.02,
        letterSpacing: -1,
      },
      clamp(data.title, 48),
    ),
    h('div', { fontSize: 28, lineHeight: 1.3, color: c.muted }, clamp(data.summary, 120)),
    h(
      'div',
      { gap: 10, flexWrap: 'wrap', fontSize: 22, fontWeight: 600, color: c.accent2 },
      ...data.stack.slice(0, 5).map((s) => h('div', {}, `#${s.replace(/\s+/g, '')}`)),
    ),
  );
  const side: Node = cover
    ? {
        type: 'img',
        props: {
          src: cover,
          width: 360,
          height: 432,
          style: { objectFit: 'cover', border: `4px solid ${c.ink}`, borderRadius: 20 },
        },
      }
    : h(
        'div',
        {
          width: 300,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 20,
          border: `4px solid ${c.ink}`,
          background: tone,
          fontFamily: 'Display',
          fontSize: 140,
        },
        data.title.slice(0, 2),
      );
  return render(frame(lang, body, side));
}

export async function siteCard(lang: Lang) {
  const body = h(
    'div',
    { flexDirection: 'column', gap: 20 },
    h('div', { gap: 10 }, chip(profile.hud[lang], c.butter)),
    h(
      'div',
      { fontFamily: 'Display', fontSize: 84, lineHeight: 1, letterSpacing: -1 },
      profile.name,
    ),
    h('div', { fontSize: 30, fontWeight: 600, color: c.accent }, profile.role[lang]),
    h('div', { fontSize: 26, lineHeight: 1.35, color: c.muted }, clamp(profile.tagline[lang], 170)),
  );
  const side = h(
    'div',
    {
      width: 280,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 20,
      border: `4px solid ${c.ink}`,
      background: c.lilac,
      fontFamily: 'Display',
      fontSize: 130,
    },
    profile.initials,
  );
  return render(frame(lang, body, side));
}
