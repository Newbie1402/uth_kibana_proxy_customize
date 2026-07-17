#!/bin/sh
set -eu

NEW_CONFIG="elk_kibana_nginx_conf_custom_$(date +%Y%m%d%H%M%S)"
NEW_CSS_CONFIG="elk_kibana_custom_css_$(date +%Y%m%d%H%M%S)"
NEW_JS_CONFIG="elk_kibana_custom_js_$(date +%Y%m%d%H%M%S)"

docker run --rm \
  -v /root/elk-kibana-proxy-custom/default.conf:/etc/nginx/conf.d/default.conf:ro \
  nginx:1.27-alpine nginx -t

docker config create "$NEW_CONFIG" /root/elk-kibana-proxy-custom/default.conf
docker config create "$NEW_CSS_CONFIG" /root/elk-kibana-proxy-custom/uth-kibana-custom.css
docker config create "$NEW_JS_CONFIG" /root/elk-kibana-proxy-custom/uth-kibana-custom.js

OLD_CONFIG="$(
  docker service inspect elk_kibana-proxy \
    --format '{{range .Spec.TaskTemplate.ContainerSpec.Configs}}{{if eq .File.Name "/etc/nginx/conf.d/default.conf"}}{{.ConfigName}}{{end}}{{end}}'
)"
OLD_CSS_CONFIG="$(
  docker service inspect elk_kibana-proxy \
    --format '{{range .Spec.TaskTemplate.ContainerSpec.Configs}}{{if eq .File.Name "/etc/nginx/uth-kibana-custom.css"}}{{.ConfigName}}{{end}}{{end}}'
)"
OLD_JS_CONFIG="$(
  docker service inspect elk_kibana-proxy \
    --format '{{range .Spec.TaskTemplate.ContainerSpec.Configs}}{{if eq .File.Name "/etc/nginx/uth-kibana-custom.js"}}{{.ConfigName}}{{end}}{{end}}'
)"

echo "Old config: $OLD_CONFIG"
echo "New config: $NEW_CONFIG"

UPDATE_ARGS="--config-rm $OLD_CONFIG"
if [ -n "$OLD_CSS_CONFIG" ]; then
  UPDATE_ARGS="$UPDATE_ARGS --config-rm $OLD_CSS_CONFIG"
fi
if [ -n "$OLD_JS_CONFIG" ]; then
  UPDATE_ARGS="$UPDATE_ARGS --config-rm $OLD_JS_CONFIG"
fi

# shellcheck disable=SC2086
docker service update $UPDATE_ARGS \
  --config-add "source=$NEW_CONFIG,target=/etc/nginx/conf.d/default.conf,mode=0444" \
  --config-add "source=$NEW_CSS_CONFIG,target=/etc/nginx/uth-kibana-custom.css,mode=0444" \
  --config-add "source=$NEW_JS_CONFIG,target=/etc/nginx/uth-kibana-custom.js,mode=0444" \
  elk_kibana-proxy

for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
  REPLICAS="$(docker service ls --filter name=elk_kibana-proxy --format '{{.Replicas}}')"
  echo "replicas=$REPLICAS"
  [ "$REPLICAS" = "1/1" ] && break
  sleep 5
done

docker service ls --filter name=elk_kibana-proxy
docker service ps elk_kibana-proxy --no-trunc | head -n 8
