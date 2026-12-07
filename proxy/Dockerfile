# syntax=docker/dockerfile:1
# Build context: proxy/
FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
RUN caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
EXPOSE 80
