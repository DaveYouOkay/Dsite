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
    fr: 'Disponible pour un CDI',
    en: 'Open to full-time roles',
  } satisfies L10n | null,
  location: { fr: 'France', en: 'France' } satisfies L10n,
  hud: { fr: 'LVL 4 · JUNIOR', en: 'LVL 4 · JUNIOR' } satisfies L10n,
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
    items: ['typescript', 'nextjs', 'react', 'angular', 'astro', 'tailwind', 'htmlcss'],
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

/** A project done within a timeline entry (e.g. one client mission at a company). */
export type TimelineProject = {
  name: string;
  /** What it is, and for whom. */
  context: L10n;
  role?: L10n;
  summary: L10n;
  /** Shown as plain chips (free text, not tied to the skill registry). */
  stack: string[];
  /** Shown when the visitor opens the details. */
  highlights: Record<Lang, string[]>;
};

export type TimelineItem = {
  period: string;
  title: L10n;
  org: string;
  /** Imported image (see imports at the top). Omit to show the org initials instead. */
  logo?: ImageMetadata;
  location: string;
  description: L10n;
  projects?: TimelineProject[];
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
      fr: 'Plusieurs applications web full-stack, de l’architecture à la mise en production et à la maintenance.',
      en: 'Multiple full-stack web applications, from architecture to production and maintenance.',
    },
    projects: [
      {
        name: 'SYNERIX',
        context: {
          fr: 'Help-desk · Ministère des Armées',
          en: 'Help desk · Ministry of Armed Forces',
        },
        summary: {
          fr: 'Plateforme de help-desk multi-tenant, sécurisée, accessible et temps réel.',
          en: 'Secure, accessible, real-time multi-tenant help desk platform.',
        },
        stack: ['React', 'Redux Toolkit', 'MUI', 'Node.js', 'Fastify', 'PostgreSQL', 'Redis'],
        highlights: {
          fr: [
            'Architecture multi-tenant isolée par domaine, SSO Azure et Azure AD (LDAP), permissions fines et respect des standards OWASP.',
            'Latence fortement réduite grâce au cache Redis, notifications en direct avec Socket.io.',
            '100 % de couverture de code (Jest, Cypress), conformité RGAA et internationalisation.',
            'Journaux d’audit immuables avec annulation et rétablissement des actions.',
            'CI/CD Jenkins, Docker, audit des licences open source et documentation technique (DAT, VSR, MEP).',
          ],
          en: [
            'Multi-tenant architecture isolated by domain, Azure SSO and Azure AD (LDAP), granular permissions and OWASP security standards.',
            'Drastically reduced latency with Redis caching, and live notifications with Socket.io.',
            '100% code coverage (Jest, Cypress), RGAA accessibility compliance and internationalization.',
            'Immutable audit logs with undo/redo.',
            'Jenkins CI/CD, Docker, open source license audits and technical documentation (architecture, operations, deployment).',
          ],
        },
      },
      {
        name: 'DocsApp',
        context: { fr: 'Gestion documentaire', en: 'Document management' },
        role: {
          fr: 'Lead développeur et gestion d’équipe',
          en: 'Lead developer and team management',
        },
        summary: {
          fr: 'Microservice sécurisé de gestion documentaire, intégré au CRM BoondManager.',
          en: 'Secure document management microservice, embedded in the BoondManager CRM.',
        },
        stack: ['Angular', 'NgRx', 'Python', 'Flask', 'SQLAlchemy', 'PostgreSQL'],
        highlights: {
          fr: [
            'Intégration par iframe avec authentification HMAC, sessions JWT éphémères et contrôle d’accès par rôles (RBAC).',
            'Base de données temporelle avec versions et historique, synchronisation asynchrone avec le CRM.',
            'Fichiers servis en streaming sécurisé, sans jamais exposer directement le stockage.',
            'Conteneurs Docker/Nginx, tests E2E Cypress, documentation d’API Swagger et workflow de développement assisté par des agents IA.',
          ],
          en: [
            'Iframe integration with HMAC handshake authentication, ephemeral JWT sessions and role-based access control (RBAC).',
            'Temporal database with versioning and history, and asynchronous CRM data synchronization.',
            'Secure file streaming that never exposes the storage directly.',
            'Docker/Nginx containers, Cypress E2E tests, Swagger API documentation and a development workflow assisted by AI agents.',
          ],
        },
      },
    ],
    skills: [
      'typescript',
      'nodejs',
      'nestjs',
      'nextjs',
      'react',
      'angular',
      'python',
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
      fr: 'Études de niveau Master en ingénierie réalité virtuelle & jeu vidéo',
      en: 'Master’s-level studies in virtual reality & video game engineering',
    },
    org: 'École Supérieure de Génie Informatique',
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
      en: 'Bachelor’s degree in virtual reality & game engineering',
    },
    org: 'École Supérieure de Génie Informatique',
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
      en: 'BTS in digital systems, IT and networks (two-year technical degree)',
    },
    org: 'Lycée Les Eucalyptus',
    location: 'Nice, France',
    description: {
      fr: 'Réseaux, C++ et application Qt',
      en: 'Networks, C++ and a Qt application',
    },
    skills: ['cpp', 'linux'],
    kind: 'school',
  },
  {
    period: '2018 - 2021',
    title: {
      fr: 'Baccalauréat Professionnel Technicien Menuisier Agenceur',
      en: 'Vocational Baccalaureate in joinery and interior fitting',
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

export type Recommendation = {
  /** Short excerpt, word for word from the letter (translated for the other language). */
  quote: L10n;
  author: string;
  authorRole: L10n;
  /** Same spelling as the timeline item's `org`: its card then links to this section. */
  org: string;
  /** Public copy of the letter in public/ (no signature, phone or email), e.g. '/letters/acensi.pdf'. */
  pdf?: string;
};

/** The section on the About page stays hidden while this is empty. */
export const recommendations: Recommendation[] = [
  {
    quote: {
      en: 'Mr. BEZIN is highly appreciated by the entire team for both his technical contributions and his attitude. He is always willing to help others, regardless of seniority, supporting both experienced developers and newly arrived interns alike. His collaborative mindset and reliability make him a valued team member.',
      fr: "M. BEZIN est très apprécié par l'ensemble de l'équipe, tant pour ses apports techniques que pour son attitude. Il est toujours prêt à aider les autres, quel que soit leur ancienneté, et apporte son soutien aussi bien aux développeurs expérimentés qu'aux stagiaires nouvellement arrivés. Son esprit de collaboration et sa fiabilité font de lui un membre précieux de l'équipe.",
    },
    author: 'MBENGUE Massamba',
    authorRole: { en: 'Software Architect', fr: 'Architecte Logiciel' },
    org: 'ACENSI',
    pdf: '/letters/acensi.pdf',
  },
  {
    quote: {
      en: 'Mr. BEZIN has integrated perfectly into the class, helping other students when necessary. He has no record of absenteeism.\n In computer science, his dedication and motivation are undeniable. He pays close attention during lectures and when instructions are given during exercise sessions. He is committed to producing high-quality work that best meets the requirements set for him.\n However, this student does display a certain reserve, which he is trying to overcome as best he can. This does not, however, detract from the quality of his work.',
      fr: "M. BEZIN est parfaitement intégré à la classe, aidant d’autres étudiants quand cela s’avère nécessaire. Aucun reproche ne peut lui être adressé pour absentéisme.\n En informatique, son sérieux et sa motivation sont incontestables. Il est à l’écoute lors des enseignements et des consignes pendant les séances d’exercices. Il est soucieux de produire un travail de qualité et correspondant au mieux à ce qui lui est demandé.\n On pourra néanmoins remarquer, de la part de cet étudiant, une certaine réserve qu'il essaie de surmonter du mieux qu'il peut. Cela ne nuit cependant pas à la qualité de son travail.",
    },
    author: 'NAVARRO Emmanuel, SALL Mamadou',
    authorRole: { en: 'Computer science teachers', fr: "Professeurs d'informatique" },
    org: 'Lycée Les Eucalyptus',
    pdf: '/letters/lle-informatique.pdf',
  },
  {
    quote: {
      en: 'Throughout these past two years, he has proven himself to be a driving force in his class through his insightful and thoughtful contributions, which have consistently enriched my courses. David BEZIN is a student with whom I can converse naturally.\n Resourceful and well-read, he is able to explain computer science concepts in a clear and relevant way.\n He has performed well in both English and computer science. I will miss not being able to work with him next year.',
      fr: 'Tout au long de ces deux ans, il a montré qu’il était un élément moteur de sa classe de par ses participations fines et éclairantes qui ont toujours enrichi mes cours. David BEZIN est un étudiant avec qui je peux converser de façon naturelle.\n Plein de ressources et cultivé, il est capable de vulgariser des savoirs informatiques de façon pertinente.\n Il a donné satisfaction en anglais et en informatique. Je regretterai de ne plus pouvoir travailler avec lui l’année prochaine.',
    },
    author: 'IAMSUDHA Glwadys',
    authorRole: { en: 'English teacher', fr: "Professeur d'anglais" },
    org: 'Lycée Les Eucalyptus',
    pdf: '/letters/lle-anglais.pdf',
  },
  {
    quote: {
      en: 'I must admit that we rarely take on an intern at this level of education, but I was pleasantly surprised by his knowledge, enthusiasm, and willingness to explore an environment that was new to him.\n First and foremost, he was able to adapt well to the CNRS work environment in which he was integrated. He worked independently at times, which is exactly what we look for in our field.\n David BEZIN also possesses personal qualities that allowed him to integrate seamlessly into our team and with the other staff members of the Regional Delegation.\n I wholeheartedly recommend David BEZIN for whatever career path he chooses to pursue.',
      fr: "Je dois reconnaître que nous prenons rarement un stagiaire de ce niveau d’étude, mais j’ai été agréablement surpris par son niveau de connaissance, son enthousiasme et sa volonté de découvrir un environnement inconnu pour lui.\n Il a su tout d'abord bien prendre en compte l'environnement de travail du CNRS dans lequel il était intégré. Il a été autonome dans certains moments, ce que nous cherchons dans notre milieu.\n David BEZIN a aussi des qualités humaines qui lui ont permis de s'intégrer dans notre équipe et avec les autres personnels de la Délégation Régionale.\n Je recommande sans réserve David BEZIN dans les évolutions qu'il veut mener.",
    },
    author: 'GERVASONI Eric',
    authorRole: { en: 'Head of Information Systems', fr: "Responsable des Systèmes d'Information" },
    org: 'Centre National de la Recherche Scientifique (C.N.R.S)',
    pdf: '/letters/cnrs.pdf',
  },
];
