export const languages = { fr: 'Français', en: 'English' } as const;
export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];
export const otherLang = (lang: Lang): Lang => (lang === 'fr' ? 'en' : 'fr');

/** Localized URL for each page. FR is the default language (no prefix). */
export const routes = {
  home: { fr: '/', en: '/en/' },
  projects: { fr: '/projets/', en: '/en/projects/' },
  about: { fr: '/a-propos/', en: '/en/about/' },
  contact: { fr: '/contact/', en: '/en/contact/' },
  blog: { fr: '/blog/', en: '/en/blog/' },
  legal: { fr: '/mentions-legales/', en: '/en/legal/' },
} as const satisfies Record<string, Record<Lang, string>>;
export type RouteKey = keyof typeof routes;

export const alternatesFor = (key: RouteKey) => routes[key];
export const projectPath = (lang: Lang, slug: string) => `${routes.projects[lang]}${slug}/`;
export const blogPath = (lang: Lang, slug: string) => `${routes.blog[lang]}${slug}/`;
export const cvPath = (lang: Lang) => `/cv/david-bezin-cv-${lang}.pdf`;

const fr = {
  'meta.home':
    'Portfolio de David Bezin, développeur full-stack et jeu vidéo : projets web, jeux et réalité virtuelle.',
  'nav.home': 'Accueil',
  'nav.projects': 'Projets',
  'nav.about': 'À propos',
  'nav.contact': 'Contact',
  'nav.blog': 'Blog',
  'nav.menu': 'Menu',
  'nav.skip': 'Aller au contenu',
  'theme.toggle': 'Changer de thème',
  'lang.switch': 'Switch to English',
  'hero.hello': 'Salut, moi c’est',
  'cta.cv': 'Télécharger mon CV',
  'cta.projects': 'Voir mes projets',
  'cta.contact': 'Me contacter',
  'home.featured': 'Projets à la une',
  'home.allProjects': 'Tous les projets →',
  'home.skills': 'Compétences',
  'home.ctaTitle': 'Un poste à pourvoir ? Parlons-en.',
  'home.ctaText': 'Je réponds en général sous 48 h.',
  'projects.title': 'Projets',
  'projects.intro':
    'Applications web, jeux et expériences VR : ce que j’ai construit en entreprise et en école.',
  'filter.label': 'Filtrer par catégorie',
  'filter.all': 'Tous',
  'cat.web': 'Web',
  'cat.game': 'Jeu',
  'cat.vr': 'VR',
  'cat.tool': 'Outil',
  'cat.application': 'Application',
  'project.ongoing': 'En développement',
  'project.role': 'Rôle',
  'project.stack': 'Stack',
  'project.date': 'Date',
  'project.links': 'Liens',
  'project.play': 'Jouer',
  'project.playHint': 'Le jeu se charge uniquement si vous cliquez (quelques Mo).',
  'project.back': '← Tous les projets',
  'project.view': 'Voir le projet',
  'about.title': 'À propos',
  'about.timeline': 'Parcours',
  'contact.title': 'Contact',
  'contact.intro': 'Une offre, une question, un projet ? Écrivez-moi.',
  'contact.direct': 'Ou directement',
  'form.name': 'Nom',
  'form.email': 'Email',
  'form.message': 'Message',
  'form.send': 'Envoyer',
  'form.sending': 'Envoi…',
  'form.success': 'Merci ! Votre message est bien parti, je vous réponds vite.',
  'form.error': 'Oups, l’envoi a échoué. Vérifiez les champs ou écrivez-moi directement par email.',
  'form.rateLimited': 'Trop de messages envoyés. Réessayez dans quelques minutes.',
  'form.privacy': 'Vos données servent uniquement à vous répondre et ne sont pas stockées.',
  'blog.title': 'Blog',
  'blog.intro': 'Notes techniques et retours d’expérience.',
  'blog.empty': 'Aucun article pour le moment.',
  'legal.title': 'Mentions légales & confidentialité',
  'footer.legal': 'Mentions légales',
  'footer.noCookies': 'Auto-hébergé · sans cookies',
  'footer.source': 'Code source',
  'notFound.title': 'Page introuvable',
} as const;

type Dict = Record<keyof typeof fr, string>;

const en: Dict = {
  'meta.home':
    'Portfolio of David Bezin, full-stack and game developer: web apps, games and virtual reality.',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.about': 'About',
  'nav.contact': 'Contact',
  'nav.blog': 'Blog',
  'nav.menu': 'Menu',
  'nav.skip': 'Skip to content',
  'theme.toggle': 'Toggle theme',
  'lang.switch': 'Passer en français',
  'hero.hello': 'Hi, I’m',
  'cta.cv': 'Download my CV',
  'cta.projects': 'See my projects',
  'cta.contact': 'Get in touch',
  'home.featured': 'Featured projects',
  'home.allProjects': 'All projects →',
  'home.skills': 'Skills',
  'home.ctaTitle': 'Hiring? Let’s talk.',
  'home.ctaText': 'I usually reply within 48 hours.',
  'projects.title': 'Projects',
  'projects.intro': 'Web apps, games and VR experiences, built at work and at school.',
  'filter.label': 'Filter by category',
  'filter.all': 'All',
  'cat.web': 'Web',
  'cat.game': 'Game',
  'cat.vr': 'VR',
  'cat.tool': 'Tool',
  'cat.application': 'Application',
  'project.ongoing': 'In development',
  'project.role': 'Role',
  'project.stack': 'Stack',
  'project.date': 'Date',
  'project.links': 'Links',
  'project.play': 'Play',
  'project.playHint': 'The game only loads when you click (a few MB).',
  'project.back': '← All projects',
  'project.view': 'View project',
  'about.title': 'About',
  'about.timeline': 'Journey',
  'contact.title': 'Contact',
  'contact.intro': 'A job offer, a question, a project? Drop me a line.',
  'contact.direct': 'Or directly',
  'form.name': 'Name',
  'form.email': 'Email',
  'form.message': 'Message',
  'form.send': 'Send',
  'form.sending': 'Sending…',
  'form.success': 'Thanks! Your message is on its way, I’ll get back to you soon.',
  'form.error': 'Oops, sending failed. Check the fields or email me directly.',
  'form.rateLimited': 'Too many messages. Please try again in a few minutes.',
  'form.privacy': 'Your data is only used to reply to you and is not stored.',
  'blog.title': 'Blog',
  'blog.intro': 'Technical notes and lessons learned.',
  'blog.empty': 'No posts yet.',
  'legal.title': 'Legal notice & privacy',
  'footer.legal': 'Legal notice',
  'footer.noCookies': 'Self-hosted · no cookies',
  'footer.source': 'Source code',
  'notFound.title': 'Page not found',
};

const dictionaries: Record<Lang, Dict> = { fr, en };

export function useTranslations(lang: Lang) {
  return (key: keyof Dict) => dictionaries[lang][key];
}

export const dateFormat = (lang: Lang, date: Date) =>
  date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { year: 'numeric', month: 'long' });
