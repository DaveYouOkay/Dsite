# syntax=docker/dockerfile:1
# Build context: repository root  →  docker build -f apps/web/Dockerfile .

# ── 1. WFC Lab: Rust → WebAssembly ──────────────────────────────────────────
FROM rust:1.97 AS wasm
# wasm-bindgen-cli must match the wasm-bindgen crate version (crates/wfc-wasm/Cargo.toml).
RUN rustup target add wasm32-unknown-unknown \
 && cargo install wasm-bindgen-cli --version 0.2.130 --locked
WORKDIR /repo
COPY Cargo.toml Cargo.lock ./
COPY crates crates
COPY scripts/build-wasm.sh scripts/
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/repo/target \
    ./scripts/build-wasm.sh

# ── 2. Build the static site ────────────────────────────────────────────────
FROM node:24-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @dsite/web...
COPY apps/web apps/web
COPY --from=wasm /repo/apps/web/src/wasm apps/web/src/wasm

ARG SITE_URL=https://david-bezin.fr
ARG PUBLIC_UMAMI_WEBSITE_ID=
# Shown on the status page ("live version: commit abc1234").
ARG GIT_SHA=
ARG SOURCE_URL=
ENV SITE_URL=$SITE_URL \
    PUBLIC_UMAMI_WEBSITE_ID=$PUBLIC_UMAMI_WEBSITE_ID \
    GIT_SHA=$GIT_SHA \
    SOURCE_URL=$SOURCE_URL \
    ASTRO_TELEMETRY_DISABLED=1
RUN pnpm --filter @dsite/web build

# ── 3. Serve it with an unprivileged nginx ──────────────────────────────────
FROM nginxinc/nginx-unprivileged:1.31-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/healthz || exit 1
