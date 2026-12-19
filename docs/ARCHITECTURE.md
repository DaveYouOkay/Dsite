# Architecture

How david-bezin.fr is built, deployed and run. For setup and day-to-day operations, see [RUNBOOK.md](RUNBOOK.md).

## Overview

| Area        | Choice                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------- |
| Site        | **Astro** (static output), TypeScript, Tailwind CSS v4, Markdown/MDX content, FR/EN          |
| API         | **Hono** on Node: contact form and live server status                                        |
| WebAssembly | Rust Wave Function Collapse solver (`crates/`) powering the WFC Lab on the Harmonie WFC page |
| Hosting     | OVH VPS (Debian), everything in **Docker**                                                   |
| Proxy, TLS  | **Caddy**: automatic Let's Encrypt, security headers, zstd/gzip                              |
| Analytics   | **Umami**, self-hosted and cookieless (no consent banner)                                    |
| Monitoring  | **Uptime Kuma**, shown on the site's status page; **Beszel** for server resources            |
| CI/CD       | GitHub Actions → GHCR images → SSH deploy                                                    |

## Repository

```
apps/web          Astro site
apps/api          Hono API
crates/           Rust WFC solver + its wasm-bindgen wrapper
infra/proxy       Shared Caddy stack, one file per site in sites/
infra/portfolio   Production stack for this site
infra/scripts     bootstrap-vps.sh · deploy.sh · rollback.sh
scripts/          build-wasm.sh
docs/             This file and the runbook
```

pnpm workspace monorepo, plus a Cargo workspace for the Rust crates.

## Site (`apps/web`)

- **Static output.** Pages ship no JavaScript by default; small scripts are added only where needed (theme toggle, project filter, game and video loaders, gallery viewer, contact form, WFC Lab).
- **Content collections** validated with Zod at build time: a typo in a project fails CI instead of breaking production.
  - Projects: one folder per project in `src/content/projects/<slug>/` with a shared `meta.yaml` and `fr.md` / `en.md` (see the README in that folder). `src/lib/content.ts` merges them.
  - Skills: `src/data/skills.ts` is the registry; project stacks must match a skill or a declared topic.
- **i18n:** French at `/`, English at `/en/`, `hreflang` alternates, one CV PDF per language.
- **SEO:** sitemap, canonical URLs, JSON-LD `Person`, RSS, and **share images generated at build time** (`src/lib/og.ts`: satori + sharp) at `/og/<lang>.png` and `/og/<lang>/<slug>.png`.
- **Heavy media on demand:** WebGL games, YouTube videos and the WFC Lab load only after a click or when scrolled into view.
- **Images:** Astro `<Image>` produces responsive WebP/AVIF.

## API (`apps/api`)

| Route               | Purpose                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| `POST /api/contact` | Zod validation, honeypot + time trap, per-IP rate limit, body size limit, SMTP |
| `GET /api/status`   | Reads the Uptime Kuma status page for the site's "server HP" view              |
| `GET /api/health`   | Container health check                                                         |

## Production

```
                    Internet  :80 / :443
                         │
                   ┌─────▼─────┐
                   │   caddy   │  auto HTTPS, security headers, compression
                   └─────┬─────┘
        docker network "proxy" (shared with future projects)
   ┌──────────┬──────────┼──────────────┐
┌──▼──┐   ┌───▼──┐   ┌───▼───┐     ┌────▼────┐
│ web │   │ api  │   │ umami │     │  kuma   │
│nginx│   │ hono │   └───┬───┘     └─────────┘
└─────┘   └──────┘       │ internal network
                     ┌───▼──────┐
                     │ postgres │◄── nightly backup
                     └──────────┘
```

| Host                     | Routes to                                      |
| ------------------------ | ---------------------------------------------- |
| `david-bezin.fr`         | `web`, `/api/*` → `api`, `/insights/*` → Umami |
| `www.david-bezin.fr`     | 301 → apex                                     |
| `stats.david-bezin.fr`   | Umami dashboard                                |
| `status.david-bezin.fr`  | Uptime Kuma status page                        |
| `monitor.david-bezin.fr` | Beszel server monitoring (CPU, RAM, disk)      |

- **Images:** multi-stage builds; `web` is static files on unprivileged nginx, `api` runs as non-root on Node Alpine.
- **Hardening:** read-only containers where possible, `no-new-privileges`, dropped capabilities, health checks, log rotation, pinned versions. Postgres is only on an internal network.
- **Multi-project:** Caddy has its own stack; each project is a compose stack joining the external `proxy` network and adds one file in `infra/proxy/sites/`.
- **Server:** SSH keys only, a dedicated deploy user, `ufw` (22/80/443), `fail2ban`, unattended security upgrades (`infra/scripts/bootstrap-vps.sh`).
- **Backups:** nightly archive of the Umami database, Kuma data and Beszel data, kept 7 days, with an optional off-site copy over SFTP.
- **Secrets** live in `.env` files on the server only; the repository holds `.env.example` templates.

## Delivery

```
push to main ──► ci.yml: format, astro check + tsc, API tests, build, Rust fmt/clippy/tests, wasm build
             ──► deploy.yml: build web + api images ──► GHCR (tagged with the commit SHA)
             ──► SSH to the VPS: sync infra/, docker compose pull && up -d
```

- Pull requests run CI only; they never get deployment secrets.
- Rollback: `infra/scripts/rollback.sh` redeploys the previous image tag.
- The playable Harmonie WFC build comes from the latest release of the [harmonies-wfc fork](https://github.com/DaveYouOkay/harmonies-wfc/tree/web); without it, the page hides the Play button.

## Analytics events

Umami tracks page views plus: `cv_download`, `project_open`, `project_link`, `game_play`, `trailer_play`, `contact_submit`, `social_click`, `lang_switch`, `theme_toggle`.

## Design system: "Pastel Bold"

- Bold, game-UI-inspired layout: big display type, chunky outlines, hard offset "sticker" shadows, soft pastel fills. **No animation**: hover and focus states change instantly.
- **Tokens** (colors, fonts) are CSS variables at the top of `apps/web/src/styles/global.css`, with a light and a dark theme. Pastels are backgrounds, never text, so pairings meet WCAG AA.
- **Fonts**, all self-hosted through `@fontsource`: Bricolage Grotesque (display), Figtree (body), Fraunces (italic accents), JetBrains Mono (chips and HUD labels).
- **Theme:** follows the system, remembers a manual choice, and is applied before first paint (no flash).
