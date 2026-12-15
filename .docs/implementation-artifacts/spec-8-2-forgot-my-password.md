---
title: "Story 8.2: Forgot my password"
type: 'feature'
created: '2026-12-14'
status: 'in-progress'
baseline_commit: '1a753e24c49e43ab11a1f22f51c8bd5856961103'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A User who forgets the password cannot get back into the account, so the history on the server is lost to them.

**Approach:** The backend mails a single-use link that is valid for 1 hour; `/glemt-passord` sets a new password from it, and every app token made before the reset stops working (AR-30).

## Boundaries & Constraints

**Always:**
- An Alembic migration creates only `password_resets` (id, user_id, token_hash, expires_at, used_at, created_at) and `users.password_changed_at`.
- `POST /api/identity/forgot` always answers `202` with the same body, and does the same work before answering, whether or not the email has an account.
- Only a hash of the token is stored. A new request voids the User's earlier unused links; a reset voids all of them.
- The link is built from `APP_BASE_URL`, never from the request.
- No email, token or password in any log, the proxy's access log included.
- Mail goes through Resend with `RESEND_API_KEY` and `MAIL_FROM`; without a key an in-memory mock records it, and a dev-only route returns it (never mounted in production).
- All new endpoints are rate limited with the Story 8.1 limiter. Bokmål for the app lives in `content/`.

**Never:**
- Real mail or other external calls in tests; a new account anywhere; setting Railway variables or deploying; changing the Story 8.1 limits; tables or columns beyond the two above.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ask, known email | any letter case | 202, one mail with `<base>/glemt-passord?token=…`, hash stored, 1 h | N/A |
| Ask, unknown email | no account | 202, same body, no mail, no row | Form shows the same line |
| Mail provider fails | Resend error | 202 | Error type logged, nothing else |
| Spoofed host | `Host` / `X-Forwarded-Host` | Link still uses `APP_BASE_URL` | N/A |
| Reset | good link, 8–72 bytes | New hash, link used, `password_changed_at` set | Old password fails, new works |
| Expired link | older than 1 h | 400 `reset_link_invalid`, password unchanged | "Lenken er utløpt eller brukt. Be om en ny." |
| Used link | second use | Same | Same |
| Voided link | a newer one was asked for | Same | Same |
| Unknown or missing token | garbage, or `/glemt-passord` alone | Same | Same |
| Open a dead link | page load | The line and the button, before anything is typed | Check unreachable: the field shows, submit decides |
| Bad new password | under 8 characters, over 72 bytes | 422, link not used up | Field line |
| Old app token | issued before the reset | 401 on sync and AI | Story 6.4 flow |
| New app token | sign-in after the reset | Accepted | N/A |
| Too many asks | 4th per email, 11th per IP in an hour | 429 `Retry-After`, unknown emails alike | "For mange forsøk. Prøv igjen om litt." |
| Offline | ask or save | Nothing sent | Buddy's line from Story 6.3 |

</frozen-after-approval>

## Code Map

- `backend/alembic/versions/0005_password_resets.py` -- new.
- `backend/app/modules/identity/models.py` -- `PasswordReset`, `User.password_changed_at`.
- `backend/app/modules/identity/reset.py` -- new: making, checking and using a link; the mail text.
- `backend/app/mail.py` -- new: `ResendMailer` (httpx, so `pyproject.toml` names it) and `MockMailer`; one on `app.state`.
- `backend/app/modules/identity/router.py`, `schemas.py` -- `forgot`, `reset/check`, `reset`, and the dev router.
- `backend/app/modules/identity/service.py`, `deps.py` -- the token carries the password version it was made from (`pwd`); `current_user_id` refuses any other.
- `backend/app/config.py`, `main.py` -- `app_base_url`, `resend_api_key`, `mail_from`, two per-IP limits; mount the dev route.
- `proxy/Caddyfile`, `proxy/test-client-ip.sh` -- keep the token out of the proxy's logs.
- `frontend/src/api/identity.ts`, `features/account/forgot-password.ts` -- new calls and results.
- `frontend/src/features/account/SignInForm.tsx`, `ForgotPasswordForm.tsx` -- "Glemt passord?" under the password; also reached from the dead-link state.
- `frontend/src/app/glemt-passord/`, `app/logg-inn/`, `app/page-routes.ts` -- new pages outside the tab shell and the onboarding gate.
- `docker-compose.yml`, `docs/deploy.md` -- e2e limits, new variables.

## Tasks & Acceptance

**Execution:**
- [x] Migration, models, mail module, config
- [x] Endpoints, token version, dev route, rate limits
- [x] `backend/tests/test_password_reset.py` -- the matrix rows with a fake clock and a mock mailer
- [x] Proxy log filter with a check in `proxy/test-client-ip.sh`
- [x] Form, pages, content, with Vitest
- [ ] `frontend/e2e/reset.spec.ts` -- the whole way with the mock mail, dead link, offline

**Acceptance Criteria:**
- Given a reset on one device, when another signed-in device next syncs, then it asks to sign in again and keeps its local data.
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and the full Playwright suite pass.

## Decisions for Jens

- **Limits** (the story gives no numbers): asking for a link 3 per hour per email and 10 per hour per IP; checking and using a link 20 per hour per IP together.
- **A reset does not clear the sign-in limit.** After five wrong passwords, a reset and a sign-in can still be answered "For mange forsøk" for up to 15 minutes.
- **One endpoint more than the story lists:** `POST /api/identity/reset/check`, so a dead link says so when it is opened, not after a password is typed.
- **One page more:** `/logg-inn`, the "link to sign in" after a reset. It is the usual sign-in form, and works on a phone that has never used RepRoute.
- **Production without `RESEND_API_KEY` starts as before, but sends no mail** (one warning in the log). With a key it refuses to start without `MAIL_FROM` and an `https` `APP_BASE_URL`.
- **The mail text** is in `backend/app/modules/identity/reset.py`, since the backend is deployed without `content/`. Read it before launch.

## Implementation Notes

- Implemented directly, without a subagent.
- The dev mail route is `POST /api/identity/dev/mail` with `{"email"}`.

## Handoff

Stopped 2026-12-14 before the story was verified end to end; the session was closed. Status stays `in-progress`.

**Verified:**
- Backend, on the final code: ruff clean, pytest 162 passed.
- Frontend: lint and `tsc` clean, Vitest 958 passed, **before** the last change to `SignInForm.tsx` (`onMouseDown` on "Glemt passord?"). After it only `next build` (with its type check) ran, in the e2e image. Two earlier Vitest runs each failed one timing test in untouched code under load (`dexie-boundary`, `look-saver`).
- `proxy/test-client-ip.sh`: passed, token redacted in the access and error log.
- Migration 0005 ran on Postgres in the e2e stack.

**Last full Playwright run** (stack with the final app code, load average up to about 100 while other sessions ran tests): 491 passed, 12 failed, 1 skipped, 20.6 min. Nothing was rerun afterwards.

| Failing | Found |
|---|---|
| `reset.spec.ts:54` whole way | My mistake: the spec sent `{"to"}` to the dev mail route, which answered 422. Fixed in the spec and `docs/deploy.md`, **not rerun**. Everything before `mailedLink` passed. **The rest has never run in a browser:** a valid link, setting the password, `/logg-inn`, signing in, the used link, the old phone asking to sign in again. |
| `reset.spec.ts:144` unknown email and limit | Same field name, at the last assertion; everything before it passed. Fixed, **not rerun**. |
| `ai.spec.ts:48`, `:75`, `:106` | "Møt Buddy" heading not visible within 5 s after NESTE on Step 1 (snapshot still on Konto). Probably load. |
| `sync.spec.ts:13`, `:43` | An element not visible within the timeout. Probably load; cause not read. |
| `utseende.spec.ts:167` | `not.toHaveURL` timed out. Probably load; cause not read. |
| `xp-minimap.spec.ts:224` | A click hit the 30 s test timeout. Probably load. |
| `a11y.spec.ts:13` `/` at 320 and 1280 px (WebKit) | 30 s test timeout, no violation reported. Probably load. |
| `shell.spec.ts:379` Toast | `clock.pauseAt: Cannot fast-forward to the past`. Probably load. |

"Probably load" is a judgement from the errors, not proven: none of those ten has passed on this branch. The other two `reset.spec.ts` tests (dead link, offline) passed, as did the view checks for `/glemt-passord` and `/logg-inn`.

**Next steps:**
1. On a quiet machine, bring up the stack as under Verification and run `BASE_URL=http://localhost:8082 npx playwright test reset.spec.ts`, then the full suite.
2. Rerun `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run`.
3. Look at `/glemt-passord`, `/logg-inn` and the two forms on a 375 px screen; no screenshots were taken.
4. Grep the e2e stack's proxy log for a real reset token.
5. Tick the last task, set this spec and `sprint-status.yaml` to `review`.

## Spec Change Log

## Review Triage Log

Pass 1, 2026-12-14, inline self-review.

| Finding | Verdict | Evidence and route |
|---|---|---|
| A reset locked the link and then the User, a new request the User and then the links: on Postgres they could deadlock | medium | Found in the diff read; `use_link` now locks the User first. SQLite has no row locks, so no test shows it. |
| A token over 200 characters (a mangled link) answered 422, and the page showed nothing on save | low | Patched: no length rule, it is a dead link; row in pytest. |
| A refused send (for example an unverified domain) logged no status code | low | Patched: status code only, never the body; pytest. |
| The first tap on "Glemt passord?" after typing the email did nothing: the blur added "Velg et passord" above the button and moved it | high | Found by `e2e/reset.spec.ts`; the button no longer takes focus on mouse down, so nothing moves. |
| Blurring the email still shows "Velg et passord" before anything is submitted | low | Older behaviour of the sign-in form. Deferred. |
| The proxy's logs would hold the token: address, `Referer`, Next's route state | high | Caught while planning; redacted in the access and error log, checked by `proxy/test-client-ip.sh`. |
| A sign-in that read the old hash could sign its token after the reset | medium | Closed by binding the token to the password version; pytest. |
| Anyone who knows an email can use its three asks an hour, each voiding the owner's earlier link | low | Follows from the story's one live link and the per-email limit; the mail still reaches only the owner. Rejected. |
| A restart between the `202` and the send loses that mail | low | The User asks again. Rejected, as the fix needs a queue. |
| Railway's edge log may hold the link's address | maybe-false | Outside the app; the link is single-use and lasts 1 hour. Deferred. |
| `POST /api/identity/register` still says `email_taken` | false | Story 6.1's answer, not part of the reset; noted for Jens. |
| The mailed link opens in the phone's browser, not the Home Screen app | maybe-false | The app then asks to sign in again as designed; needs the phone test. Deferred. |

## Design Notes

A token is bound to the password it was made from, not compared by time: `iat` has whole seconds, and a sign-in that checked the old password while a reset committed would get a later `iat`. Tokens from before this story carry no version and stay valid until their User resets.

Lookup, link and mail run after the `202` is sent, so the answer takes the same time for a known and an unknown email.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- e2e on a separate stack: `docker compose -p reproute82 -f docker-compose.yml -f <override> up -d --build --wait` (proxy on 8082), then `BASE_URL=http://localhost:8082 npx playwright test` -- expected: all pass

**Manual checks (if no CLI):**
- After Jens has set up Resend and deployed: ask for a link for a real account, open the mail on the phone, set a password.
