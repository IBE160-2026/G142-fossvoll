---
title: 'Story 1.1: Scaffold and deploy the RepRoute skeleton'
type: 'chore'
created: '2026-12-07'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '0935fc1f65bfcfa07e09232313e82d6fc9a01cb4'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The repo has only planning docs. Every later story needs the agreed layout, a one-command local stack, CI, and a deployed URL to test on a phone.

**Approach:** Scaffold `content/`, `frontend/` (Next.js), `backend/` (FastAPI), `proxy/` (Caddy), Compose and GitHub Actions per AR-1–AR-6. Ship a placeholder Hjem page and `/api/health` behind one origin, and deploy it to Railway from a green `main`.

## Boundaries & Constraints

**Always:**
- Pins: Next 16.5.1, React 19.3.x, TypeScript 5.9.3 (eslint-config-next 16.5.1 allows TypeScript below 6.1, and create-next-app 16.5 uses ^5), Tailwind 4.3.x, Python 3.14 via uv, FastAPI 0.165.x, SQLAlchemy 2 async + asyncpg 0.32 + Alembic 1.20, Pydantic 2. npm is the package manager. Node 24 LTS in Docker and CI.
- The Hjem page text comes from `content/` (bokmål), not hard-coded. The root layout uses `lang="nb"`.
- Caddy is the only public entry point: `/api/*` → backend (path kept), everything else → frontend. No CORS.
- Compose runs with zero secrets and no `.env`. Only production refuses to start without a non-default `JWT_SECRET`.
- Backend logs are JSON lines on stdout and never contain secrets.

**Never:**
- No Dexie, Serwist, design tokens, app shell, tabs or real screens. Those belong to Stories 1.2–1.4.
- No offline Playwright run (Story 1.3), no auth or sync endpoints, and no tables in the baseline migration.
- No secrets, `.env` files or Railway tokens in git.

**Decisions (human, 2026-12-07):**
- Deploy: build everything for Railway (Dockerfiles, `railway.toml` per service, CI deploy job, a `docs/deploy.md` checklist). The human creates the Railway project, Supabase project, Railway variables and the `RAILWAY_TOKEN` GitHub secret. The deploy AC counts as verified when the human confirms the URL works on a phone. Until then the story stays `in-review`.
- Spec size: keep it as one spec (about 1,750 tokens) and don't split.
- Railway config (human, 2026-12-07, during Railway setup): Railway has deprecated `railway.toml` (config as code), and new services don't read it. Build and deploy settings therefore live on the Railway services themselves (set through the API), not in git. The `railway.toml` files are removed, and `docs/deploy.md` lists the settings. This replaces "`railway.toml` per service" above.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Health via proxy | `GET http://localhost/api/health` | `200 {"status":"ok"}` | N/A |
| Home via proxy | `GET http://localhost/` | HTML with `lang="nb"` and `<title>Hjem – RepRoute</title>` | N/A |
| Local start | `APP_ENV` unset or `local`, no `JWT_SECRET` | Starts with the dev default | N/A |
| Prod, missing secret | `APP_ENV=production`, `JWT_SECRET` unset | Process exits before serving | Logs one JSON error line, no secret value |
| Prod, default secret | `APP_ENV=production`, `JWT_SECRET` = dev default or shorter than 32 chars | Process exits before serving | Same as above |
| Unknown API path | `GET /api/nope` | `404 {"error":{"code":"not_found","message":…}}` | Error shape from the conventions |

</frozen-after-approval>

## Code Map

- `.gitignore` -- already ignores node_modules, .next, .venv, .env, test output; reuse it and don't duplicate
- `README.md` -- Norwegian group README; add a short "Kjør lokalt" pointer and keep the rest
- `.docs/planning-artifacts/architecture/technology.md` -- reference pattern from an earlier project: Caddy reads `FRONTEND_UPSTREAM`/`BACKEND_UPSTREAM` on Railway, Dockerfile builds, a `railway.toml` per service with healthcheck `/api/health`, and Alembic as `preDeployCommand`
- No application code exists yet; every path below is new

## Tasks & Acceptance

**Execution:**
- [x] `content/ui.nb.json` -- keys `app.name` ("RepRoute") and `screen.hjem.title` ("Hjem"), plus a placeholder heading line -- all UI text starts in content
- [x] `frontend/` -- Next app (App Router, `src/`, Tailwind 4, ESLint flat config), `output: 'standalone'`, `turbopack.root` set to the repo root so `content/` can be imported. Add empty layer folders `src/{features,rules,data,sync,api}` with `.gitkeep`
- [x] `frontend/src/app/{layout,page}.tsx`, `src/app/document-title.ts` -- `lang="nb"`, title "Hjem – RepRoute" built as `${screen} – ${app}` from content, one `<h1>`
- [x] `frontend/src/app/document-title.test.ts`, `vitest.config.ts` -- Vitest checks the title format
- [x] `frontend/e2e/smoke.spec.ts`, `playwright.config.ts` -- uses `BASE_URL` (default `http://localhost`), checks lang, title and the health JSON
- [x] `frontend/Dockerfile` -- multi-stage standalone build with the repo root as build context (it needs `content/`)
- [x] `backend/pyproject.toml`, `uv.lock`, `.python-version` (3.14) -- deps plus dev deps pytest, httpx and ruff
- [x] `backend/app/{main,config,logging}.py` -- app factory, `/api` router with `/health`, settings (`APP_ENV`, `JWT_SECRET`, `DATABASE_URL`) with a production guard, JSON log formatter, and 404 / error handlers in the error shape
- [x] `backend/app/modules/{identity,sync,ai,push}/__init__.py` -- empty modules
- [x] `backend/alembic.ini`, `backend/alembic/{env.py,versions/0001_baseline.py}` -- async env reads `DATABASE_URL`; empty baseline
- [x] `backend/tests/` -- health, 404 shape, production guard (missing, default and short secret), JSON log line
- [x] `backend/Dockerfile` -- python:3.14-slim with uv, runs uvicorn on `$PORT` (default 8000)
- [x] `proxy/Caddyfile`, `proxy/Dockerfile` -- `:{$PORT:80}`, `auto_https off`, upstreams from env with Compose-name defaults
- [x] `docker-compose.yml` -- proxy (port 80), frontend, backend, postgres:17 with a healthcheck; backend waits for the db
- [x] `.github/workflows/ci.yml` -- on push and PR: frontend lint and Vitest, backend ruff and pytest, then a job that runs `docker compose up` and Playwright smoke. A `deploy` job `needs` all of these and runs only on push to `main`, with `railway up --ci` per service
- [x] ~~`{frontend,backend,proxy}/railway.toml`~~ -- replaced by service settings on Railway (see Decisions): Dockerfile path, healthcheck, backend pre-deploy `alembic upgrade head`, restart on failure
- [x] `CONTRIBUTING.md` -- AR-29 conventions: glossary names, kg decimals, integer XP and counts, UTC ISO timestamps, error shape, strings in `content/`
- [x] `docs/deploy.md` -- Railway/Supabase/GitHub setup checklist for the human: Railway services and root dirs, private networking, variables, Supabase session pooler URL, and the `RAILWAY_TOKEN` secret

**Acceptance Criteria:**
- Given a fresh clone, when I list the root and `frontend/src` and `backend/app/modules`, then every folder from AR-1/AR-2 exists.
- Given Docker running and no `.env`, when I run `docker compose up --build`, then all 4 services become healthy and the proxy rows of the matrix pass.
- Given a push or PR, when CI runs, then lint, Vitest, ruff+pytest and Playwright smoke run, and `deploy` is skipped unless every one passed on `main`.
- Given green CI on `main` and Railway set up, when deploy completes, then the HTTPS URL shows the Hjem page on a phone and `/api/health` answers through the same origin.

## Implementation Notes

- Versions: Next 16.5.1, React 19.3.1, TypeScript 5.9.3, Tailwind 4.3.3 (via `@tailwindcss/turbopack`, as create-next-app 16.5 sets up), ESLint 10, Vitest 5.1.2, Playwright 1.65.2. Backend: Python 3.14, FastAPI 0.165.2, SQLAlchemy 2.1, asyncpg 0.32, Alembic 1.20, Pydantic 2.14, pydantic-settings, uvicorn 0.56. Images: node:24-alpine, python:3.14-slim + uv 0.13, caddy:2.11-alpine, postgres:17.
- `frontend/package.json` has `"type": "module"`, so both configs use `import.meta.dirname`. Content is imported via the `@content/*` alias (tsconfig + Vitest).
- `outputFileTracingRoot` equals `turbopack.root` (repo root), so the standalone server is at `frontend/server.js` inside the image.
- Compose's backend runs `alembic upgrade head` before uvicorn; on Railway Alembic is the pre-deploy command instead.
- Railway: backend and proxy are uploaded with `railway up <dir> --path-as-root`; frontend from the repo root with Dockerfile path `frontend/Dockerfile` set on the service. Backend binds `${HOST:-0.0.0.0}`. 2026-12-08: the first deploy failed its healthcheck with `HOST=::`, because uvicorn on `::` is IPv6-only and Railway's healthcheck uses IPv4. The private network is dual-stack, so `HOST`/`HOSTNAME` are unset (IPv4 defaults) and deploy.md was corrected. A rerun deployed all three services, and the public URL passed the Playwright smoke.
- 2026-12-08: the human confirmed that https://proxy-production-9860eeb8.up.railway.app shows the Hjem page on a phone. The deploy AC is verified, and the story is done.
- Not verified here: the Railway deploy and the GitHub Actions run itself (no tokens). Everything in Verification passed locally.
- 2026-12-07 Railway setup: the project `reproute` has services `backend`, `frontend` and `proxy`, and the proxy domain is https://proxy-production-9860eeb8.up.railway.app. Service settings were set through `serviceInstanceUpdate`, because `railwayConfigFile` is rejected as deprecated. The `railway.toml` files were removed. PR #1 CI was green before this change.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG):

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | BH, EC, VG | `handle /api/*` misses bare `/api` | low | `curl localhost/api` returned 404 text/html from Next | patch |
| 2 | BH, EC | HTTP error handler drops `exc.headers` (405 without `Allow`) | medium | `curl -X POST /api/health` returned 405 with no `Allow` header | patch |
| 3 | BH, EC | Unhandled 500 logged twice (app plus uvicorn after re-raise) | low | Starlette ServerErrorMiddleware re-raises after the handler; the fix is deleting one line | patch |
| 4 | BH | 500 and 422 handlers untested | low | No test hits them; 422 can't happen yet (no params), but 500 can | patch (500 only) |
| 5 | BH, EC | Production starts with no `DATABASE_URL` (dev localhost fallback) | medium | `APP_ENV=production JWT_SECRET=<40 chars>` printed "started"; health stays green with no DB | patch |
| 6 | BH, EC | `LOG_LEVEL=info` (lowercase) crashes with a non-JSON traceback | low | Reproduced: `ValueError: Unknown level: 'info'`; the fix is a direct `.upper()` | patch |
| 7 | VG | uvicorn logs routed to JSON stdout untested | low | Gap pre-verified; compose logs show JSON uvicorn.access lines today | patch (test) |
| 8 | BH | CI runs twice per PR commit (unfiltered push plus pull_request) | low | `on: push` has no branch filter; PR ref differs, so the concurrency group doesn't merge the runs | patch |
| 9 | BH | Frontend CI job has no type check | low | Only lint and Vitest; tsc errors surface only in the e2e Docker build | patch |
| 10 | EC | e2e job runs in parallel, not "then" after unit jobs | low | No `needs:` on e2e; the spec task says "then a job" | patch |
| 11 | BH, EC | `railway up --ci` returns after the build, so the deploy-order comment and a green job overstate health | medium | `--ci` streams build logs and exits; deploy health isn't awaited, and the comment claims ordering guarantees | patch (comment plus deploy.md note) |
| 12 | EC | `alembic.ini` `prepend_sys_path = .` breaks when run outside `backend/` | low | Relative to cwd; the fix is a direct `%(here)s` | patch |
| 13 | BH | `cacheComponents`/`partialPrefetching` on, which may conflict with the client-rendered offline shell | maybe-false | Unrequested flags; whether they break the Serwist precache is only knowable in Story 1.3 | defer (medium, unverified) |
| 14 | BH, EC | No Caddy `trusted_proxies`, so X-Forwarded-Proto is http behind Railway | low | Local `/api/health/` redirects to `http://`; on Railway the edge re-upgrades. Fix needs Railway edge ranges | reject |
| 15 | BH, EC | Frontend Dockerfile doesn't copy `public/` | false | `frontend/public` doesn't exist; a COPY would fail today. Story 1.2 must add the COPY with the folder | reject |
| 16 | BH, EC | Root title fixed to Hjem; Next's default 404 shows English text | low | Real but rare in a PWA; per-view titles and the shell arrive in Story 1.2 | reject |
| 17 | EC | `APP_ENV` unset in production runs as local | low | JWT isn't used before Epic 6; deploy.md sets `APP_ENV`; a guard would be new behaviour | reject |
| 18 | EC | Weak but long JWT secret (whitespace, repeated char) passes | low | Unlikely; adds an entropy heuristic | reject |
| 19 | EC | Invalid `APP_ENV` raises a non-JSON ValidationError traceback | low | Unlikely typo; the fix restructures startup | reject |
| 20 | EC | `extra=` keys can overwrite core log fields | low | No caller does this; adds a branch | reject |
| 21 | EC | Nested sensitive values not redacted | low | No nested extras exist; adds recursion | reject |
| 22 | EC | `stack_info` dropped by JsonFormatter | low | Nobody uses `stack_info`; adds a branch | reject |
| 23 | BH, EC | Module-level app creation means ambient `APP_ENV=production` aborts pytest | low | Needs a production env in a dev shell; the fix changes the start command everywhere | reject |
| 24 | BH | Actions pinned to tags, not SHAs | low | GitHub-owned plus setup-uv tags; a hardening choice | reject |
| 25 | BH | No hot-reload dev workflow behind one origin | low | Not in the intent; frontend dev needs no API until Epic 6 | reject |
| 26 | BH | Spec says in-review but sprint-status says in-progress | false | step-05 syncs sprint-status; the mismatch is transient by design | reject |
| 27 | BH | No security headers; query strings in access logs | low | No secrets travel in query strings; hardening for later | reject |
| 28 | BH | Proxy healthcheck coupled to backend, never checks frontend | low | A design choice; Railway keeps the old deploy until healthy | reject |
| 29 | VG | `test_production_rejects_missing_secret` duplicates the default case | false | It asserts the missing-env behaviour at the Settings level; the subprocess test covers the real process | reject |
| 30 | BH | Exception tracebacks bypass extra-key redaction | low | No secret-bearing exceptions exist yet; folds into #3 | reject |

## Design Notes

Caddy behind Railway sees plain HTTP on `$PORT` and reaches the other services over the private network (`frontend.railway.internal:3000`, `backend.railway.internal:8000`), set through `FRONTEND_UPSTREAM` / `BACKEND_UPSTREAM`. Locally the defaults are `frontend:3000` and `backend:8000`. The backend routes are mounted at `/api`, so Caddy never strips the prefix and `/api/health` means the same thing everywhere.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx vitest run` -- expected: pass
- `cd backend && uv run ruff check . && uv run pytest` -- expected: pass
- `docker compose up -d --build && curl -s localhost/api/health && cd frontend && npx playwright test` -- expected: `{"status":"ok"}`, smoke passes
