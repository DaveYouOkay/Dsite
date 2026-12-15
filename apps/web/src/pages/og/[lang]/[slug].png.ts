import type { APIRoute, GetStaticPaths } from 'astro';
import { getProjects, type Project } from '../../../lib/content';
import { projectCard } from '../../../lib/og';
import { langs } from '../../../i18n/ui';

export const getStaticPaths = (async () =>
  (await Promise.all(langs.map(getProjects))).flat().map((project) => ({
    params: { lang: project.lang, slug: project.slug },
    props: { project },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await projectCard((props as { project: Project }).project)), {
    headers: { 'Content-Type': 'image/png' },
  });
