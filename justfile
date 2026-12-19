# Dsite task runner. `just` lists every recipe.
# Server recipes read VPS from the environment or a git-ignored .env: VPS=<ip or ssh alias>

set dotenv-load := true
set shell := ["bash", "-euo", "pipefail", "-c"]

vps := env("VPS", "")
remote := "/opt/dsite/infra"
game_url := "https://github.com/DaveYouOkay/harmonies-wfc/releases/latest/download/harmonie-wfc-web.tar.gz"

[private]
default:
    @just --list --unsorted

# ─── Setup ──────────────────────────────────────────────────────────────

# Install JS dependencies (frozen lockfile, like CI)
[group('setup')]
install:
    pnpm install --frozen-lockfile

# Install the Rust target and wasm-bindgen-cli the WFC Lab needs
[group('setup')]
setup-rust:
    rustup target add wasm32-unknown-unknown
    rustup component add rustfmt clippy
    cargo install wasm-bindgen-cli --version 0.2.130 --locked

# Chromium for the browser tests (just e2e)
[group('setup')]
setup-e2e:
    pnpm --filter @dsite/web exec playwright install --only-shell chromium

# Everything a fresh clone needs: deps, wasm, the 3D game build and the test browser
[group('setup')]
bootstrap: install wasm game setup-e2e

# ─── Develop ────────────────────────────────────────────────────────────

# Site on :4321 and API on :8787, with hot reload
[group('dev')]
dev:
    pnpm dev

# Site only
[group('dev')]
dev-web:
    pnpm --filter @dsite/web dev

# API only
[group('dev')]
dev-api:
    pnpm --filter @dsite/api dev

# Build the site and serve the production output on :4321
[group('dev')]
preview: build-web
    pnpm --filter @dsite/web preview

# Build the WFC Lab's WebAssembly module
[group('dev')]
wasm:
    bash scripts/build-wasm.sh

# Download the latest 3D game build into public/games (what deploy.yml does)
[group('dev')]
game:
    tmp="$(mktemp)"; trap 'rm -f "$tmp"' EXIT; \
    curl -fsSL --retry 3 -o "$tmp" "{{ game_url }}"; \
    mkdir -p apps/web/public/games; \
    tar -xzf "$tmp" -C apps/web/public/games; \
    echo "✓ game → apps/web/public/games/"

# ─── Quality ────────────────────────────────────────────────────────────

# Format JS/Astro/MD and Rust
[group('quality')]
fmt:
    pnpm format
    cargo fmt

# Check formatting without writing
[group('quality')]
fmt-check:
    pnpm format:check
    cargo fmt --check

# astro check + tsc
[group('quality')]
check:
    pnpm check

# Clippy on the WFC crates, warnings as errors
[group('quality')]
lint-rust:
    cargo clippy -p wfc-core -p wfc-wasm --release --all-targets -- -D warnings

# API tests (vitest)
[group('quality')]
test:
    pnpm test

# API tests in watch mode
[group('quality')]
test-watch:
    pnpm --filter @dsite/api exec vitest

# Solver tests
[group('quality')]
test-rust:
    cargo test -p wfc-core --release

# Phone layouts + axe on the built site (needs `just build` first): just e2e [playwright args]
[group('quality')]
e2e *args:
    pnpm --filter @dsite/web test:e2e {{ args }}

# Run the same checks as CI, before you push
[group('quality')]
ci: fmt-check check test build e2e lint-rust test-rust wasm

# ─── Build ──────────────────────────────────────────────────────────────

# Build everything (site + API)
[group('build')]
build:
    ASTRO_TELEMETRY_DISABLED=1 pnpm build

[private]
build-web:
    ASTRO_TELEMETRY_DISABLED=1 pnpm --filter @dsite/web build

# Production images locally on :8080 (add `analytics` for Umami on :3000)
[group('build')]
docker profile="":
    docker compose -f compose.dev.yml {{ if profile != "" { "--profile " + profile } else { "" } }} up --build

# Stop the local Docker stack
[group('build')]
docker-down:
    docker compose -f compose.dev.yml --profile analytics down

# Remove build output and caches (keeps node_modules)
[group('build')]
clean:
    rm -rf apps/web/dist apps/web/.astro apps/api/dist apps/web/src/wasm
    cargo clean

# ─── Content ────────────────────────────────────────────────────────────

# Scaffold a project folder: just new-project my-slug
[group('content')]
new-project slug:
    dir="apps/web/src/content/projects/{{ slug }}"; \
    [[ ! -e "$dir" ]] || { echo "✗ $dir already exists" >&2; exit 1; }; \
    mkdir -p "$dir"; \
    printf '%s\n' "category: [web]" "stack: [TypeScript] # names from src/data/skills.ts" "role: personal" "date: $(date +%Y-%m)" "order: 100" > "$dir/meta.yaml"; \
    for lang in fr en; do \
      printf '%s\n' "---" "title: '{{ slug }}'" "summary: 'TODO'" "draft: true" "---" "" "## TODO" > "$dir/$lang.md"; \
    done; \
    echo "✓ $dir (draft: set draft: false in fr.md/en.md to publish)"

# Scaffold a blog post: just new-post my-slug [fr|en]
[group('content')]
new-post slug lang="fr":
    f="apps/web/src/content/blog/{{ lang }}/{{ slug }}.md"; \
    [[ ! -e "$f" ]] || { echo "✗ $f already exists" >&2; exit 1; }; \
    mkdir -p "$(dirname "$f")"; \
    printf '%s\n' "---" "title: '{{ slug }}'" "description: 'TODO'" "date: $(date +%F)" "draft: true" "---" "" > "$f"; \
    echo "✓ $f"

# ─── Production (needs VPS) ─────────────────────────────────────────────

[private]
need-vps:
    @[[ -n "{{ vps }}" ]] || { echo "✗ set VPS=<ip or ssh alias> (env or .env)" >&2; exit 1; }

# Open a shell on the VPS as the deploy user
[group('prod')]
ssh: need-vps
    ssh deploy@{{ vps }}

# Container status on the VPS
[group('prod')]
status: need-vps
    ssh deploy@{{ vps }} 'cd {{ remote }}/portfolio && cat .image.env && docker compose --env-file .env --env-file .image.env ps'

# Follow production logs: just logs [web|api|umami|kuma|...]
[group('prod')]
logs service="": need-vps
    ssh -t deploy@{{ vps }} 'cd {{ remote }}/portfolio && docker compose --env-file .env --env-file .image.env logs -f --tail 100 {{ service }}'

# Roll back to the previous deploy, or to a given commit SHA
[group('prod')]
rollback sha="": need-vps
    ssh deploy@{{ vps }} '{{ remote }}/scripts/rollback.sh {{ sha }}'

# Run a backup now on the VPS
[group('prod')]
backup: need-vps
    ssh deploy@{{ vps }} 'cd {{ remote }}/portfolio && docker compose --env-file .env --env-file .image.env exec backup backup'

# Copy the VPS backups to ./backups (git-ignored)
[group('prod')]
backup-pull: need-vps
    mkdir -p backups
    rsync -av deploy@{{ vps }}:{{ remote }}/portfolio/backups/ backups/

# Trigger the Deploy workflow on GitHub without a new commit
[group('prod')]
redeploy:
    gh workflow run deploy.yml --ref main
    @echo "▸ follow with: gh run watch"

# Check that the live site and API answer
[group('prod')]
smoke url="https://david-bezin.fr":
    curl -fsS -o /dev/null -w "site  %{http_code}  %{time_total}s\n" "{{ url }}/"
    curl -fsS -o /dev/null -w "en    %{http_code}  %{time_total}s\n" "{{ url }}/en/"
    curl -sS -o /dev/null -w "api   %{http_code}  %{time_total}s\n" "{{ url }}/api/health"
