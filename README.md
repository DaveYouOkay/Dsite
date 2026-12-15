# david-bezin.fr

My portfolio: a static **Astro** site, a small **Hono** contact API, and a production **Docker** stack (Caddy, Umami analytics, Uptime Kuma, backups) on an OVH VPS.

```
apps/web     Astro site (FR/EN), Tailwind v4, MDX content
apps/api     Hono contact API (validation, honeypot, rate limit, SMTP)
infra/proxy  Shared Caddy reverse proxy (auto HTTPS), one file per site in sites/
infra/portfolio  Production compose stack for this site
infra/scripts    bootstrap-vps.sh · deploy.sh · rollback.sh
docs/ARCHITECTURE.md  How it's built, deployed and run
docs/RUNBOOK.md  Server setup, deploys, rollbacks, restores
```

## Develop

Requires Node 22.12+ (24 recommended, see `.nvmrc`) and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev          # site on http://localhost:4321, API on :8787 (proxied at /api)
pnpm check        # astro check + tsc
pnpm test         # API tests
pnpm build
```

The WFC Lab (on the Harmonie WFC project page) runs a Rust solver compiled to WebAssembly (`crates/`). Without it the site still builds and the Lab says it's unavailable. To build it (Rust + `wasm32-unknown-unknown` target + `wasm-bindgen-cli` 0.2.130):

```bash
pnpm wasm                         # → apps/web/src/wasm/wfc/ (git-ignored)
cargo test -p wfc-core --release  # solver tests
```

The full 3D game on the same page is built in the [harmonies-wfc fork](https://github.com/DaveYouOkay/harmonies-wfc/tree/web) and downloaded at deploy time. Without it, the page hides the Play button.

To test the production images locally with Docker: `docker compose -f compose.dev.yml up --build` → http://localhost:8080.

## Edit content

Everything is Markdown + TypeScript. Commit and push to `main`, and the site deploys in about 3 minutes.

| What                                                    | Where                                                                                                              |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Name, bio, socials, skills, timeline, player-card stats | `apps/web/src/data/profile.ts`                                                                                     |
| Projects                                                | `apps/web/src/content/projects/<slug>/`: `meta.yaml` + `fr.md` / `en.md` (see the README there)                    |
| Blog posts                                              | `apps/web/src/content/blog/{fr,en}/<slug>.md`. The Blog menu link appears after the first published post           |
| CV PDFs                                                 | `apps/web/public/cv/david-bezin-cv-fr.pdf` and `david-bezin-cv-en.pdf`                                             |
| Playable WebGL builds                                   | `apps/web/public/games/<slug>/index.html`, then add `webgl: /games/<slug>/index.html` to the project's `meta.yaml` |
| UI text (buttons, labels)                               | `apps/web/src/i18n/ui.ts`                                                                                          |
| Colors and fonts                                        | `apps/web/src/styles/global.css` (tokens at the top)                                                               |

Project data is validated at build time (`src/content.config.ts`): a missing field fails CI instead of breaking production. Images placed in a project's folder (`cover: ./cover.png`, `gallery:`) are optimized automatically to AVIF/WebP.

Use `draft: true` (in a project's `fr.md`/`en.md`, or a post) to keep it visible only in `pnpm dev`.

## Analytics events

Umami (cookieless, self-hosted) tracks pageviews plus these events: `cv_download`, `project_open`, `project_link`, `game_play`, `trailer_play`, `contact_submit`, `social_click`, `lang_switch`, `theme_toggle`. Add UTM tags to links you share (`?utm_source=linkedin`) to see where recruiters come from.

## Deploy

Push to `main` → CI (format, typecheck, tests, build) → images pushed to GHCR → SSH deploy to the VPS. Setup and operations: **[docs/RUNBOOK.md](docs/RUNBOOK.md)**.

## License

The source code is under the [MIT license](LICENSE). My personal content (texts, CV, avatar, illustrations and project images) is not: it stays all rights reserved. The [LICENSE](LICENSE) file lists exactly what that covers.
