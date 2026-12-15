import type { APIRoute, GetStaticPaths } from 'astro';
import { siteCard, type OgTheme } from '../../lib/og';
import { langs } from '../../i18n/ui';

/** /og/fr.png, /og/en.png (used in the meta tags) and their dark alternatives /og/fr-dark.png… */
export const getStaticPaths = (() =>
  langs.flatMap((lang) =>
    (['light', 'dark'] as OgTheme[]).map((theme) => ({
      params: { card: theme === 'light' ? lang : `${lang}-dark` },
      props: { lang, theme },
    })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { lang, theme } = props as { lang: (typeof langs)[number]; theme: OgTheme };
  return new Response(new Uint8Array(await siteCard(lang, theme)), {
    headers: { 'Content-Type': 'image/png' },
  });
};
