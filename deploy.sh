#!/usr/bin/env bash
# Build Python DSA bench and ship it to the server named in deploy.env (see deploy.env.example).
# A failed check stops the build, so nothing that hasn't been checked is shipped.
# The server's own .env (OpenAI key and model) is never touched.
set -euo pipefail
cd "$(dirname "$0")"
[ -f deploy.env ] || { echo "Copy deploy.env.example to deploy.env and fill it in first." >&2; exit 1; }
source deploy.env
: "${HOST:?}" "${DIR:?}" "${URL:?}" "${PROXY_NETWORK:?}"
node build.mjs
rsync -az --delete dist/ "$HOST:$DIR/public/"
rsync -az server/server.mjs server/Dockerfile server/docker-compose.yml "$HOST:$DIR/"
ssh "$HOST" "cd '$DIR' && chown -R root:root . && PROXY_NETWORK='$PROXY_NETWORK' docker compose up -d --build"
curl -fsS --retry 10 --retry-delay 2 --retry-all-errors -o /dev/null -w "live: %{http_code}\n" "$URL/healthz"
