import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { isKnownStackEntry } from './data/skills';

/**
 * Projects live in `src/content/projects/{fr,en}/<slug>.md(x)`.
 * Use the SAME file name in both folders so the language switcher can link them.
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string().max(220),
      category: z.array(z.enum(['web', 'application', 'game', 'vr', 'tool'])).min(1),
      /** Still being built: shows a "🚧 In development" badge (not a category/filter). */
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
      role: z.string(),
      date: z.coerce.date(),
      featured: z.boolean().default(false),
      /** Lower comes first; otherwise newest first. */
      order: z.number().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      links: z
        .object({
          github: z.url().optional(),
          demo: z.url().optional(),
          itch: z.url().optional(),
          video: z.url().optional(),
        })
        .default({}),
      /** Interactive demo shown at the top of the page. */
      lab: z.enum(['wfc']).optional(),
      /** Team members, credited on the page (a school or group project). */
      team: z
        .array(z.object({ name: z.string(), url: z.url().optional(), role: z.string().optional() }))
        .optional(),
      /** Path to a WebGL build in /public, e.g. /games/my-game/index.html */
      webgl: z.string().startsWith('/games/').optional(),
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

export const collections = { projects, blog };
