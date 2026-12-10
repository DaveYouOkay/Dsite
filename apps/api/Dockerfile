# syntax=docker/dockerfile:1
# Build context: repository root  →  docker build -f apps/api/Dockerfile .

# ── 1. Test + bundle into a single file ─────────────────────────────────────
FROM node:24-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @dsite/api...
COPY apps/api apps/api
RUN pnpm --filter @dsite/api build

# ── 2. Minimal runtime: just node + one bundled file, no node_modules ───────
FROM node:24-alpine
ENV NODE_ENV=production PORT=8787
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/api/dist/server.cjs ./server.cjs
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "server.cjs"]
