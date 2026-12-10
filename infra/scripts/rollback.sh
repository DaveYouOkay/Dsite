#!/usr/bin/env bash
# Redeploys the previous image tag (or a tag given as argument).
#   rollback.sh            → previous deploy
#   rollback.sh <sha>      → a specific commit
set -euo pipefail

INFRA="$(cd "$(dirname "$0")/.." && pwd)"
TAG="${1:-}"
if [[ -z "$TAG" ]]; then
  [[ -f "$INFRA/portfolio/.previous-tag" ]] || { echo "No previous deploy recorded." >&2; exit 1; }
  TAG="$(sed -n 's/^IMAGE_TAG=//p' "$INFRA/portfolio/.previous-tag")"
fi

echo "▸ Rolling back to $TAG"
exec "$INFRA/scripts/deploy.sh" "$TAG"
