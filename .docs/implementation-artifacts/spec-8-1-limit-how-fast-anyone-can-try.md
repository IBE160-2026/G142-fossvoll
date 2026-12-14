---
title: "Story 8.1: Limit how fast anyone can try"
type: 'feature'
created: '2026-12-14'
status: 'done'
baseline_commit: 'aabca87f6267dba814ce4564871d7f2f537c8feb'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Login, register and AI advice accept unlimited requests, so a script can guess passwords, create accounts in bulk or run up the AI bill.

**Approach:** An in-memory sliding-window limiter in the backend answers `429 too_many_requests` with `Retry-After`, and the password forms show a calm line when they hit it (AR-30).

## Boundaries & Constraints

**Always:**
- Limits: login 5 per 15 min per email and 20 per 15 min per client IP; register 10 per hour per IP; `POST /api/ai/advice` 30 per hour per User. Every attempt counts, successful or not; a refused one is not recorded.
- The limiter is a reusable helper (Stories 8.2–8.4) with an injected clock. It drops expired keys and never logs a key.
- The client IP is the real caller's, both on Railway and locally; a client-supplied header never chooses it.
- The password forms (sign-in, Step 1, Buddy's password prompt) show "For mange forsøk. Prøv igjen om litt." under the form with focus on the line. Bokmål lives in `content/`.
- Sync and AI treat `429` as a quiet failure and retry on the next trigger.
- **Decision (Jens, 2026-12-14):** a `429` on Step 1 never traps a new User. The first one shows the line; the next NESTE tries again and, if still refused, keeps the email as a pending account and moves on, as when the server is unreachable.

**Never:**
- Limiting sync or health; a shared store (Redis, database) or migration; CAPTCHA or account lockout; a countdown in the UI; setting Railway variables or deploying.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Sixth login | same email (any case) within 15 min | 429, `Retry-After` = whole seconds until a slot frees, no password check | Form shows the line |
| Window passes | clock past the oldest hit | Accepted again | N/A |
| Other key | another email or IP | Unaffected | N/A |
| Spoofed header | client sends `X-Forwarded-For` / `X-Real-IP` locally | Ignored | N/A |
| Invalid body | 422 | Not counted | N/A |
| Step 1 limited | register answers 429, NESTE twice | First tap: line, stays. Second: pending account, Step 2 | Buddy asks for the password later |
| AI over limit | 31st request in an hour | 429, runner not called | App uses the rules, silently |

</frozen-after-approval>

## Code Map

- `backend/app/rate_limit.py` -- new: the limiter; one instance on `app.state` (set in `app/main.py` `create_app`).
- `backend/app/errors.py`, `app/main.py` -- `ApiError` has no headers; add optional `headers` and pass them to `error_response` (429 is already in `_ERROR_CODES`).
- `backend/app/modules/identity/router.py` -- `register`, `login`: check before bcrypt and the database. `schemas.py` already lowercases the email.
- `backend/app/modules/ai/router.py` -- `advice`: check by `user_id` after the `feature_ai` check.
- `backend/app/config.py` -- add `rate_limit_login_per_ip` (20) and `rate_limit_register_per_ip` (10).
- `docker-compose.yml` -- raise those two for the e2e stack; the suite makes more than 10 real accounts from one IP.
- `proxy/Caddyfile` -- Caddy discards incoming `X-Forwarded-For`, so on Railway the backend would see the edge's IP for everyone. Send `X-Real-IP` (set by Railway's edge) when `RAILWAY_ENVIRONMENT_ID` is set, else `{remote_host}`. uvicorn already trusts the proxy (`backend/Dockerfile`).
- `frontend/src/features/account/sign-in.ts` -- a 429 currently returns `"wrong"`; `create-account.ts` returns `"unavailable"`, which Step 1 treats as offline. Both need a `"limited"` result.
- `frontend/src/features/account/SignInForm.tsx`, `PendingAccountPrompt.tsx`, `features/onboarding/StepAccount.tsx` -- show the line. `ExpiredPrompt` reuses `SignInForm`.
- `frontend/src/sync/engine.ts`, `features/ai/use-advice.ts` -- already quiet on any `ApiError`; do not change.

## Tasks & Acceptance

**Execution:**
- [x] `backend/app/rate_limit.py`, `errors.py`, `main.py`, `config.py` -- limiter, `Retry-After`, settings
- [x] `backend/app/modules/identity/router.py`, `ai/router.py` -- apply the limits
- [x] `backend/tests/test_rate_limit.py` -- the matrix rows with a fake clock, and that normal use never hits a limit
- [x] `proxy/Caddyfile`, `docker-compose.yml`, `docs/deploy.md` -- client IP, e2e limits, a post-deploy check of the IP
- [x] `frontend/src/features/account/*`, `StepAccount.tsx`, `content/ui.nb.json` -- `"limited"` result, line and focus, with Vitest
- [x] `frontend/e2e/signin.spec.ts`, `onboarding.spec.ts` -- repeated wrong passwords show the line; a routed 429 on Step 1 continues on the second NESTE

**Acceptance Criteria:**
- Given any limited response, then no email or IP appears in the limiter's log records.
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and the full Playwright suite pass.

## Implementation Notes

- Implemented directly, without a subagent.
- Found in the diff read: Compose overrides the backend's start command and did not trust the proxy, so every local caller looked like the proxy. Added `--proxy-headers --forwarded-allow-ips '*'` there; the access log then showed the caller, not the proxy or a spoofed header.
- `proxy/test-client-ip.sh` covers the header rule (local and as on Railway) and runs in the CI e2e job.
- Added beyond the Code Map: a 429 case in `e2e/ai.spec.ts` and `sync/engine.test.ts`, a 429 line test for Buddy's password prompt in `e2e/account.spec.ts`. An old Vitest row that expected 429 to mean `unavailable` now expects `limited`.
- Verified 2026-12-14: ruff, pytest 125 (the last two added in review), lint, tsc, Vitest 943, Playwright 462 passed and 1 skipped on the port 8081 stack. An earlier run failed `expiry.spec.ts:43` and `rom.spec.ts:347` once each; both passed in the final run.

## Spec Change Log

## Review Triage Log

Pass 1, 2026-12-14, inline self-review.

| Finding | Verdict | Evidence and route |
|---|---|---|
| Compose did not trust the forwarded address, so local callers all looked like the proxy | medium | Found in the step-03 diff read; patched, access log then showed the caller. |
| Nothing fails if the start command loses `--forwarded-allow-ips` | medium | Production would share one limit among all Users; patched with a pytest over `backend/Dockerfile` and `docker-compose.yml`. |
| The backend access log now shows real caller IPs, which are limiter keys | false | The proxy's access log already records `client_ip` (checked locally), so no new data is logged; the limiter itself logs no key. |
| IPv6 callers can rotate addresses inside their own /64 to get past the per-IP limits | maybe-false | Would be medium. Depends on whether the public domain takes IPv6; the per-email limit still holds. Deferred. |
| If Railway sent no `X-Real-IP`, everyone would share the per-IP limits | maybe-false | Would be high. Only a deploy can settle it; the check is in `docs/deploy.md`. Deferred. |
| Anyone who knows an email can block its sign-in for 15 minutes | false | Intended by the story's per-email limit. |
| The limited line stays while a form fails its own checks or is offline | low | Cosmetic, cleared by the next request; rejected, as the fix adds branches. |
| `expiry.spec.ts:43` reads the pull URL before the pull must have been sent | low | Existing test race; failed once, passed on rerun. Deferred. |
| `rom.spec.ts:347` did not reach `/rom` within 5 s once | maybe-false | Untouched code; passed on rerun. Would be low; rejected. |

## Design Notes

The per-email limit lets anyone who knows an email block its sign-in for 15 minutes; the story accepts this. Access log formats are unchanged; the backend's now shows the caller's IP, as the proxy's already did.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- e2e on a separate stack, so the 7.1 stack on port 80 is untouched: `docker compose -p reproute81` with a temporary override mapping the proxy to `8081:80`, then `BASE_URL=http://localhost:8081 npx playwright test` -- expected: all pass

**Manual checks (if no CLI):**
- After deploy: the backend access log shows the caller's public IP, not a Railway address.
