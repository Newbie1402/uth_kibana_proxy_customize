#!/bin/sh
set -eu

printf 'newbie1402:%s\n' "$(openssl passwd -apr1 newbie1402)" \
  > /root/elk-kibana-proxy-custom/.htpasswd

NEW_AUTH="elk_kibana_htpasswd_custom_$(date +%Y%m%d%H%M%S)"
docker config create "$NEW_AUTH" /root/elk-kibana-proxy-custom/.htpasswd

OLD_AUTH="$(
  docker service inspect elk_kibana-proxy \
    --format '{{range .Spec.TaskTemplate.ContainerSpec.Configs}}{{if eq .File.Name "/etc/nginx/.htpasswd"}}{{.ConfigName}}{{end}}{{end}}'
)"

echo "Old auth: $OLD_AUTH"
echo "New auth: $NEW_AUTH"

docker service update \
  --config-rm "$OLD_AUTH" \
  --config-add "source=$NEW_AUTH,target=/etc/nginx/.htpasswd,mode=0444" \
  elk_kibana-proxy

for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
  REPLICAS="$(docker service ls --filter name=elk_kibana-proxy --format '{{.Replicas}}')"
  echo "replicas=$REPLICAS"
  [ "$REPLICAS" = "1/1" ] && break
  sleep 5
done

curl -sSI -u newbie1402:newbie1402 http://127.0.0.1:5601/app/discover | sed -n '1,10p'
