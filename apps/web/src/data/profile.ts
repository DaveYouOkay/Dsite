import type { ImageMetadata } from 'astro';
import type { Lang } from '../i18n/ui';
import type { SkillId } from './skills';
// Local images must be imported (not referenced by path string) so Astro can resize/optimize them.
import acensiLogo from './logo/acensi.png';
import cnrsLogo from './logo/cnrs.png';
import esgiLogo from './logo/esgi.png';

type L10n = Record<Lang, string>;

export const profile = {
  name: 'David Bezin',
  initials: 'DB',
  role: {
    fr: 'Développeur logiciel, Full-Stack et jeu vidéo',
    en: 'Software, Full-Stack and game developer',
  } satisfies L10n,
  tagline: {
    fr: '3 ans d’alternance à travailler sur des applications web, et en parallèle un diplôme d’ingénierie en réalité virtuelle et jeu vidéo.',
    en: '3 years working on web apps as an apprentice, while earning a degree in virtual reality and game engineering.',
  } satisfies L10n,
  availability: {
    fr: 'Disponible pour un CDI, 2026',
    en: 'Open to full-time roles, 2026',
  } satisfies L10n | null,
  location: { fr: 'France', en: 'France' } satisfies L10n,
  hud: { fr: 'LVL 4 · ALTERNANT', en: 'LVL 4 · APPRENTICE' } satisfies L10n,
  email: 'contact@david-bezin.fr',
  socials: [
    { network: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/david-bzn' },
    { network: 'github', label: 'GitHub', url: 'https://github.com/daveyouokay' },
    { network: 'itch', label: 'itch.io', url: 'https://daveyouokay.itch.io' },
  ],
  bio: {
    fr: [
      "Je suis développeur logiciel, web full-stack et passionné de jeu vidéo. J'ai travaillé 3 ans en alternance comme développeur web : je conçois des interfaces, des API et je déploie en production.",
      "J'ai également terminé un diplôme de Bachelor d’ingénierie en réalité virtuelle et jeu vidéo, où j'ai développé des moteurs, des systèmes de gameplay et des expériences VR.",
      'Ce double profil me permet de passer du back-end au temps réel, avec la même exigence de performance et d’expérience utilisateur.',
    ],
    en: [
      'I’m a software and web full-stack developer with a passion for games. For the past 3 years I’ve worked as an apprentice web developer: building interfaces and APIs, and shipping to production.',
      'I’ve also earned a Bachelor’s degree in virtual reality & game engineering, where I built engines, gameplay systems and VR experiences.',
      'This dual background lets me move from back-end work to real-time 3D with the same focus on performance and user experience.',
    ],
  } satisfies Record<Lang, string[]>,
  /** "Player card" stats, 1–5. */
  stats: [
    { label: 'Front-end', level: 4 },
    { label: 'Back-end', level: 4 },
    { label: 'Game dev', level: 3 },
    { label: 'VR / XR', level: 3 },
  ],
};

export type SkillGroup = {
  title: L10n;
  tone: 'pink' | 'lilac' | 'peach' | 'surface';
  /** Skill ids from skills.ts (labels and aliases live there). */
  items: SkillId[];
};

export const skills: SkillGroup[] = [
  {
    title: { fr: 'Front-end', en: 'Front-end' },
    tone: 'pink',
    items: ['typescript', 'nextjs', 'react', 'astro', 'tailwind', 'htmlcss'],
  },
  {
    title: { fr: 'Back-end', en: 'Back-end' },
    tone: 'lilac',
    items: ['nodejs', 'nestjs', 'python', 'rust', 'postgresql', 'rest'],
  },
  {
    title: { fr: 'Jeu & VR', en: 'Game & VR' },
    tone: 'peach',
    items: ['unity', 'unreal', 'csharp', 'cpp', 'rust', 'openxr', 'godot'],
  },
  {
    title: { fr: 'DevOps & outils', en: 'DevOps & tools' },
    tone: 'surface',
    items: ['docker', 'git', 'cicd', 'linux', 'figma'],
  },
];

export type TimelineItem = {
  period: string;
  title: L10n;
  org: string;
  /** Imported image (see imports at the top). Omit to show the org initials instead. */
  logo?: ImageMetadata;
  location: string;
  description: L10n;
  kind: 'work' | 'school';
  /** Skills used there: they appear in that skill's quest panel. */
  skills?: SkillId[];
};

export const timeline: TimelineItem[] = [
  {
    period: '2023 - 2026',
    title: { fr: 'Développeur web en alternance', en: 'Apprentice web developer' },
    org: 'ACENSI',
    logo: acensiLogo,
    location: 'Paris, France',
    description: {
      fr: 'Microservice de gestion documentaire intégré à l’écosystème du CRM BoondManager. Authentification HMAC, sessions JWT éphémères, RBAC, base de données temporelle avec historique complet, téléchargements sécurisés en streaming, workflow de développement assisté par IA.',
      en: 'Document management microservice embedded in the BoondManager CRM ecosystem. HMAC auth, ephemeral JWT sessions, RBAC, temporal DB with full history, secure streaming downloads, AI-assisted dev workflow.',
    },
    skills: [
      'typescript',
      'nodejs',
      'nestjs',
      'nextjs',
      'react',
      'postgresql',
      'rest',
      'docker',
      'git',
      'cicd',
    ],
    kind: 'work',
  },
  {
    period: '2024 - 2026',
    title: {
      fr: 'Master d’Ingénierie Réalité Virtuelle & Jeu Vidéo',
      en: 'Master Degree in Virtual Reality & Video Game engineering',
    },
    org: "École Supérieure de Génie d'Informatique",
    logo: esgiLogo,
    location: 'Paris, France',
    description: {
      fr: 'Moteurs de jeu, rendu temps réel, interaction VR, game design.',
      en: 'Game engines, real-time rendering, VR interaction, game design.',
    },
    skills: ['unity', 'unreal', 'csharp', 'cpp', 'rust', 'openxr'],
    kind: 'school',
  },
  {
    period: '2023 - 2024',
    title: {
      fr: 'Bachelor d’ingénierie réalité virtuelle & jeu vidéo',
      en: 'Bachelor Degree in virtual reality & game engineering',
    },
    org: "École Supérieure de Génie d'Informatique",
    logo: esgiLogo,
    location: 'Paris, France',
    description: {
      fr: 'Moteurs de jeu, rendu temps réel, interaction VR, game design.',
      en: 'Game engines, real-time rendering, VR interaction, game design.',
    },
    skills: ['unity', 'csharp', 'cpp'],
    kind: 'school',
  },
  {
    period: '2022',
    title: { fr: 'Support HelpDesk', en: 'HelpDesk Support' },
    org: 'Centre National de la Recherche Scientifique (C.N.R.S)',
    logo: cnrsLogo,
    location: 'Valbonne, France',
    description: {
      fr: 'Support informatique pour le personnel de recherche. Conception et développement d’une base de données migrant des données critiques d’Excel vers une base Access structurée, avec formulaires sur mesure.',
      en: 'IT support for research staff. Designed and built a database solution migrating critical data from Excel to a structured Access DB with custom forms.',
    },
    skills: [],
    kind: 'work',
  },
  {
    period: '2021 - 2023',
    title: {
      fr: 'Brevet de Technicien Supérieur Système Numérique option Informatique et Réseaux',
      en: 'Brevet de Technicien Supérieur Système Numérique option Informatique et Réseaux',
    },
    org: 'Lycée Les Eucalyptus',
    location: 'Nice, France',
    description: {
      fr: 'Networks, C++ and Qt Application',
      en: 'Networks, C++ and Qt Application',
    },
    skills: ['cpp', 'linux'],
    kind: 'school',
  },
  {
    period: '2018 - 2021',
    title: {
      fr: 'Baccalauréat Professionnel Technicien Menuisier Agenceur',
      en: 'Baccalauréat Professionnel Technicien Menuisier Agenceur',
    },
    org: 'Lycée Professionnel Léon Chiris',
    location: 'Grasse, France',
    description: {
      fr: 'Menuiserie, Agencement',
      en: 'Woodworking, Interior Design',
    },
    skills: [],
    kind: 'school',
  },
];
