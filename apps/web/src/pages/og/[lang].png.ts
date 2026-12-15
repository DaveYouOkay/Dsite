import type { APIRoute, GetStaticPaths } from 'astro';
import { siteCard } from '../../lib/og';
import { langs, type Lang } from '../../i18n/ui';

export const getStaticPaths = (() =>
  langs.map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(new Uint8Array(await siteCard(params.lang as Lang)), {
    headers: { 'Content-Type': 'image/png' },
  });
