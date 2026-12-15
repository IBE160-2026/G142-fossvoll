---
title: "Story 8.4: Delete my account"
type: 'feature'
created: '2026-12-15'
status: 'in-review'
baseline_commit: 'e30dda5bc33c53c2f0b91fa4c2531f8f702b28f1'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-8-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A User cannot leave: the account and everything synced stays on the server for good (NFR-5).

**Approach:** `DELETE /api/identity/account` with `{password}` removes the User and all their rows in one transaction. Innstillinger → Konto gets "Slett kontoen", a separate in-place step that offers the download first, then asks for the password and a confirmation. The phone keeps its data, without account or token, and queues every local record again.

## Boundaries & Constraints

**Always:**
- Behind Bearer (a token from before a reset is refused) and rate limited with the Story 8.1 limiter: per IP, and per User against password guessing with a stolen token.
- A wrong password deletes nothing and answers as at sign-in (`401 invalid_credentials`, the same message). A dead token is `401 unauthorized`; the app tells the two apart by code.
- One transaction deletes the Records, push subscriptions, greeting rows, password-reset rows and the User. Immediate and permanent. Other Users untouched. Logs hold the user id only.
- Nothing is deleted before the final confirmation; the confirm button is never the default (no autofocus, Enter in the password field does nothing, cancel is offered first).
- Offline, nothing is requested and Buddy says deleting needs a connection.
- After deleting, the phone keeps every local record and starts clean on account state: token, email, account id, expiry flags, cursor and last-synced gone, and every local record (tombstones, events) queued again in the outbox, once each.
- Bokmål in `content/`. Only `frontend/src/data/` touches Dexie.

**Never:**
- A migration or new table; a soft delete or grace period; any deletion against anything but the local e2e stack; a way to make a new account on an onboarded phone (not in this story).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Delete | right password | `204`; User and rows gone; old token `401`; phone: no account, outbox holds every record | Line "Kontoen er slettet. Dataene på denne telefonen er beholdt." |
| Wrong password | wrong one | `401 invalid_credentials`; nothing deleted | "Feil passord. Ingenting er slettet." |
| Other Users | two accounts | the other's rows and login intact | N/A |
| Too many | 11th per IP in an hour, or 6th per User in 15 min | `429 Retry-After`; nothing deleted | "For mange forsøk. Prøv igjen om litt." |
| Login run out | `401 unauthorized`, or no usable token | login flagged expired; nothing deleted | "Innloggingen har gått ut. Logg inn igjen for å slette kontoen." |
| Offline | no connection | nothing requested; Buddy line `delete-offline` | Local data untouched |
| Server error | 5xx | nothing changed locally | "Kunne ikke slette kontoen. Ingenting er slettet. Prøv igjen." |
| Other device | next sync after deletion | `401`, expired-login flow; sign-in gives "Feil e-post eller passord."; "Fjern dataene her" works | N/A |

</frozen-after-approval>

## Code Map

- `backend/app/modules/identity/router.py`, `schemas.py` -- `DELETE /account`, `DeleteAccountRequest`; copy `_limit_export` for the per-IP limit.
- `backend/app/modules/identity/service.py` -- `verify_password`; `deps.py` stays as is (a deleted user already fails `session.get`).
- `backend/app/modules/{sync,push,identity}/models.py` -- `Record`, `PushSubscription`, `PushGreeting`, `PasswordReset`; SQLite tests enforce no FK, so delete each table explicitly.
- `backend/app/config.py`, `docker-compose.yml`, `docs/deploy.md` -- `RATE_LIMIT_DELETE_PER_IP` (10, e2e 1000).
- `frontend/src/api/client.ts`, `identity.ts` -- `deleteJson`, `deleteAccount`.
- `frontend/src/data/account.ts` -- `leaveDeletedAccount()`; `markAuthExpired` ignores a phone without a token (a late 401 must not flag a deleted account).
- `frontend/src/features/account/delete-account.ts`, `DeleteAccountPanel.tsx` -- the call and the two steps; reuse `DownloadData`, `LimitedLine`, `FocusedLine`, `TextField`.
- `frontend/src/features/buddy/KontoSection.tsx` -- button "Slett kontoen" for an account with a working login (as the download), panel state.
- `content/ui.nb.json`, `content/buddy.nb.json`, `frontend/src/content/index.ts` -- strings, `delete-offline`.

## Tasks & Acceptance

**Execution:**
- [x] Endpoint, schema, limits, config, compose, deploy doc
- [x] `backend/tests/test_delete_account.py` -- every row gone, other User intact, wrong password, 401 after, token before a reset, both limits, log
- [x] `data/account.ts` `leaveDeletedAccount` + Vitest; `delete-account.ts` + Vitest (every result)
- [x] `DeleteAccountPanel`, Konto wiring, content
- [x] `frontend/e2e/delete.spec.ts` -- two contexts, flow order, nothing deleted before the confirmation, wrong password, offline, server error

**Acceptance Criteria:**
- Given an account with logged Sets on two devices, when I delete it on one, then the other's next sync gets `401`, signing in there fails with the usual line, and it can remove its data in place.
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Implemented directly, without a subagent. No migration: the four dependent tables are deleted explicitly (SQLite in tests enforces no foreign keys; `password_resets` also cascades).
- Added beyond the spec's Code Map: `markAuthExpired` ignores a phone without a token, so a sync that was in flight during the deletion cannot flag a login the phone no longer has.

## Spec Change Log

## Review Triage Log

Pass 1, inline self-review.

| Finding | Verdict | Evidence and route |
|---|---|---|
| A sync in flight during the deletion would get `401` and set `authExpired` on the account-less phone; `saveAccount` does not clear it | medium | Fixed: `markAuthExpired` returns without a token; Vitest "a late refusal". |
| Enter in the password field would delete (a form default) | high | No `<form>`; Enter is prevented; e2e presses Enter and checks the server still holds the rows. |
| Wrong password and dead login share `401` | medium | Told apart by code (`invalid_credentials` vs `unauthorized`); Vitest and e2e cover both. |
| Per-User limit counts successful deletes too | low | Harmless: the account is gone after the first. |
| Another device's pull in flight when the rows go | low | A push/pull after the commit gets `401` (user missing); a request mid-transaction at worst gets a 500 and retries. |

## Handoff

**Verified, on the final code:**
- Backend: ruff and format clean, pytest 229 passed (11 new in `test_delete_account.py`).
- Frontend: eslint, `tsc` clean, Vitest 1121 passed (5 new in `account.test.ts`, 8 in `delete-account.test.ts`).
- Playwright against the isolated stack: `delete.spec.ts` 3 passed; `innstillinger`, `expiry`, `export`, `signin`, `sync`, `account`, `a11y`, `shell` 130 passed (2 workers). The full suite is run once at the end of Epic 8.

**Unverified:** deletion on production Postgres (foreign keys and cascade there), a real phone.

## Design Notes

- **Two steps.** Step 1 says what is deleted ("Dette sletter kontoen og alt som er synket. Det kan ikke angres."), offers `DownloadData`, and has "Fortsett" and "Avbryt". Step 2 asks for the password; the red-flag button is "Ja, slett kontoen". The password is held in state only until the call.
- **Per-User limit** of 5 per 15 minutes (as sign-in's per email) because a stolen token alone must not allow guessing the password. The story gives no numbers.
- **No push before deleting**: the whole local history is requeued for a later account anyway.
- **Gap, not fixed:** an onboarded phone in account state `none` only offers "Logg inn"; making a new account there is not built. The outbox is ready for it.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest -q` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- e2e on the separate stack, `BASE_URL=http://localhost:8087 npx playwright test delete` -- expected: pass
