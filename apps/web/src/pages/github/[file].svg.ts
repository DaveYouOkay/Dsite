import type { APIRoute, GetStaticPaths } from 'astro';
import { githubBanner, type OgTheme } from '../../lib/og';

/** /github/banner.svg and /github/banner-dark.svg: the player card, for the GitHub profile README. */
export const getStaticPaths = (() =>
  (['light', 'dark'] as OgTheme[]).map((theme) => ({
    params: { file: theme === 'light' ? 'banner' : 'banner-dark' },
    props: { theme },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { theme } = props as { theme: OgTheme };
  return new Response(await githubBanner(theme), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
};
