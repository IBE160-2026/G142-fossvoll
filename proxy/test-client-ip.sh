#!/bin/sh
# Checks which address the proxy forwards to the backend, locally and as on Railway.
# Needs Docker. Run from anywhere: sh proxy/test-client-ip.sh
set -eu

cd "$(dirname "$0")"
image=reproute-proxy-test
docker build -q -t "$image" . >/dev/null

# The "backend" is a second site in the same container that echoes what it was sent.
config="$(cat Caddyfile)
:9000 {
	respond \"{header.X-Forwarded-For}\"
}"

forwarded() { # $@: extra docker args; prints what the backend received
	id=$(docker run -d "$@" -e BACKEND_UPSTREAM=127.0.0.1:9000 -e CONFIG="$config" "$image" \
		sh -c 'printf "%s" "$CONFIG" >/tmp/Caddyfile && exec caddy run --config /tmp/Caddyfile --adapter caddyfile')
	got="no answer"
	for _ in 1 2 3 4 5 6 7 8 9 10; do
		sleep 1
		got=$(docker exec "$id" wget -qO- --header 'X-Forwarded-For: 203.0.113.9' \
			--header 'X-Real-IP: 198.51.100.7' http://127.0.0.1:80/api/x) && break
	done
	docker rm -f "$id" >/dev/null
	printf '%s' "$got"
}

expect() { # $1: case, $2: wanted, $3: got
	if [ "$2" != "$3" ]; then
		echo "FAIL $1: the backend got '$3', wanted '$2'" >&2
		exit 1
	fi
	echo "ok   $1: $3"
}

expect "local, spoofed headers ignored" "127.0.0.1" "$(forwarded)"
expect "Railway, the edge's X-Real-IP" "198.51.100.7" "$(forwarded -e RAILWAY_ENVIRONMENT_ID=test)"
