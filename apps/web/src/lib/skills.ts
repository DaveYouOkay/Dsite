import { skills, timeline, type TimelineItem } from '../data/profile';
import { resolveSkill, skillAnchor, type SkillId } from '../data/skills';
import { routes, type Lang } from '../i18n/ui';
import { getProjects, type Project } from './content';

export type Quest = {
  projects: Project[];
  experiences: TimelineItem[];
  /** Earliest year the skill shows up (project date or start of a timeline period). */
  since?: number;
};

const startYear = (period: string) => {
  const m = period.match(/\d{4}/);
  return m ? Number(m[0]) : undefined;
};

/** For each skill: the projects (in `lang`) and timeline entries that use it. */
export async function getSkillQuests(lang: Lang): Promise<Map<SkillId, Quest>> {
  const quests = new Map<SkillId, Quest>();
  const questOf = (id: SkillId) => {
    let q = quests.get(id);
    if (!q) quests.set(id, (q = { projects: [], experiences: [] }));
    return q;
  };
  const seen = (q: Quest, year?: number) => {
    if (year && (!q.since || year < q.since)) q.since = year;
  };

  for (const p of await getProjects(lang)) {
    const ids = new Set(p.data.stack.map(resolveSkill).filter((id) => id !== undefined));
    for (const id of ids) {
      const q = questOf(id);
      q.projects.push(p);
      seen(q, p.data.date.getFullYear());
    }
  }
  for (const item of timeline) {
    for (const id of new Set(item.skills ?? [])) {
      const q = questOf(id);
      q.experiences.push(item);
      seen(q, startYear(item.period));
    }
  }
  return quests;
}

export const questCount = (q?: Quest) => (q ? q.projects.length + q.experiences.length : 0);

/** Skills shown in the grid: only these have a quest panel to link to. */
const gridSkills = new Set<SkillId>(skills.flatMap((g) => g.items));

/** Link to a stack entry's quest panel on the About page, or undefined for topics. */
export const skillQuestHref = (lang: Lang, stackEntry: string) => {
  const id = resolveSkill(stackEntry);
  return id && gridSkills.has(id) ? `${routes.about[lang]}#${skillAnchor(id)}` : undefined;
};
