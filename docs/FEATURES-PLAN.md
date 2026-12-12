# Feature plan: WFC demo, skill quests, GitHub, server HP

Decisions taken (12 Dec 2026):

- **WFC demo:** both the light "WFC Lab" and the full Bevy build.
- **Credits:** you ask the team for their OK; all 4 contributors are credited; nothing ships before that.
- **Skills:** a quest panel listing projects and experiences.
- **GitHub:** a heatmap plus curated repos (only `DaveYouOkay/Dsite` for now).
- **Status:** a "Server HP" bar in the footer plus a styled status page.
- **Bevy build:** attached as a GitHub Release asset.

Shared theme: **the site is a game world.** The hex tiles from WFC come back in the GitHub heatmap; the HUD, XP and quests carry the "LVL 4" player card further. Nothing moves unless the visitor asks: every animation is behind a button, and `prefers-reduced-motion` is respected.

---

## Feature 1: Harmonies WFC, live

### 1a. WFC Lab (inline, ~100 KB)

**What the visitor sees on `/projets/harmonie-wfc/`:** a pastel isometric island made of stacked hex tiles, and under it a small control desk:

| Control                  | Does                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 🎲 **Generate**          | New world, instantly                                                                                                                        |
| **Seed** field           | Same seed → same world. The URL updates to `?seed=4242`, so a recruiter can send "look at this island".                                     |
| **Size**                 | Radius 4–14 hexes, up to 5 levels high                                                                                                      |
| **Weights**              | One slider per tile (river, field, forest, city, rock): more rivers, denser cities…                                                         |
| ⏭ **Step** / ▶ **Watch** | Collapse one cell at a time, or play the solve (only when asked)                                                                            |
| **View**                 | _World_, _Entropy_ (heatmap of how undecided each cell is) or _Propagation_ (cells touched by the last step), to show the algorithm working |
| 📸 **Postcard**          | Download the island as a PNG with the seed stamped on it                                                                                    |

A HUD line shows: `1 284 cells · 412 steps · 0 contradictions · solved in 3.1 ms (WebAssembly)`.

**How it's built**

- `packages/wfc-core` is a Rust library with **no Bevy dependency**. It ports `src/wfc/v2` (cell, grid, solver, controller) and the `Hex` type, swaps Bevy's `Resource` derive for a plain struct, and uses a seeded RNG (`rand_pcg`) so seeds reproduce.
- Tests (`cargo test`):
  - every generated world respects the adjacency rules;
  - the same seed always gives the same world;
  - no panic over 1,000 random seeds.
- `packages/wfc-wasm` uses `wasm-bindgen` and exposes a small API, all as typed arrays with no JSON per frame:
  - `World.new(radius, height, seed, weights)`
  - `step() → {cell, propagated[]}`
  - `run()`
  - `tiles()`
  - `entropy()`
- `WfcLab.astro` (vanilla TypeScript) draws to a Canvas 2D in isometric projection, with prisms shaded light/medium/dark from the site palette. No WebGL, so it works everywhere, phones included.
- **Accessibility:** there's a text summary of the world ("Island 4242: 38% field, 3 rivers, 2 cities…"), every control works from the keyboard, and the canvas has a label.
- **Size budget:** under 150 KB of gzipped wasm. It loads only when the Lab scrolls into view, and runs nothing before the visitor clicks.

### 1b. Full 3D version (on demand, ~15–30 MB)

A **"Play the full 3D version"** button sits under the Lab. It shows the download size and says "desktop recommended", and loads the real Bevy game in the existing `GameEmbed` (nothing downloads before the click).

**How it's built**

- A manual workflow, `bevy-web.yml`, takes an `ref` input (a pinned commit of harmonies-wfc) and:
  1. checks out the repo and applies `infra/bevy-web/web.patch`: removes `bevy_dylib`, turns tracy off, adds the `getrandom` wasm backend, sets WebGL2 and binds the canvas to `#bevy`;
  2. builds with `--profile wasm-release --target wasm32-unknown-unknown`, then runs `wasm-bindgen` and `wasm-opt -Oz`;
  3. pre-compresses the output (`.gz`) and attaches it to a release `game-harmonies-wfc-<sha>` in this repo.
- The web Dockerfile downloads that release into `/games/harmonies-wfc/`, and nginx serves it with `gzip_static on`. Caddy then doesn't recompress 20 MB on every request.
- Assets that aren't ours are excluded: **no `harmonies-box.png`** (it's the Libellud board game's box art). The page says "inspired by the board game Harmonies".

### Credits (required before release)

The project page gets a "Team" block:

- MrSebi06, triuyen, Onsraa and you, each linking to their GitHub;
- a link to the original repo;
- one honest sentence on what _you_ did on the project.

The Lab's footer repeats the credit.

**Blocked on you:** the team's OK to port and publish the code. Ideally they also add a license to the repo, such as MIT.

---

## Feature 3: Skill quests

**What the visitor sees:** every skill chip becomes a button with a counter, like `Rust ×4`. Clicking it opens a **quest log** panel under the grid:

```
⚔️ RUST · 4 quests · first used 2024
├─ Projects   MinDream · SeenSpots · That's a quote · Harmonie WFC
└─ Experience  ESGI · Master VR & jeu vidéo (2024–2026)
```

- Experience entries also count, so **Nest.js, Next.js and Docker** point to ACENSI even with no public project.
- **Shareable link:** `/a-propos/#skill-rust` opens that panel directly.
- **Works without JS:** panels are rendered at build time and shown with `:target`; JS only improves focus and closing.
- **More links:** stack chips on project pages link to the matching skill panel too.
- **Analytics:** a `skill_open` event shows which skills recruiters look for.

**How it's built**

- `src/data/skills.ts` holds a canonical registry with `id`, label, group and **aliases**. For example, `postgresql` covers `Postgres` and `SQL / PostgreSQL`, and `nextjs` covers `Nextjs` and `Next.js`.
- Timeline items get a `skills: [...]` field.
- **Build-time check:** any project `stack` entry or timeline skill that isn't in the registry stops the build with a clear message, so typos can't slip in.
- Stack entries that aren't real skills (`Multiplayer`, `String Simulation`) are allowed as **topics**: they show as chips with no quest link.

---

## Feature 8: GitHub, heatmap and repos

**What the visitor sees (About page):**

- A **hex-tile contribution map** of the last 12 months (53 columns × 7 hexes), in 5 pastel intensities.
- Three stats beside it: `847 contributions · longest streak 23 days · most active on Tuesdays`.
- A **repo card** for `DaveYouOkay/Dsite`: description, a language bar, last push, stars, and a "this site's source" ribbon.

**How it's built**

- **Build-time only, nothing in the visitor's browser.** `src/lib/github.ts` calls:
  - GraphQL `contributionsCollection` for the heatmap;
  - REST for the repos listed in `profile.githubRepos`.
- **Token:**
  - A fine-grained GitHub token with no repository access is enough for public profile data. It is stored as the CI secret `GH_STATS_TOKEN`.
  - It reaches the Docker build as a **build secret** (`--mount=type=secret`), never as a build arg, so it can't leak into image layers.
- **It never breaks the build.** If there's no token (local dev) or the API fails, the build uses the committed snapshot `src/data/github-snapshot.json` and logs a warning.
- **Fresh data:** a daily scheduled rebuild (`cron: '17 4 * * *'`) in `deploy.yml` keeps the map current without commits. GitHub pauses scheduled workflows after 60 days without repo activity, so we'll mention it in the runbook.

**Blocked on you**

1. **Private contributions:** enable "Include private contributions on my profile" in GitHub settings, so your ACENSI and team work counts (as numbers only; repos stay hidden).
2. **Make `Dsite` public.** Before that, I run a one-off secret scan (`gitleaks`) on the full history and check that no `.env` was ever committed.
3. **Token:** create the `GH_STATS_TOKEN` token (I'll give exact steps).

---

## Feature 9: Server HP

**Footer HUD on every page**

```
SERVER HP ▰▰▰▰▰▰▰▰▰▱ 99.97 % · 30 j      → status
```

- **Colours:** green above 99.5%, peach above 98%, red below.
- **No JS:** it shows `SERVER HP · status →` (no fake numbers).
- **Loading:** fetched once, when the browser is idle.

**Status page, `/statut/` and `/en/status/`:**

- **Service rows:** website, contact API and analytics, each with its current state, response time and a **90-day uptime strip** (one bar per day, hover for the date).
- **Deploy info:** "Hosted on an OVH VPS · Docker · Caddy · deployed from commit `abc1234` (link) on 12 Dec". The commit is injected at build time (`GIT_SHA`).
- **Achievement:** a sticker such as 🏆 _"30 days without downtime"_, shown only when it's true.

**How it's built**

- In Kuma, create a **public status page** `portfolio` containing the 3 monitors (you do this, 2 minutes).
- In Caddy on `david-bezin.fr`, add `handle /status-data/*`, which forwards **only** the two read-only Kuma status-page endpoints. The responses are cached for 60 s.
  - Same origin, so the CSP stays strict (`connect-src 'self'`), there's no CORS, and the Kuma admin is never exposed through the main domain.
- **To verify while building:** Kuma 2.5's status-page JSON gives 24 h uptime directly; 30/90-day figures may need computing from heartbeats or Kuma's badge endpoints. If the 30-day figure isn't available, the bar shows 24 h and says so.

---

## Order of work

| #   | Step                                                              | Depends on                     | Size |
| --- | ----------------------------------------------------------------- | ------------------------------ | ---- |
| 1   | Skill registry + quest panel                                      | none                           | S    |
| 2   | Server HP: Caddy route, footer HUD, status page                   | Kuma status page (you)         | M    |
| 3   | GitHub: fetch + snapshot + hex heatmap + repo card, daily rebuild | token, Dsite public (you)      | M    |
| 4   | `wfc-core` + tests, `wfc-wasm`, WFC Lab UI, Rust in CI/Docker     | none to build; team OK to ship | L    |
| 5   | Bevy web patch + release workflow + "full 3D" button              | step 4, team OK                | L    |

Each step is one commit, verified locally with `pnpm check`, `pnpm test`, `cargo test` and a headless-browser check in light/dark at phone/desktop widths. Each is deployed separately.

**CI impact:** steps 4–5 add Rust to `ci.yml` (cached, about +1–2 min). The Bevy build only runs when you trigger it.

## Your to-do list

- [ ] Ask MrSebi06, triuyen and Onsraa for permission (and ideally a license on the repo).
- [ ] Kuma: create the public status page `portfolio` with the site, API and stats monitors.
- [ ] GitHub: enable private contributions on your profile, and create the stats token (steps will follow).
- [ ] Decide when to make `Dsite` public (after my secret scan).
- [ ] Write one sentence on what _you_ built in harmonies-wfc, for the credits.
