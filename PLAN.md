# david-bezin.fr — Portfolio v2: Architecture & Design Plan

> Status: **draft for review** (2026-12-10). Nothing is scaffolded yet.

## 0. TL;DR

| Area               | Decision                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| Goal               | Recruiter-facing portfolio: show skills fast, get the CV downloaded, prove full-stack + game-dev range |
| Frontend           | **Astro** (static output) + TypeScript + Tailwind CSS v4, MDX content collections, FR/EN i18n          |
| "Show-off" backend | Small **Hono** (Node/TS) API: contact form (validation, rate-limit, honeypot, SMTP)                    |
| Content workflow   | Edit Markdown/MDX in Git → `git push` → GitHub Actions → live in ~3 min                                |
| Hosting            | ⚠️ **Needs an OVH VPS** for Docker (see §5 — your current plan is shared hosting)                      |
| Proxy / TLS        | **Caddy** (automatic Let's Encrypt), shared `proxy` network ready for future projects                  |
| Analytics          | **Umami** self-hosted, cookieless → no consent banner, custom events                                   |
| Ops                | Uptime Kuma, nightly backups, hardened VPS                                                             |
| Look               | Bold & creative, pastel pink + purple, light/dark, **zero animation**                                  |

---

## 1. Brand & Content Strategy

**Audience:** recruiters (30-second skim) and tech leads (2–5 minute deep dive).
**Positioning line (draft):** _"Full-stack & game developer — 3 years shipping web apps in apprenticeship, building VR & game engines at school."_

Each page answers a recruiter question:

| Page                        | Question it answers                | Key content                                                                                                         |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/` Home                    | "Who is this, and are they a fit?" | Hero + positioning, 3 featured projects, skills grid, big **Download CV** button, availability badge                |
| `/projets` · `/en/projects` | "What has he built?"               | Filterable grid: Web · Game · VR · Tools                                                                            |
| `/projets/[slug]`           | "How does he think?" (tech leads)  | Case study: context, role, stack, challenges, results, screenshots/video, links, **playable WebGL build** for games |
| `/a-propos` · `/en/about`   | "What's his background?"           | Bio, timeline (apprenticeship + VR/game engineering degree), soft skills                                            |
| `/contact`                  | "How do I reach him?"              | Form + email + LinkedIn/GitHub/itch.io                                                                              |
| `/blog`                     | (low priority)                     | Built in but **hidden from the nav until the first post**                                                           |
| `/cv`                       | —                                  | Redirects to the CV PDF for the current language (tracked event)                                                    |

**i18n:** French at `/`, English at `/en/`, with `hreflang` tags, a language switcher, and one CV PDF per language.

**Game-dev differentiator:** project pages can embed Unity/Godot WebGL builds. They load only when the visitor clicks "▶ Play", so the page stays fast. Few web portfolios can do this.

---

## 2. Tech Stack

### Frontend: Astro

- Ships **0 KB of JS by default**, giving a Lighthouse score of about 100 and strong SEO, which suits a content site.
- **Content collections** with Zod schemas: a typo in a project's frontmatter fails the build instead of breaking production.
- **Islands** (a Preact component, hydrated only where needed): theme toggle, project filter, WebGL game loader, contact form.
- **Tailwind CSS v4** with design tokens as CSS variables (see §7).
- Fonts are self-hosted through `@fontsource`. Loading Google Fonts from their CDN raises GDPR concerns in the EU.

### Backend: `api` service (Hono on Node, TypeScript)

- `POST /api/contact`: Zod validation, honeypot plus time-trap anti-spam, IP rate-limit, mail sent over SMTP (the OVH mailbox included with your hosting/domain works).
- `GET /api/health`, used by uptime checks.
- About 100 lines of clean code, which recruiters can read on GitHub as proof of backend skills.
- **Optional later:** `GET /api/github` (cached pinned repos and contribution stats) to show live activity on the home page.

### SEO kit

`@astrojs/sitemap`, canonical + `hreflang`, Open Graph/Twitter cards with **build-time generated OG images** (one per project), JSON-LD `Person` + `CreativeWork`, `robots.txt`, RSS for the blog, semantic HTML, WCAG AA contrast.

### Content model (`src/content/projects/*.mdx`)

```yaml
title: 'VR Escape Room'
lang: fr
summary: 'Unity VR game built in a team of 4…'
category: [game, vr]
stack: [Unity, C#, OpenXR]
role: 'Gameplay & interaction programmer'
date: 2025-06
featured: true
cover: ./cover.png
links: { github: '...', demo: '...', itch: '...' }
webgl: /games/vr-escape/index.html # optional playable build
```

Skills, timeline and social links live in typed `src/data/*.ts` or `.yaml` files.

---

## 3. Editing & Deployment Workflow

```
edit .mdx / drop images ──► git push main ──► GitHub Actions
   ├─ lint + typecheck + astro check + build (fails on bad content)
   ├─ build images: web, api  ──► push to GHCR (free for public repos)
   └─ SSH to VPS ──► docker compose pull && docker compose up -d
                     (healthcheck; previous image tag kept for rollback)
```

- Local: `docker compose -f compose.dev.yml up` or `pnpm dev`.
- Branch protection plus a PR check workflow (build only, no deploy).
- Rollback: `IMAGE_TAG=<previous-sha> docker compose up -d`.
- Since you'll rarely blog, no CMS UI is needed. Decap/Keystatic can be added later without changing the architecture.

---

## 4. Production Docker Architecture

```
                    Internet  :80 / :443
                         │
                   ┌─────▼─────┐   auto HTTPS (Let's Encrypt), HTTP/3,
                   │   caddy   │   gzip/zstd, security headers, www→apex
                   └─────┬─────┘
        docker network "proxy" (external, shared with future projects)
   ┌──────────┬──────────┼──────────────┬───────────────┐
   │          │          │              │               │
┌──▼──┐   ┌───▼──┐   ┌───▼───┐     ┌────▼─────┐   (future project
│ web │   │ api  │   │ umami │     │ uptime-  │    stacks join the
│nginx│   │ hono │   └───┬───┘     │  kuma    │    same network)
│static│  └──────┘       │ internal net
└─────┘              ┌───▼──────┐
                     │ postgres │◄── backup (nightly pg_dump + volumes)
                     └──────────┘
```

| Host                    | Routes to                                    |
| ----------------------- | -------------------------------------------- |
| `david-bezin.fr`        | `web` (static), `/api/*` → `api`             |
| `www.david-bezin.fr`    | 301 → apex                                   |
| `stats.david-bezin.fr`  | `umami`                                      |
| `status.david-bezin.fr` | `uptime-kuma` (optionally behind basic-auth) |

**Images and hardening**

- `web`: multi-stage build (`node:lts-alpine` build → `nginxinc/nginx-unprivileged:alpine`), immutable cache headers on hashed assets.
- `api`: multi-stage build, `node:lts-alpine`, runs as non-root.
- All containers: `read_only: true` where possible, `no-new-privileges`, dropped capabilities, healthchecks, `restart: unless-stopped`, log rotation, pinned image versions.
- Postgres is only on an `internal` network and is never exposed.
- Secrets live in `.env` on the server (`.env.example` is committed, the real `.env` never is).

**Multi-project ready:** Caddy runs in its own `infra/proxy` stack. Each project, this portfolio included, is a separate compose stack that joins the external `proxy` network. Adding a project takes one new Caddy site block.

**VPS hardening:** SSH keys only, a dedicated deploy user, `ufw` (22/80/443), `fail2ban`, `unattended-upgrades`.

**Backups:** a nightly `pg_dump` plus `offen/docker-volume-backup`, kept 7 days locally. The off-site copy goes over SFTP to your **existing OVH 100 GB hosting space**, so the plan you already pay for gets reused at no extra cost.

**Repo layout**

```
Dsite/
├─ apps/
│  ├─ web/            # Astro site
│  └─ api/            # Hono contact API
├─ infra/
│  ├─ proxy/          # caddy compose + Caddyfile (shared)
│  ├─ portfolio/      # compose.yml (web, api, umami, postgres, kuma, backup)
│  └─ scripts/        # server bootstrap, backup, rollback
├─ compose.dev.yml
├─ .github/workflows/ # ci.yml (PR), deploy.yml (main)
└─ docs/              # runbook: deploy, rollback, restore, add a project
```

pnpm workspace monorepo.

---

## 5. Hosting: ⚠️ decision needed

"Web hosting 100 GB, **cluster123**" is OVH **shared hosting** (PHP/MySQL/FTP). Shared hosting **cannot run Docker** or long-running Node processes. There are two paths:

> **Decision (2026-12-10): Path A.** OVH **VPS-2** (4 vCore / 8 GB / 75 GB NVMe), datacenter in the **EU**: France was sold out for VPS-2, so the order is Germany (Frankfurt) > Poland/Italy, never Asia-Pacific. Fallback: VPS-3 in Gravelines, **Debian 13**, Automated Backup option on.

### Path A (recommended): add a small OVH VPS

- An OVH **VPS** entry-tier plan (historically about €4–7/month; check the current price) with Debian 12/13 and Docker.
- Covers all of requirement #3: production Docker, self-hosted analytics, the API, and room for your future projects.
- Keep the shared hosting for email and off-site backups, or drop it at renewal (keep the **domain** either way).

### Path B (€0 extra): stay on shared hosting

- GitHub Actions builds the static site and deploys it over SFTP/rsync to the shared hosting.
- The contact form becomes a small PHP endpoint, since the shared plan runs PHP.
- Analytics: **Matomo** on the shared plan (PHP/MySQL, cookieless mode) or Umami Cloud's free tier.
- Docker would be used only for local development. Requirement #3 would not be met in production, and the setup doesn't scale to future projects.

**Cloudflare:** I recommend **not** adding it for now. OVH DNS plus Caddy's automatic TLS on a static site is already fast for a French audience, and it means one less moving part. It can be added later in front for DDoS protection or caching without changing anything.

---

## 6. Analytics (Umami, self-hosted)

- Cookieless, no personal data stored, **no consent banner needed** (compatible with CNIL guidance for audience measurement). The privacy page states this.
- The ~2 KB script is served from your own domain (proxied path), so ad blockers block it less.
- **Dashboard only.** Umami's built-in monthly view covers it; a public read-only share link is optional.

**Tracked events (recruiter funnel):**

| Event                         | Properties                        | Why                             |
| ----------------------------- | --------------------------------- | ------------------------------- |
| `cv_download`                 | `lang`, `source_page`             | Main conversion                 |
| `project_open`                | `slug`, `category`                | Which projects attract interest |
| `project_link`                | `slug`, `type` (github/demo/itch) | Depth of interest               |
| `game_play`                   | `slug`                            | Value of the WebGL embeds       |
| `contact_submit`              | `success`                         | Second conversion               |
| `social_click`                | `network`                         | LinkedIn vs GitHub              |
| `lang_switch`, `theme_toggle` | —                                 | UX insight                      |

**Tip:** put UTM-tagged links on your CV, LinkedIn and job applications (`?utm_source=cv`, `?utm_source=linkedin`, `?utm_campaign=company-x`) to see which channel brings recruiters.

Monthly visitors, sources, pages, countries and devices are all available out of the box.

---

## 7. Visual Design System: "Pastel Bold"

**Concept:** bold, playful, _game-UI-inspired_ layout. Big display type, chunky outlines, hard offset shadows (neo-brutalist "sticker" cards), and a bento grid for skills and projects, all filled with soft pastels. **No animation**: the energy comes from type, color and composition. Interaction states such as hover and focus change instantly, with no transitions.

### Color tokens

| Token                  | Light     | Dark      | Use                      |
| ---------------------- | --------- | --------- | ------------------------ |
| `--bg`                 | `#FFF6FB` | `#160E22` | page                     |
| `--surface`            | `#FFFFFF` | `#22163A` | cards                    |
| `--pink`               | `#F9C6E0` | `#F5A3CF` | fills, tags              |
| `--lilac`              | `#D9CCFF` | `#B9A4FF` | fills, sections          |
| `--peach` _(accent 3)_ | `#FFE0CC` | `#FFC9A8` | sparing highlights       |
| `--ink`                | `#2A1240` | `#F7EEFF` | text, outlines, shadows  |
| `--muted`              | `#6B5A80` | `#BDB0D4` | secondary text           |
| `--accent`             | `#C2187A` | `#FF8FCB` | links, CTA (AA contrast) |
| `--accent-2`           | `#6D3BE0` | `#A98BFF` | secondary CTA            |

Rule: **pastels are backgrounds, never text.** Text and outlines always use `--ink` or `--accent`, so every pairing meets WCAG AA.

### Typography

- Display: **Bricolage Grotesque** (bold, characterful, variable font).
- Body: **Inter**.
- Accents: **JetBrains Mono** for tags, stack chips and "game HUD" labels (e.g. `LVL 3 · APPRENTICE`).

All three are open-source fonts and self-hosted.

### Signature elements

- **Cards:** 2–3 px `--ink` border, `6px 6px 0 var(--ink)` hard shadow, pastel fill, rounded 16 px.
- **"Player card" hero:** name, title and a stats block (`Web ▰▰▰▰▱`, `Game ▰▰▰▱▱`, `VR ▰▰▰▱▱`) that nods to game dev without being gimmicky.
- **Stack chips** in mono font, color-coded by category (web = pink, game = lilac, tools = peach).
- **Static decorative blobs and grain** in the background: SVG, no motion.
- **Theme toggle:** follows the system by default, remembers a manual override, and loads without a flash (an inline script sets the theme before first paint).

### Responsive

Mobile-first. The bento grid shrinks from 4 columns to 2 to 1. The sticky header collapses to a menu. Touch targets are at least 44 px.

---

## 8. Quality Targets

- Lighthouse: 100 SEO / ≥ 95 Performance / 100 Accessibility / 100 Best Practices.
- LCP < 1.5 s on 4G. Home page JS < 15 KB (only the theme toggle).
- Images: Astro `<Image>` producing AVIF/WebP with responsive `srcset`.
- CI gates: `astro check`, ESLint, Prettier, a Playwright smoke test (pages render, CV link works, contact form validates), and a Lighthouse CI budget.

---

## 9. Paid suggestions (you decide)

| Item                                                    | Cost     | Value                                                               |
| ------------------------------------------------------- | -------- | ------------------------------------------------------------------- |
| **OVH VPS** (entry tier)                                | ~€4–7/mo | **Needed for Path A** (Docker in production)                        |
| OVH Object Storage for backups                          | cents/mo | Only if you drop the shared hosting                                 |
| Custom email (already included with OVH hosting/domain) | €0       | `contact@david-bezin.fr` looks more professional than Gmail on a CV |

Everything else is free and open source.

---

## 10. Implementation Roadmap (after approval)

1. **Scaffold:** monorepo, Astro + Tailwind + design tokens, layouts, i18n, theme toggle.
2. **Content:** content schemas, pages, 2–3 sample projects, CV slots, SEO kit, OG images.
3. **API:** Hono contact service and the form island.
4. **Docker:** Dockerfiles, `compose.dev.yml`, production stacks (`proxy`, `portfolio`), Caddyfile.
5. **CI/CD:** GitHub Actions (CI + deploy), GHCR, rollback script.
6. **Analytics and ops:** Umami + events, Uptime Kuma, backups, VPS bootstrap script, runbook.
7. **Launch:** DNS cutover, Google Search Console + sitemap, Lighthouse audit.

**Inputs I'll need from you during the build:** CV PDFs (FR/EN), a photo or avatar (optional), 3–6 projects (text, screenshots, links, WebGL builds if any), and your LinkedIn/GitHub/itch.io URLs.
