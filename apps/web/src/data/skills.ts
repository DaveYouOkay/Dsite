/**
 * Skill registry: the single source of truth for skill names.
 *
 * - `profile.ts` groups (the skills grid) and timeline items reference skills by id,
 *   so a typo there is a TypeScript error.
 * - Project `stack` entries are free text: they are matched to a skill through its label or
 *   aliases (case-insensitive). Anything else must be listed in `topics`, otherwise the build
 *   fails with a clear message (see content.config.ts). This keeps "Postgres" and
 *   "SQL / PostgreSQL" pointing at the same skill.
 */
export const skillRegistry = {
  // Front-end
  typescript: { label: 'TypeScript', aliases: ['TS'] },
  nextjs: { label: 'Next.js', aliases: ['Nextjs', 'Next'] },
  react: { label: 'React', aliases: ['React.js', 'ReactJS'] },
  angular: { label: 'Angular', aliases: [] },
  astro: { label: 'Astro', aliases: [] },
  tailwind: { label: 'Tailwind CSS', aliases: ['Tailwind', 'TailwindCSS'] },
  htmlcss: { label: 'HTML/CSS', aliases: ['HTML', 'CSS'] },
  // Back-end
  nodejs: { label: 'Node.js', aliases: ['Node', 'NodeJS'] },
  nestjs: { label: 'NestJS', aliases: ['Nestjs', 'Nest', 'Nest.js'] },
  python: { label: 'Python', aliases: [] },
  rust: { label: 'Rust', aliases: [] },
  postgresql: { label: 'SQL / PostgreSQL', aliases: ['SQL', 'PostgreSQL', 'Postgres'] },
  rest: { label: 'REST APIs', aliases: ['REST', 'REST API'] },
  // Game & VR
  unity: { label: 'Unity', aliases: [] },
  unreal: { label: 'Unreal Engine', aliases: ['Unreal', 'UE', 'UE5'] },
  csharp: { label: 'C#', aliases: ['CSharp'] },
  cpp: { label: 'C++', aliases: ['CPP'] },
  openxr: { label: 'OpenXR', aliases: [] },
  godot: { label: 'Godot', aliases: [] },
  // DevOps & tools
  docker: { label: 'Docker', aliases: [] },
  git: { label: 'Git', aliases: ['GitHub', 'GitLab'] },
  cicd: { label: 'CI/CD', aliases: ['GitHub Actions'] },
  linux: { label: 'Linux', aliases: [] },
  figma: { label: 'Figma', aliases: [] },
} as const satisfies Record<string, { label: string; aliases: readonly string[] }>;

export type SkillId = keyof typeof skillRegistry;

/**
 * Stack entries that are allowed on projects but are not skills of the grid
 * (techniques, secondary tools). They show as plain chips, without a quest link.
 */
export const topics = [
  'Tauri',
  'Redis',
  'Bevy',
  'Pygame',
  'AI',
  'Blender',
  'Houdini',
  'WebAssembly',
  'Blueprints',
  'Perforce',
  'ECS',
  'VR',
  'Multiplayer',
  'String Simulation',
  'Spatial Audio',
  'LaTeX',
  'PowerShell',
  'Bash',
] as const;

const norm = (s: string) => s.trim().toLowerCase();

const lookup = new Map<string, SkillId>();
for (const [id, { label, aliases }] of Object.entries(skillRegistry)) {
  for (const name of [id, label, ...aliases]) lookup.set(norm(name), id as SkillId);
}
const topicSet = new Set(topics.map(norm));

/** Skill id for a stack entry ("Postgres" → "postgresql"), or undefined for topics/unknown. */
export const resolveSkill = (name: string): SkillId | undefined => lookup.get(norm(name));

/** True if a stack entry is either a known skill or a declared topic. */
export const isKnownStackEntry = (name: string) =>
  lookup.has(norm(name)) || topicSet.has(norm(name));

export const skillLabel = (id: SkillId) => skillRegistry[id].label;

/** Anchor used by the quest panels: /a-propos/#skill-rust */
export const skillAnchor = (id: SkillId) => `skill-${id}`;
