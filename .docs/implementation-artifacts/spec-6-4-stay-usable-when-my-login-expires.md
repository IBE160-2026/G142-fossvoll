---
title: 'Story 6.4: Stay usable when my login expires'
type: 'feature'
created: '2026-12-14'
status: 'done'
route: 'dispatch'
baseline_commit: '35f5459b4767bf73fb948cfc5276269bf4aff1f2'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** When the 30-day login runs out or the server rejects it, sync stops quietly for ever: nothing tells the User, signing in again would restart the pull from 0, and there is no way to sign out of a phone or clear it.

**Approach:** A login that is past its `exp`, or answered with `401`, is marked expired on the device: sync pauses, everything else goes on, and Buddy asks on Hjem to sign in again. Signing in again as the same account resumes from the stored cursor and pushes the outbox. Konto gets "Logg ut", which keeps the local data unless the User confirms removing it in place.

## Boundaries & Constraints

**Always:**
- Expired is a device flag (`authExpired`) set by the sync engine on a `401` from push or pull, or before any request when the token's own `exp` has passed. While it is set the engine makes no request and `SyncRunner` does not trigger. Nothing is announced and no write, read or screen waits on it.
- The device remembers its account (`accountId` from register or login). Signing in again is allowed only as that account: the form shows the email read-only, and a login that answers a different id is refused with a line, changing nothing. Same account: the token replaces the old one, the flag clears and the stored cursor stays (a different or unknown account restarts at 0, as in 6.3). The outbox is pushed in write order, nothing dropped.
- Logout clears `authToken` and the flag but keeps `accountId`, `accountEmail` and every local record: the phone goes on working and shows as signed out in Konto. Before logging out online the engine gets one last push; a push that cannot finish does not stop the logout.
- Removing the data is a second, separate in-place step with its own confirmation naming how many changes are not synced yet; it clears every table and every device setting except `deviceId`, then reloads to onboarding. It is never the default.
- Buddy's question stays on Hjem until the User signs in or taps "Ikke nå" (decided by Jens); "Ikke nå" is remembered (`expiredDismissed`) and clears on the next sign-in. Konto always offers "Logg inn igjen" while expired.
- All strings bokmål; Konto stays one section; hit areas ≥ 44 × 44 px.

**Never:**
- No change to the server (a bad token already answers `401 unauthorized`); no token refresh or silent re-login; no password reset; no switching accounts on a device that holds another account's data without removing it first.
- No Dexie outside `src/data`; no HTTP outside `src/api`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Rejected | Push or pull answers `401` | `authExpired` set, run stops, outbox kept | Quiet |
| Expired by date | Token `exp` is past | Flag set before any request | Quiet |
| Offline or 5xx | No answer or server error | Not expired; retried later | Quiet |
| Works locally | Expired | Logging, plan, Hjem all work offline-style; outbox grows | N/A |
| Buddy asks | Expired, on Hjem | Speech box asks to sign in again, until I sign in or tap "Ikke nå" | N/A |
| Sign in again | Same account, right password | Flag clears, cursor kept, outbox pushed, pull resumes | Wrong password: the line from 6.3 |
| Other account | Login answers another id | Refused with a line, nothing changes | N/A |
| Logout | "Logg ut" | Token and flag cleared, data kept, shows signed out | N/A |
| Remove data | Second confirm | Everything but `deviceId` cleared, reload to onboarding | Failure: stays, says so |

</frozen-after-approval>

## Code Map

- `frontend/src/rules/token.ts` -- new, pure: `tokenExpiresAt(token)` reads the JWT's `exp` (ms, or `undefined`); Vitest.
- `frontend/src/data/device-settings.ts` -- add `accountId`, `authExpired`, `expiredDismissed`; `data/account.ts` -- `saveAccount`/`saveSignIn` store `accountId` and clear the flags, keep the cursor for the same account; new `markAuthExpired`, `signOut`, `removeLocalData`, `usePendingCount`; `useAccount` gains `expired` and a `signed-out` state.
- `frontend/src/sync/engine.ts` -- `token()` dep returns `null` while expired; new dep `onUnauthorized()` called on an `ApiError` with code `unauthorized`; `sync/index.ts` wires `markAuthExpired`; `sync/SyncRunner.tsx` does not trigger while expired.
- `frontend/src/features/account/sign-in.ts` -- refuse another account's login (`other-account`); `SignInForm.tsx` -- `lockedEmail`, the new refusal line.
- `frontend/src/features/hjem/HjemView.tsx` -- the Speech box asks when expired (same slot as the pending question); `features/account/ExpiredPrompt.tsx` -- new, uses `SignInForm` with "Ikke nå".
- `frontend/src/features/buddy/KontoSection.tsx` -- expired line, "Logg inn igjen", "Logg ut", the removal panel (`LogoutPanel.tsx`), the signed-out state.
- `frontend/e2e/fixtures.ts` -- `mockSync` aborts instead of answering `401` (a `401` now means expired); `e2e/expiry.spec.ts` -- new, real backend.
- `content/ui.nb.json`, `content/buddy.nb.json` + `BUDDY_LINE_CATEGORIES` -- strings and the `signin-again` Buddy line (new copy, for review).

## Tasks & Acceptance

**Execution:**
- [x] `rules/token.ts`, `data/account.ts`, `device-settings.ts` -- expiry, account id, sign-out, removal -- Vitest incl. cursor kept for the same account, signed-out state, removal keeps `deviceId`
- [x] `sync/engine.ts`, `SyncRunner.tsx` -- pause on expiry -- Vitest with fakes: `401` flags, no further request, resume after sign-in
- [x] `sign-in.ts`, `SignInForm`, `ExpiredPrompt`, `HjemView` -- ask and sign in again
- [x] `KontoSection`, `LogoutPanel` -- Logg ut, signed out, removal with confirmation
- [x] `e2e/` -- fixtures, `expiry.spec.ts`: rejected token pauses sync but logging works, sign in resumes with nothing lost, logout keeps data, removal clears and returns to onboarding

**Acceptance Criteria:**
- Given my login is rejected or past its date, then every feature keeps working, sync pauses and Buddy asks me on Hjem to sign in again.
- Given I sign in again as the same account, then sync resumes from the stored cursor and the outbox is pushed with nothing lost.
- Given Konto, then "Logg ut" sits with the email and sync status; logging out keeps my data on the phone unless I confirm removing it in place.

## Implementation Notes

Implemented directly (no subagent). No server change: a bad or run-out token already answers `401 unauthorized`.

Client: `rules/token.ts` (`tokenExpiresAt`), `data/account.ts` (`usableToken`, `markAuthExpired`, `dismissExpiredAsk`, `signOut`, `removeLocalData`; `saveAccount` and `saveSignIn` store `accountId`; `AccountState` gains `expired`, `dismissed` and `signed-out`), `sync/engine.ts` (`onUnauthorized` dep, flags on `401`), `SyncRunner` (no trigger while expired), `features/account/{ExpiredPrompt,SignInForm,sign-in}` (`lockedEmail`, `other-account`), `HjemView` (Buddy's question), `KontoSection` (expired line, "Logg inn igjen", "Logg ut", the in-place removal with its own confirmation and an unsynced count). New copy to review: Buddy line `signin-again`, `account.logout.*`, `account.remove.*`, `innstillinger.konto.expired` and `.signed-out`. `mockSync` now aborts instead of answering 401, because a 401 means "expired" from here on.

Decisions made while building: the pull cursor is kept for the same `accountId` and restarts for any other (so a re-sign-in resumes where it stopped); the phone remembers its account after "Logg ut", so only that account can sign in on it, and another login is refused with a line; one last push (at most 3 s) runs before logging out or removing, and never blocks it.

Known limits: an account whose `accountId` was not stored (signed in before this story) restarts the cursor once at its next sign-in; the unsynced count counts outbox entries, not Sets; a login the server flags as `401` for any other reason (e.g. the user was deleted) also reads as expired.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| The fake-token e2e specs would flag every account expired once `401` means expired | high (test infra) | Fixed: `mockSync` aborts the call (the engine treats that as offline). Every fixtures-based spec still passes (449 of 450 in the full run). |
| Signing in as another account on a phone that holds one would mix two Users' histories | high | Fixed: `accountId` is kept after logout and `signIn` returns `other-account` before storing anything; the form's email is read-only when locked (Vitest and the form). |
| The removal warning about unsynced changes showed only for a logged-in account | medium | Fixed: it shows whenever the outbox is not empty, including a signed-out phone; e2e asserts it in both states. |
| Logging out or removing could hang on a slow server | low | `lastPush` races the sync against a 3 s timer and a failed push never stops the logout. |
| `markAuthExpired` without a token (a 401 racing a logout) leaves a flag | low | `accountOf` reads the flag only with a token, and `signOut`/`saveSignIn` clear it. |
| An old account without a stored `accountId` restarts its cursor once at the next sign-in | low | Safe (a pull from 0 is idempotent); no way to know the account otherwise. |
| `rom.spec.ts:207` (Edge chip) failed once in the full run | false (unrelated) | A camera offset of 304.115 against 305 under load, in the known flaky room family; it passed 4 of 4 repeated alone and touches nothing this story changed. |
| Sync status says "Synket kl." after a re-sign-in before the first pull | maybe-false | The line follows `lastSyncedAt`, which only a finished run sets; e2e checks "Synket kl." after the sign-in. |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass
