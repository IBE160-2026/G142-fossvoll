---
title: "Story 8.2: Forgot my password"
type: 'feature'
created: '2026-12-14'
status: 'done'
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
- [x] `frontend/e2e/reset.spec.ts` -- the whole way with the mock mail, dead link, offline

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

Resumed 2026-12-15 and closed. The earlier hand-off (a Playwright run with 12 failures under machine load) is replaced by this.

**Verified, on the final code:**
- Backend: ruff and format clean, pytest 211 passed (includes the new `test_the_repo_has_exactly_one_alembic_head`).
- Frontend: eslint, `tsc` clean, Vitest 1094 passed.
- Playwright against the isolated stack (migration 0005 applied, `/api/health` revision `0005`), 2 workers: `reset.spec.ts` 4 passed (the whole way, in a browser, for the first time); `account`, `expiry`, `signin`, `onboarding`, `a11y` (Chromium and WebKit iPhone), `shell` 179 passed; `ai`, `sync`, `utseende`, `xp-minimap`, `innstillinger` 45 passed. The ten earlier failures (`ai`, `sync`, `utseende`, `xp-minimap`, `a11y` WebKit, `shell` Toast) all passed on this quiet machine, so they were load; nothing needed a serial rerun. The full suite is run once at the end of Epic 8.
- `proxy/test-client-ip.sh` passed. A real reset token and the account emails were grepped for in the e2e stack's proxy, backend and frontend logs: none found.
- 375 px screenshots of the sign-in form with "Glemt passord?", the ask form, its answer, the new-password page (empty, too short, done, dead link) and `/logg-inn` were read; nothing needed a fix.

**Unverified:** a real Resend mail (no key; the mock is used), the link opened on a real phone, Railway's edge log.

## ## Spec Change Log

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

Pass 2, 2026-12-15, inline self-review while closing (the project's rule is no review subagents on stories). The only code change since Pass 1 is a pytest for one Alembic head; the rest is evidence.

| Finding | Verdict | Evidence and route |
|---|---|---|
| Two heads would break the deploy check, and `test_the_repo_has_one_newest_revision` only fails indirectly (Alembic raises) | low | Patched: `test_the_repo_has_exactly_one_alembic_head` names the cause. |
| The text field's focus ring overlaps the label by a pixel or two (seen on the new forms at 375 px) | low | Shared `TextField`, on every screen; not caused by this story. Deferred. |
| `/logg-inn` shows "Logg inn" as `h1` and as the form's legend | low | Shared `SignInForm`; harmless for a screen reader (a heading and a group name). Rejected. |

## Design Notes

A token is bound to the password it was made from, not compared by time: `iat` has whole seconds, and a sign-in that checked the old password while a reset committed would get a later `iat`. Tokens from before this story carry no version and stay valid until their User resets.

Lookup, link and mail run after the `202` is sent, so the answer takes the same time for a known and an unknown email.

Choices made without Jens (2026-12-15), each with the alternative:
- The mail text was read and kept as it is: plain bokmål, "Hei!", the link, "Lenken virker i 1 time og kan brukes én gang.", and the line for someone who did not ask. The alternative is a RepRoute-branded HTML mail; plain text was kept as it cannot break in a mail client.
- "Hvis e-posten finnes, har vi sendt en lenke." stays word for word, since the epic names it, although "Hvis e-postadressen har en konto" reads more naturally.
- At 375 px the new pages are the plain screen with one `h1` box and the form, with no back link on `/glemt-passord` (the link after a reset and the dead-link button lead on). The text field's focus ring overlaps the label by a pixel or two; that is the shared `TextField`, seen on every screen, and not changed here.
- `/logg-inn` shows "Logg inn" twice (the `h1` and the form's legend), as the legend belongs to the shared form.
- A test fails if `alembic heads` ever shows more than one head (`backend/tests/test_check_deploy.py`), the Epic 7 retro action.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- e2e on a separate stack: `docker compose -p reproute82 -f docker-compose.yml -f <override> up -d --build --wait` (proxy on 8082), then `BASE_URL=http://localhost:8082 npx playwright test` -- expected: all pass

**Manual checks (if no CLI):**
- After Jens has set up Resend and deployed: ask for a link for a real account, open the mail on the phone, set a password.
