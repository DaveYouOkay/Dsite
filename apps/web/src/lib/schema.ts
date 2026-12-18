/**
 * schema.org structured data (JSON-LD). Base.astro emits one `@graph` per page:
 * the WebSite and the Person on every page, plus what the page adds through its `schema` prop.
 * Every node refers to the same person through `PERSON_ID`, which is what lets Google tie
 * the site, the projects and the social profiles (`sameAs`) to one entity for name searches.
 */
import { profile, skills, timeline } from '../data/profile';
import { skillLabel } from '../data/skills';
import { routes, type Lang } from '../i18n/ui';

export type SchemaNode = Record<string, unknown>;

/** Absolute URL of a site path. */
const abs = (site: URL, path: string) => new URL(path, site).href;

export const personId = (site: URL) => abs(site, '/#person');
export const websiteId = (site: URL) => abs(site, '/#website');
export const inLanguage = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-US');

/** Raster avatar for `Person.image` (Google ignores SVG there): see src/pages/me.png.ts. */
export const AVATAR_PATH = '/me.png';

export function person(site: URL, lang: Lang): SchemaNode {
  const [givenName, ...rest] = profile.name.split(' ');
  const schools = [...new Set(timeline.filter((t) => t.kind === 'school').map((t) => t.org))];
  return {
    '@type': 'Person',
    '@id': personId(site),
    name: profile.name,
    givenName,
    familyName: rest.join(' '),
    url: site.href,
    image: abs(site, AVATAR_PATH),
    jobTitle: profile.role[lang],
    description: profile.tagline[lang],
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressCountry: 'FR' },
    hasOccupation: { '@type': 'Occupation', name: profile.role[lang] },
    alumniOf: schools.map((name) => ({ '@type': 'EducationalOrganization', name })),
    knowsAbout: [...new Set(skills.flatMap((g) => g.items))].map(skillLabel),
    sameAs: profile.socials.map((s) => s.url).filter((u) => !u.includes('TODO')),
  };
}

export const website = (site: URL): SchemaNode => ({
  '@type': 'WebSite',
  '@id': websiteId(site),
  url: site.href,
  name: profile.name,
  inLanguage: ['fr-FR', 'en-US'],
  publisher: { '@id': personId(site) },
});

/** For the home and about pages: a page whose subject is the person. */
export const profilePage = (site: URL, lang: Lang, path: string): SchemaNode => ({
  '@type': 'ProfilePage',
  '@id': abs(site, path),
  url: abs(site, path),
  inLanguage: inLanguage(lang),
  isPartOf: { '@id': websiteId(site) },
  mainEntity: { '@id': personId(site) },
});

/** Breadcrumb trail; the home page of the language is added as the first step. */
export function breadcrumbs(
  site: URL,
  lang: Lang,
  trail: { name: string; path: string }[],
): SchemaNode {
  const steps = [{ name: profile.name, path: routes.home[lang] }, ...trail];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.name,
      item: abs(site, s.path),
    })),
  };
}

/**
 * A portfolio project. Plain `CreativeWork` on purpose: `SoftwareApplication` / `VideoGame`
 * trigger Google's app rich-result checks (price, rating), which a portfolio can't satisfy.
 */
export function creativeWork(
  site: URL,
  lang: Lang,
  p: {
    path: string;
    name: string;
    description: string;
    date: Date;
    images: string[];
    keywords: string[];
    sameAs: string[];
    team?: { name: string; url?: string }[];
  },
): SchemaNode {
  return {
    '@type': 'CreativeWork',
    '@id': abs(site, p.path),
    url: abs(site, p.path),
    name: p.name,
    headline: p.name,
    description: p.description,
    dateCreated: p.date.toISOString().slice(0, 10),
    inLanguage: inLanguage(lang),
    image: p.images.map((i) => abs(site, i)),
    keywords: p.keywords.join(', '),
    author: { '@id': personId(site) },
    ...(p.team &&
      p.team.length > 0 && {
        contributor: p.team.map((m) => ({ '@type': 'Person', name: m.name, url: m.url })),
      }),
    ...(p.sameAs.length > 0 && { sameAs: p.sameAs }),
    isPartOf: { '@id': websiteId(site) },
  };
}

export const blogPosting = (
  site: URL,
  lang: Lang,
  p: {
    path: string;
    title: string;
    description: string;
    date: Date;
    image: string;
    tags: string[];
  },
): SchemaNode => ({
  '@type': 'BlogPosting',
  '@id': abs(site, p.path),
  url: abs(site, p.path),
  headline: p.title,
  description: p.description,
  datePublished: p.date.toISOString(),
  inLanguage: inLanguage(lang),
  image: abs(site, p.image),
  ...(p.tags.length > 0 && { keywords: p.tags.join(', ') }),
  author: { '@id': personId(site) },
  publisher: { '@id': personId(site) },
  isPartOf: { '@id': websiteId(site) },
});
