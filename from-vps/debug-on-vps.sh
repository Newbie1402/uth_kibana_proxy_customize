#!/bin/sh
set -eu

curl -sSI http://127.0.0.1:5601/app/discover \
  | grep -iE 'content-security|kbn|content-type|location' || true

curl -fsS http://127.0.0.1:5601/app/discover \
  | grep -o '__uth-kibana-custom[^"<]*' \
  | head || true
