---
title: 'Story 6.1: Create my account'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: '21f8b3512b95ee0fa736cc86f39dab1acb4eab76'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** An email on the device is only a pending profile: the backend has no `users` table or register endpoint, so nothing can be backed up or signed in to.

**Approach:** Add `POST /api/identity/register` (bcrypt, 30-day app JWT, `users` table by Alembic) and use it from the client in two places: onboarding Step 1 while online (email plus password, account made at once) and Buddy's password question for an account that was pending from offline onboarding. Innstillinger gets a "Konto" section showing the email or the pending line.

## Boundaries & Constraints

**Always:**
- Email is trimmed and lowercased by the server; unique on the lowercased value. Password 8–72 bytes (bcrypt's limit), never logged, never stored on the device, never returned. Errors use `{ "error": { "code", "message" } }`: `email_taken` (409), `validation_error` (422).
- The JWT (HS256, `sub` = user id, 30 days, `JWT_SECRET`) is kept in `deviceSettings` (`authToken`, with `accountEmail`): never in the outbox, never synced. Logs never contain the password, token or email.
- Buddy asks for the password of a pending account on Hjem every time the app opens online, until the account exists (decided by Jens); Innstillinger → Konto always shows the state and needs no extra action.
- Offline or a failed request (network, 5xx) keeps the pending account: the email is stored as today, nothing is lost, onboarding goes on. Only `email_taken` and validation errors stop at the field.
- Bcrypt runs off the event loop. All UI strings bokmål in `content/`. Hit areas ≥ 44 × 44 px; fields use `autocomplete` `new-password` / `email`, paste works.

**Never:**
- No login, sync, token refresh or logout (Stories 6.2–6.4); no "Logg inn på den kontoen" choice (6.3); no password reset (deferred in the architecture); no rate limiting; no email verification.
- No Dexie access outside `src/data`; no HTTP outside `src/api`; no screen fetches on the server.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Register | New email, password ≥ 8 | 201 `{ token, user: { id, email } }`; row stored with a bcrypt hash | N/A |
| Duplicate | Same email in any letter case | 409 `email_taken` | Client: ink error under the email, "Bruk en annen e-post" clears and focuses the field; local data kept |
| Invalid | Bad email shape, password < 8 or > 72 bytes | 422 `validation_error` | Client validates first; server is the final judge |
| Step 1 online | Valid email and password | Account made, token and email stored, Step 2 | N/A |
| Step 1 offline | No connection | Email only, pending, as in Epic 2 | N/A |
| Request fails | Network error or 5xx | Treated as offline: pending kept, Step 2 | Logged to console only |
| Pending, online | Pending email, no token | Buddy asks for the password on Hjem, submit creates the account | Same errors as above; email editable in place |
| Konto | Token / pending / neither | Email / "Kontoen lages når du er på nett igjen." / nothing | N/A |

</frozen-after-approval>

## Code Map

- `backend/app/main.py` -- `create_app`, `error_response`, error handlers; include the identity router here. Add a `ConflictError`-style path so 409 uses the same body.
- `backend/app/config.py` -- `Settings.jwt_secret`, `async_database_url`, prod checks already exist; reuse, do not change.
- `backend/app/db.py` -- new: async engine/session factory and a `get_session` dependency; `Base` metadata (set as `target_metadata` in `alembic/env.py`).
- `backend/app/modules/identity/` -- new `models.py` (`User`: id UUIDv7, email unique, password_hash, created_at), `schemas.py`, `service.py` (hash/verify off-loop, token), `router.py`. Stubs `__init__.py` exist.
- `backend/alembic/versions/0002_users.py` -- new; creates only `users` (revision after `0001`).
- `backend/pyproject.toml` -- add `bcrypt`, `pyjwt`; dev `aiosqlite` (tests run on in-memory SQLite; the Compose e2e run covers Alembic and Postgres for real).
- `backend/tests/test_identity.py` -- new: success, duplicate (case-insensitive), invalid input, token claims and expiry, no password/token/email in captured logs.
- `frontend/src/api/` -- new `client.ts` (JSON fetch, error shape → `ApiError`, network failure → code `network`) and `identity.ts` (`register`).
- `frontend/src/data/device-settings.ts` -- add `authToken`, `accountEmail`; `frontend/src/data/account.ts` -- new: `saveAccount(email, token)` in one transaction (clears `pendingEmail`), `useAccount()` returning `none | pending | account`.
- `frontend/src/data/onboarding.ts` -- `saveEmail` stays for the pending path; Step 1 online calls `saveAccount` then moves to Step 2.
- `frontend/src/features/onboarding/StepAccount.tsx` -- password field when online (`use-online` hook), submit flow and the `email_taken` line; caption stays for offline. `TextField` (kit) already supports `type`, `autoComplete`, `error`.
- `frontend/src/features/hjem/HjemView.tsx` -- the Speech area (`speech`, `speechActions`) gets the pending-password prompt; new `PendingAccountPrompt` component beside it.
- `frontend/src/features/buddy/InnstillingerView.tsx` -- add the "Konto" section.
- `content/ui.nb.json`, `content/buddy.nb.json` -- new `account.*` strings and one Buddy line for the ask (new copy: mark for review).
- `frontend/e2e/fixtures.ts`, `e2e/onboarding.spec.ts` -- `finishOnboarding` and the Step 1 tests now fill a password; mock `**/api/identity/register` there; a new `e2e/account.spec.ts` runs against the real stack with a unique email.

## Tasks & Acceptance

**Execution:**
- [x] `backend/` -- db layer, `users` migration, identity module, deps -- register endpoint and pytest
- [x] `frontend/src/api`, `data/account.ts`, `device-settings.ts` -- client and token storage -- vitest for `api` errors and `saveAccount`
- [x] `StepAccount.tsx`, `use-online`, `PendingAccountPrompt`, `InnstillingerView.tsx`, content -- UI paths
- [x] `e2e/` -- fixtures, onboarding, new account spec (real register, duplicate, offline pending, Konto) -- update views list for axe/320 px

**Acceptance Criteria:**
- Given a new email and password online, when I finish Step 1, then an account exists, the token is in `deviceSettings`, no password is stored, and Step 2 opens.
- Given the email exists in another letter case, when I register, then the field shows the in-use line and "Bruk en annen e-post" clears it with no local data lost.
- Given a pending account and a connection, when I open the app, then Buddy asks for a password and submitting creates the account; until then everything works.
- Given Innstillinger, then "Konto" shows the email, or the pending line.

## Implementation Notes

Implemented directly (no subagent). Backend: `app/db.py`, `app/errors.py`, `modules/identity/{models,schemas,service,router}.py`, migration `0002_users.py`, deps `bcrypt`, `pyjwt`, dev `aiosqlite`; `settings_of` reads the app's settings from `app.state`. pytest 35 (identity: success and 30-day claims, case-insensitive `email_taken`, 8 invalid inputs, 72-byte limit, no password/token/email in logs at INFO).

Client: `src/api/{client,identity}.ts`, `data/account.ts` (token + email in `deviceSettings`, `useAccount`), `rules/password.ts`, `features/account/{create-account,PendingAccountPrompt}.tsx`, `StepAccount` (password online, Back shows a made account read-only), `StepBuddy` line, `HjemView` ask, `KontoSection`. New copy to review: Buddy's `account-ask` line and the `account.*` / `onboarding.account.*` strings.

Decisions made while building: password 8 characters to 72 bytes; the pending prompt shows the email field only after `email_taken`; an unreachable server shows "Fikk ikke kontakt med serveren" in the prompt (Step 1 falls back to pending instead); Buddy's question is announced once when it shows.

Known limits: if the server creates the account but the local write then fails, the next try says `email_taken` (no sign-in until Story 6.3). `Settings` JWT secret in local dev is the dev default.

Tests: e2e fixtures answer `register` in the page (`mockRegister`) and use a unique email per run; the WebKit project blocks the service worker (WebKit lets a controlled page's request slip past `page.route`), and the offline Hjem test allows it and registers a fresh account. `account.spec.ts` also runs against the real backend and Postgres (Alembic `0002` ran in the Compose stack).

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| "Lag konto" gave no feedback when the server could not be reached (a dead-looking button) | medium | Fixed: `PendingAccountPrompt` shows "Fikk ikke kontakt med serveren…" under the field; e2e asserts it. |
| Buddy's password question was not announced to screen readers, unlike other Hjem Buddy messages | low | Fixed: announced once when the prompt shows (`announce(ASK_LINE)`). |
| WebKit e2e runs reached the real backend: `page.route` misses requests of a service-worker-controlled page, so `john@example.no` was registered for real and then met `email_taken` | high (test infra) | Fixed: WebKit project blocks the service worker; fixtures use a unique email; the offline Hjem test allows the worker and registers a fresh account. |
| A password with a NUL byte | false | `bcrypt.hashpw` and `checkpw` accept it (checked); it cannot be typed in a form. |
| bcrypt's 72-byte limit silently truncating longer passwords | false | Server validation rejects more than 72 bytes (pytest, 73 bytes and 37 "æ"); the client checks the same. |
| Step 1 briefly shows the password field for a device that already has an account (until `useAccount` loads) | low | A flicker on Back only; the field is hidden once the state loads, and nothing can be submitted before then without the account branch. Not changed. |
| Server account made but the local write fails → next try is `email_taken` | low | Rare (IndexedDB failure); recorded as a known limit; sign-in arrives in 6.3. |
| Email unique key relies on lowercasing (`str.lower`) | low | Fine for the supported shapes; stored value is the lowercased address, DB key is unique. |
| The e2e SQLite backend tests do not exercise Postgres | maybe-false | The Compose e2e run applied Alembic `0002` on Postgres and `account.spec.ts` registers and hits `email_taken` through the real stack. |

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: clean, all pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
