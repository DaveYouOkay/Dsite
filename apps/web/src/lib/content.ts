import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';

type ProjectEntry = CollectionEntry<'projects'>;
type ProjectData = CollectionEntry<'projectMeta'>['data'] & ProjectEntry['data'];

/** A project in one language: the shared meta.yaml merged with that language's text. */
export type Project = {
  slug: string;
  lang: Lang;
  data: ProjectData;
  /** The Markdown entry, for `render()`. */
  entry: ProjectEntry;
};
export type Post = CollectionEntry<'blog'> & { slug: string; lang: Lang };

const isPublished = (draft: boolean) => import.meta.env.DEV || !draft;
const slugOf = (id: string, lang: Lang) => id.slice(lang.length + 1);

export async function getProjects(lang: Lang): Promise<Project[]> {
  const metas = new Map((await getCollection('projectMeta')).map((m) => [m.id, m.data]));
  const entries = await getCollection(
    'projects',
    (e) => e.id.endsWith(`/${lang}`) && isPublished(e.data.draft),
  );
  return entries
    .map((entry) => {
      const slug = entry.id.split('/')[0]!;
      const meta = metas.get(slug);
      if (!meta)
        throw new Error(`Project "${slug}" has no meta.yaml (src/content/projects/${slug}/)`);
      return { slug, lang, entry, data: { ...meta, ...entry.data } };
    })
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
