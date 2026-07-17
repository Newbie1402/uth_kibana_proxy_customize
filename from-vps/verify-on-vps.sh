#!/bin/sh
set -eu

curl -fsS http://127.0.0.1:5601/__uth-kibana-custom.css | head -n 6
curl -fsS http://127.0.0.1:5601/__uth-kibana-custom.js | head -n 6

KIBANA_CID="$(docker ps --filter name=elk_kibana.1 --format '{{.ID}}' | head -n 1)"
if [ -n "$KIBANA_CID" ]; then
  docker exec "$KIBANA_CID" sh -lc \
    'curl -fsS -X POST http://127.0.0.1:5601/api/kibana/settings/theme:darkMode -H "kbn-xsrf: true" -H "Content-Type: application/json" -d "{\"value\":true}" || true'
fi
