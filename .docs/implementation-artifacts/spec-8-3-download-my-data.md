---
title: "Story 8.3: Download my data"
type: 'feature'
created: '2026-12-15'
status: 'in-review'
baseline_commit: '719522dcda4c179afc83a6ad3fef9a9c582520e6'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A User's training and health data is held on the server, but there is no way to get it out (NFR-5).

**Approach:** `GET /api/identity/export` answers one JSON file with the account and every record in the sync envelope. Innstillinger → Konto gets "Last ned dataene mine": one sync, then the file as a browser download.

## Boundaries & Constraints

**Always:**
- The file is built field by field: `format`, `version`, `exportedAt`, `account {email, createdAt}`, `records` (the pull's wire form, tombstones and events included, in `seq` order). Never a password hash, a token, a reset link or another User's row.
- Behind Bearer (a token from before a password reset is refused), rate limited with the Story 8.1 limiter per IP, `Content-Disposition: attachment; filename="reproute-data-<date>.json"`, `Cache-Control: no-store`.
- Logs hold the user id only.
- The app tries one sync first (never waits longer than 15 s), downloads the file as a download (never shown inside the app), and offline Buddy says the download needs a connection.
- Bokmål in `content/`. Local data is never touched.

**Never:**
- A migration or new table; push subscriptions in the file; an account, Railway or deploy step; changing the limits of Stories 8.1 and 8.2.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Download | account, working login | sync, then the file; line "Filen med dataene dine er lastet ned." | N/A |
| Unsynced changes remain | sync cannot finish | File still saved | "Filen er lastet ned, men de siste endringene … er ikke med." |
| Offline | `navigator.onLine` false, or no answer | Nothing requested; Buddy line `export-offline` | Local data untouched |
| Server error | 5xx | No file | "Kunne ikke laste ned dataene. Ingenting er tapt. Prøv igjen." |
| Too many | 11th per IP in an hour | 429 `Retry-After` | "For mange forsøk. Prøv igjen om litt." |
| Login run out | 401, or no usable token | Login flagged expired; no file | "Innloggingen har gått ut. Logg inn igjen …" |
| Empty account | no records | File with `records: []` | N/A |
| Another User | two accounts | Only the caller's rows | N/A |

</frozen-after-approval>

## Code Map

- `backend/app/modules/identity/router.py`, `schemas.py` -- `GET /export`, `ExportOut`.
- `backend/app/modules/sync/service.py` -- `all_records`, and `pulled` shared with `pull`.
- `backend/app/config.py`, `docker-compose.yml`, `docs/deploy.md` -- `RATE_LIMIT_EXPORT_PER_IP` (10, e2e 1000).
- `frontend/src/api/identity.ts`, `data/sync-store.ts` -- `exportData`, `outboxCount`.
- `frontend/src/features/account/download-data.ts`, `DownloadData.tsx` -- sync, ask, save; the button and its lines (reusable by Story 8.4).
- `frontend/src/features/buddy/KontoSection.tsx` -- shows it for an account with a working login.
- `frontend/src/sw.ts` -- `/api/*` is network-only.
- `content/ui.nb.json`, `content/buddy.nb.json`, `src/content/index.ts` -- strings and the `export-offline` line.

## Tasks & Acceptance

**Execution:**
- [x] Endpoint, schema, rate limit, `all_records`
- [x] `backend/tests/test_export.py` -- contents, secrets, other User, 401, limit, log
- [x] Download logic and component with Vitest; Konto wiring; content
- [x] Service worker never caches `/api/*`
- [x] `frontend/e2e/export.spec.ts` -- the file holds the logged Sets, offline, server error

**Acceptance Criteria:**
- Given an account with logged Sets, when I choose "Last ned dataene mine", then a `reproute-data-<date>.json` download is made that parses as JSON and holds those Sets.
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and Playwright pass.

## Decisions for Jens

- **Limit:** 10 downloads per hour per IP (the story gives no number).
- **The offline line is new Buddy copy** (`export-offline`), as `signin-offline` says "Innlogging trenger nett". Read it before launch.
- **File shape:** `format`/`version` fields added so a later import can recognise it; records keep `userId` and `seq` as the pull sends them. Pretty-printed by the app.
- **Push subscriptions are not in the file** (device endpoints, not training data).
- **The service worker no longer caches any `/api/*` GET.** Serwist's default cached them in Cache Storage, which would have kept the whole export (and every pull) on the phone after sign-out and replayed a stale one offline.
- A button for an account whose login has run out is hidden; "Logg inn igjen" is shown instead.

## Implementation Notes

- Implemented directly, without a subagent.

## Handoff

**Verified, on the final code:**
- Backend: ruff and format clean, pytest 218 passed (7 new in `test_export.py`).
- Frontend: eslint, `tsc` clean, Vitest 1105 passed (7 new in `download-data.test.ts`).
- Playwright against the isolated stack, 2 workers: `export.spec.ts` 3 passed; `account`, `signin`, `sync`, `expiry`, `reset`, `innstillinger`, `a11y`, `shell`, `offline`, `ai` 152 passed. The full suite is run once at the end of Epic 8.

**Unverified:** a download on a real phone (iOS Safari's download sheet), the production Postgres.

## Spec Change Log

## Review Triage Log

Pass 1, inline self-review.

| Finding | Verdict | Evidence and route |
|---|---|---|
| Serwist's default cache stored `GET /api/*` answers, so the export would stay in Cache Storage and be replayed offline | high | Found by `e2e/export.spec.ts` (a faked 500 never reached the page, then the cache check); `sw.ts` now makes `/api/*` network-only; the spec reads Cache Storage. |
| `Set` data holds `weightKg`, not `kg` | low | Test only. |
| A very large account is read into memory in one query | low | Thousands of small rows; a stream would need a different response type. Deferred. |
| `ExportOut` imports `_Wire` from the sync module | low | Same wire rule (camelCase); kept. |

## Design Notes

The export reuses the pull's wire record, so a file and a pull cannot drift apart. The file's name takes its date from the server's `exportedAt`, so the app and the `Content-Disposition` agree. The sync before the download is raced against 15 s: a slow sync must not hold the User's own data hostage; the file then says it is incomplete.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest -q` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- e2e on a separate stack, `BASE_URL=http://localhost:8087 npx playwright test export` -- expected: pass
