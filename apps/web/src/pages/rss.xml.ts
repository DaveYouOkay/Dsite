import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { profile } from '../data/profile';
import { getPosts } from '../lib/content';
import { blogPath, langs } from '../i18n/ui';

export const GET: APIRoute = async ({ site }) => {
  const posts = (await Promise.all(langs.map((l) => getPosts(l)))).flat();
  return rss({
    title: `${profile.name}, blog`,
    description: profile.role.en,
    site: site!,
    items: posts
      .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
      .map((p) => ({
        title: p.data.title,
        description: p.data.description,
        pubDate: p.data.date,
        link: blogPath(p.lang, p.slug),
      })),
  });
};
