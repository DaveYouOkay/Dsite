import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { isKnownStackEntry } from './data/skills';

/**
 * Projects live in `src/content/projects/<slug>/` (see the README there):
 * `meta.yaml` holds what both languages share, `fr.md` / `en.md` hold the text.
 * `src/lib/content.ts` merges them into one `Project`.
 */
const localized = z.object({ fr: z.string(), en: z.string() });

const projectMeta = defineCollection({
  loader: glob({
    pattern: '*/meta.yaml',
    base: './src/content/projects',
    generateId: ({ entry }) => entry.split('/')[0]!,
  }),
  schema: ({ image }) =>
    z.object({
      category: z.array(z.enum(['web', 'application', 'game', 'vr', 'tool', 'other'])).min(1),
      /** Still being built: shows a "In development" badge (not a category/filter). */
      ongoing: z.boolean().default(false),
      /** Skill names (matched via src/data/skills.ts, aliases allowed) or declared topics. */
      stack: z
        .array(
          z.string().refine(isKnownStackEntry, {
            error: (issue) =>
              `Unknown stack entry "${String(issue.input)}". Add it as an alias in src/data/skills.ts, or to its "topics" list.`,
          }),
        )
        .min(1),
      /** Label translated through `role.*` in src/i18n/ui.ts. */
      role: z.enum(['personal', 'school', 'work']),
      date: z.coerce.date(),
      featured: z.boolean().default(false),
      /** Lower comes first; otherwise newest first. */
      order: z.number().optional(),
      cover: image().optional(),
      coverAlt: localized.optional(),
      links: z
        .object({
          github: z.url().optional(),
          youtube: z.url().optional(),
          demo: z.url().optional(),
          itch: z.url().optional(),
          video: z.url().optional(),
        })
        .default({}),
      /** Video played on the page after a click: a YouTube URL, or an .mp4/.webm in /public. */
      trailer: z.union([z.url(), z.string().regex(/^\/.+\.(mp4|webm)$/)]).optional(),
      /** Screenshots / GIFs shown in a grid with a full-screen viewer. */
      gallery: z.array(z.object({ src: image(), alt: localized.optional() })).optional(),
      /** Interactive demo shown at the top of the page. */
      lab: z.enum(['wfc']).optional(),
      /** Team members, credited on the page (a school or group project). */
      team: z
        .array(z.object({ name: z.string(), url: z.url().optional(), role: z.string().optional() }))
        .optional(),
      /** Path to a WebGL build in /public, e.g. /games/my-game/index.html */
      webgl: z.string().startsWith('/games/').optional(),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*/{fr,en}.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string().max(220),
    /** Hides this language of the project in production. */
    draft: z.boolean().default(false),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(200),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projectMeta, projects, blog };
