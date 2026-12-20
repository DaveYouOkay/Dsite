/**
 * Share images (Open Graph / Twitter cards), rendered at build time:
 * satori lays the card out as SVG (text turned into paths), sharp converts it to PNG.
 * Served at /og/<lang>.png (site card), /og/<lang>-dark.png (its dark alternative)
 * and /og/<lang>/<slug>.png (one per project).
 * Also the GitHub profile banner, /github/banner.svg and /github/banner-dark.svg.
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

export type OgTheme = 'light' | 'dark';

// Theme tokens from styles/global.css.
const palettes = {
  light: {
    bg: '#fff8f0',
    surface: '#ffffff',
    ink: '#221338',
    muted: '#64537a',
    accent: '#c2187a',
    accent2: '#6d3be0',
    shadow: '#221338',
    onPastel: '#221338',
    pink: '#f9c6e0',
    lilac: '#d9ccff',
    peach: '#ffe0cc',
    butter: '#ffe08a',
    poppy: '#c8272f',
    onPoppy: '#fff8f0',
  },
  dark: {
    bg: '#120c24',
    surface: '#1d1536',
    ink: '#f7eeff',
    muted: '#bdb0d4',
    accent: '#ff8fcb',
    accent2: '#a98bff',
    shadow: '#b9a4ff',
    onPastel: '#1d0b2e',
    pink: '#f5a3cf',
    lilac: '#b9a4ff',
    peach: '#ffc9a8',
    butter: '#ffd765',
    poppy: '#ff6259',
    onPoppy: '#1b0a12',
  },
};
type Palette = (typeof palettes)[OgTheme];
const tonesOf = (c: Palette) => ({
  web: c.pink,
  application: c.pink,
  game: c.lilac,
  vr: c.peach,
  tool: c.butter,
  other: c.butter,
});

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

/** A pill; on a pastel background the text stays dark in both themes. */
const chip = (c: Palette, text: string, bg: string) =>
  h(
    'div',
    {
      padding: '6px 16px',
      border: `3px solid ${c.ink}`,
      borderRadius: 999,
      background: bg,
      color: bg === c.surface ? c.ink : c.onPastel,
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

/** The avatar (public/assets/me.svg) as a PNG data URI. */
let avatar: Promise<string> | undefined;
const avatarData = () =>
  (avatar ??= sharp(join(process.cwd(), 'public/assets/me.svg'), { density: 300 })
    .resize(640, 640)
    .png()
    .toBuffer()
    .then((png) => `data:image/png;base64,${png.toString('base64')}`));

function frame(c: Palette, lang: Lang, body: Node, side: Node) {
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
        boxShadow: `12px 12px 0 ${c.shadow}`,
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

export async function projectCard(project: Project, theme: OgTheme = 'light') {
  const c = palettes[theme];
  const tones = tonesOf(c);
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
      ...data.category.map((cat) => chip(c, t(`cat.${cat}`), tones[cat])),
      chip(c, t(`role.${data.role}`), c.surface),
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
          color: c.onPastel,
          fontFamily: 'Display',
          fontSize: 140,
        },
        data.title.slice(0, 2),
      );
  return render(frame(c, lang, body, side));
}

export async function siteCard(lang: Lang, theme: OgTheme = 'light') {
  const c = palettes[theme];
  const body = h(
    'div',
    { flexDirection: 'column', gap: 20 },
    h('div', { gap: 10 }, chip(c, profile.hud[lang], c.butter)),
    h(
      'div',
      { fontFamily: 'Display', fontSize: 84, lineHeight: 1, letterSpacing: -1 },
      profile.name,
    ),
    h('div', { fontSize: 30, fontWeight: 600, color: c.accent }, profile.role[lang]),
    h('div', { fontSize: 26, lineHeight: 1.35, color: c.muted }, clamp(profile.tagline[lang], 170)),
  );
  // me.svg is already a round lilac badge: it only gets the sticker border and shadow.
  const side = h(
    'div',
    { width: 320, alignItems: 'center', justifyContent: 'center' },
    {
      type: 'img',
      props: {
        src: await avatarData(),
        width: 300,
        height: 300,
        style: {
          borderRadius: 999,
          border: `5px solid ${c.ink}`,
          boxShadow: `10px 10px 0 ${c.shadow}`,
        },
      },
    },
  );
  return render(frame(c, lang, body, side));
}

export const BANNER_WIDTH = 1200;
export const BANNER_HEIGHT = 440;

/** A garden daisy (public/garden), as a PNG data URI. The light theme's has a lilac shadow. */
const daisyData = (theme: OgTheme) =>
  sharp(join(process.cwd(), 'public/garden', theme === 'light' ? 'daisy-light.svg' : 'daisy.svg'), {
    density: 300,
  })
    .resize(160, 160)
    .png()
    .toBuffer()
    .then((png) => `data:image/png;base64,${png.toString('base64')}`);

/**
 * The player card (components/PlayerCard.astro) as a wide banner for the GitHub profile README.
 * SVG, not PNG: GitHub scales it to the README width, and satori already turned the text into paths.
 * Transparent around the card, so it sits on GitHub's own light or dark background.
 */
export async function githubBanner(theme: OgTheme = 'light') {
  const c = palettes[theme];
  const lang: Lang = 'en';
  const max = 5;
  const img = (src: string, size: number, style: Record<string, unknown> = {}): Node => ({
    type: 'img',
    props: { src, width: size, height: size, style },
  });

  const identity = h(
    'div',
    { flex: 1, flexDirection: 'column', gap: 6, minWidth: 0 },
    h('div', { fontSize: 22, fontWeight: 600, letterSpacing: 4 }, profile.hud[lang]),
    h(
      'div',
      { fontFamily: 'Display', fontSize: 68, lineHeight: 1.05, letterSpacing: -1 },
      profile.name,
    ),
    h('div', { fontSize: 25, fontWeight: 600 }, profile.role[lang]),
    h('div', { fontSize: 21 }, `${profile.location[lang]} · david-bezin.fr`),
    profile.availability &&
      h(
        'div',
        { marginTop: 12 },
        h(
          'div',
          {
            padding: '6px 16px',
            border: `3px solid ${c.onPastel}`,
            borderRadius: 999,
            background: c.butter,
            fontSize: 21,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          },
          profile.availability[lang],
        ),
      ),
  );

  const stats = h(
    'div',
    { flexDirection: 'column', flexShrink: 0, gap: 16, fontSize: 22, fontWeight: 600 },
    ...profile.stats.map((s) =>
      h(
        'div',
        { alignItems: 'center', justifyContent: 'space-between', gap: 24 },
        s.label,
        h(
          'div',
          { gap: 6 },
          ...Array.from({ length: max }, (_, i) =>
            h('div', {
              width: 28,
              height: 20,
              borderRadius: 4,
              border: `3px solid ${c.onPastel}`,
              background: i < s.level ? c.onPastel : 'transparent',
            }),
          ),
        ),
      ),
    ),
  );

  const tree = h(
    'div',
    // Room around the card for the PLAYER 1 tag (top left), the daisy (top right) and the shadow.
    // satori sizes are content-box: the card is 1200 − 30 − 44 wide and 440 − 40 − 30 tall,
    // less its border (2 × 5) and padding (2 × 48, 2 × 36).
    {
      width: BANNER_WIDTH,
      height: BANNER_HEIGHT,
      padding: '40px 44px 30px 30px',
      fontFamily: 'Body',
    },
    h(
      'div',
      {
        position: 'relative',
        width: BANNER_WIDTH - 30 - 44 - 10 - 96,
        height: BANNER_HEIGHT - 40 - 30 - 10 - 72,
        alignItems: 'center',
        gap: 40,
        padding: '36px 48px',
        background: c.lilac,
        color: c.onPastel,
        border: `5px solid ${c.ink}`,
        borderRadius: 28,
        boxShadow: `10px 10px 0 ${c.shadow}`,
      },
      img(await avatarData(), 170, {
        borderRadius: 999,
        border: `5px solid ${c.onPastel}`,
        transform: 'rotate(-3deg)',
      }),
      identity,
      stats,
      h(
        'div',
        {
          position: 'absolute',
          top: -24,
          left: -18,
          padding: '6px 16px',
          background: c.poppy,
          color: c.onPoppy,
          border: `3px solid ${c.ink}`,
          borderRadius: 14,
          boxShadow: `4px 4px 0 ${c.shadow}`,
          fontSize: 20,
          fontWeight: 600,
          letterSpacing: 3,
          transform: 'rotate(-6deg)',
        },
        'PLAYER 1',
      ),
      h('div', { position: 'absolute', top: -30, right: -28 }, img(await daisyData(theme), 64)),
    ),
  );

  return satori(tree as never, {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    fonts: await loadFonts(),
  });
}
