import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

export type Project = CollectionEntry<'projects'> & { slug: string; lang: Lang };
export type Post = CollectionEntry<'blog'> & { slug: string; lang: Lang };

const isPublished = (draft: boolean) => import.meta.env.DEV || !draft;
const slugOf = (id: string, lang: Lang) => id.slice(lang.length + 1);

export async function getProjects(lang: Lang): Promise<Project[]> {
  const entries = await getCollection(
    'projects',
    (e) => e.id.startsWith(`${lang}/`) && isPublished(e.data.draft),
  );
  return entries
    .map((e) => ({ ...e, slug: slugOf(e.id, lang), lang }))
    .sort(
      (a, b) =>
        (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
        b.data.date.getTime() - a.data.date.getTime(),
    );
}

export async function getPosts(lang: Lang): Promise<Post[]> {
  const entries = await getCollection(
    'blog',
    (e) => e.id.startsWith(`${lang}/`) && isPublished(e.data.draft),
  );
  return entries
    .map((e) => ({ ...e, slug: slugOf(e.id, lang), lang }))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Returns the slugs available in a language, to know if a translation exists. */
export async function slugsIn(collection: 'projects' | 'blog', lang: Lang) {
  const items = collection === 'projects' ? await getProjects(lang) : await getPosts(lang);
  return new Set(items.map((i) => i.slug));
}
