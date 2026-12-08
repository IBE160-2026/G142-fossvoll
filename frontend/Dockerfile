# syntax=docker/dockerfile:1
# Build context: the repo root (the app imports ../content).
#   docker build -f frontend/Dockerfile .

FROM node:24-alpine AS deps
WORKDIR /repo/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1
COPY content ./content
COPY frontend ./frontend
COPY --from=deps /repo/frontend/node_modules ./frontend/node_modules
RUN cd frontend && npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# Standalone output is rooted at the repo root, so the server sits in frontend/.
COPY --from=build --chown=node:node /repo/frontend/.next/standalone ./
COPY --from=build --chown=node:node /repo/frontend/.next/static ./frontend/.next/static
# App icons (public/ is not part of the standalone output).
COPY --from=build --chown=node:node /repo/frontend/public ./frontend/public
USER node
EXPOSE 3000
CMD ["node", "frontend/server.js"]
