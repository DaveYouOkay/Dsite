#!/usr/bin/env bash
# Deploys a given image tag of the portfolio. Run on the VPS as the deploy user.
#   deploy.sh <image-tag>      (CI passes the commit SHA)
set -euo pipefail

TAG="${1:?usage: deploy.sh <image-tag>}"
INFRA="$(cd "$(dirname "$0")/.." && pwd)"

echo "▸ Proxy: ensure Caddy is up and reload site configs"
cd "$INFRA/proxy"
docker compose up -d
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile

echo "▸ Portfolio: deploying tag $TAG"
cd "$INFRA/portfolio"
[[ -f .image.env ]] && cp .image.env .previous-tag
echo "IMAGE_TAG=$TAG" > .image.env

dc() { docker compose --env-file .env --env-file .image.env "$@"; }
dc pull --quiet web api
dc up -d --remove-orphans

echo "▸ Waiting for health checks"
for svc in web api; do
  for _ in $(seq 1 30); do
    status="$(docker inspect -f '{{.State.Health.Status}}' "$(dc ps -q "$svc")" 2>/dev/null || echo starting)"
    [[ "$status" == healthy ]] && break
    sleep 2
  done
  if [[ "$status" != healthy ]]; then
    echo "✗ $svc is $status. Roll back with: $INFRA/scripts/rollback.sh" >&2
    exit 1
  fi
  echo "  ✓ $svc healthy"
done

# Remove images older than 7 days that no container uses (old commit tags pile up otherwise; rollback re-pulls).
docker image prune -af --filter "until=168h" >/dev/null
echo "✓ Deployed $TAG"
