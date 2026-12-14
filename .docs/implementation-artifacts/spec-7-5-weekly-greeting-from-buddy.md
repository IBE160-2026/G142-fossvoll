---
title: 'Story 7.5: Weekly greeting from Buddy'
type: 'feature'
created: '2026-12-14'
status: 'in-review'
route: 'dispatch'
baseline_commit: '664c95bab9a4d059ff78a405c6605d03f770bf8b'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buddy never reaches the User outside the app. FR-27 wants one optional, friendly Monday message, and nothing yet asks for it, stores it, subscribes a device or sends it.

**Approach:** Buddy asks once on Hjem after the first finished Session with Sets; the opt-in lives in synced `UserSettings` (`weeklyGreeting`) and a Varsler toggle changes it. A signed-in, opted-in device registers a Web Push subscription with a new backend `push` module; a 15-minute cron job sends one greeting per local Week (VAPID, or a deterministic mock without keys).

## Boundaries & Constraints

**Always:**
- Ask copy: "Vil du ha en hilsen fra meg hver mandag?" [Ja takk] [Nei takk]. Ja takk requests notification permission from that tap; granted stores `weeklyGreeting: true`, denied or Nei takk stores `false`. Asked once = `weeklyGreeting` is set.
- Varsler toggle on = opted in and permission not denied. Browser-denied shows off with the sub-line "Slått av i nettleseren."; iPhone Safari outside the Home Screen shows off with an install hint; unsupported browsers show the row off with a plain hint.
- One migration with only `push_subscriptions` and `push_greetings` (unique user + ISO week). Only the weekly greeting exists: payload is title and body from the reviewed set in `content/`; same text whether last Week was full or empty.
- Due when the User's local time (`UserSettings.timeZone` from `records`) is a Monday at or after 08:00, `weeklyGreeting` is true, a subscription exists and no row for that ISO week. The week is claimed before sending; a run that delivers nothing releases the claim; 404/410 endpoints are deleted.
- Without `VAPID_PRIVATE_KEY`/`VAPID_PUBLIC_KEY` a mock sender records sends (log + in-memory list) and the config route serves a fixed public test key. No keys in the repo.
- Greeting lines live in `content/buddy.nb.json`; the backend keeps a synced copy with a staleness test (as `content_ids.json`).

**Never:**
- Another notification type, a reminder, an in-app push UI beyond the ask and the row, a Railway write command, real keys, or a new migration touching existing tables.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First finished Session with Sets | `weeklyGreeting` unset, back on Hjem | Buddy asks once with two buttons | Any answer sets the field; never asked again |
| Ja takk, granted | signed in | `true`, subscription POSTed | Offline: registers when back online |
| Ja takk, denied | permission blocked | `false`, Buddy says it is blocked | N/A |
| Monday 08:00 Oslo | 06:59Z (winter), not sent this week | one send, one `push_greetings` row | N/A |
| Second run, same week | row exists | nothing sent | N/A |
| Tuesday, never sent | local day is not Monday | nothing sent | N/A |
| Two zones | Oslo vs Auckland | each due at its own local 08:00 | invalid zone: skipped |
| Endpoint gone | push service 410 | subscription deleted, claim released | N/A |
| Opted out | `weeklyGreeting` false | nothing sent; device unsubscribes | N/A |

</frozen-after-approval>

## Code Map

Backend (`backend/`):
- `app/modules/push/` (new: `models.py`, `schemas.py`, `router.py`, `service.py`, `sender.py`, `cron.py`, `greetings.json`) -- `GET /api/push/config`, `POST /api/push/subscribe|unsubscribe` (Bearer via `identity.deps.current_user_id`), due-user logic, `PushSender` (pywebpush in a thread / mock).
- `alembic/versions/0004_push.py` (down `0003`), `alembic/env.py` and `tests/conftest.py` import the models; `app/config.py` `vapid_*`; `app/main.py` router and `app.state.push_sender`.
- `scripts/sync_push_content.py` + `tests/test_push_content.py` -- the snapshot and its staleness test. `tests/test_push.py` -- zones, DST, duplicates, release, routes.
- `pyproject.toml`: `pywebpush`, `tzdata` (slim images lack zoneinfo).

Frontend (`frontend/src/`):
- `data/db.ts` `UserSettings.weeklyGreeting`, `data/device-settings.ts` `pushEndpoint`; `api/push.ts` (the only HTTP).
- `rules/push-payload.ts` (pure, tested) and `sw.ts` `push` + `notificationclick`.
- `features/push/` -- `push-client.ts` (support, permission, enable, disable, reconcile), `use-weekly-greeting.ts`, `PushRunner.tsx` mounted in `app/layout.tsx`, `WeeklyAsk.tsx`.
- `features/hjem/speech.ts` new kind `weekly-ask` (after expired-login), `HjemView.tsx`; `features/buddy/InnstillingerView.tsx` Varsler section (reuses `Toggle`'s `hint`); `content/ui.nb.json`, `content/buddy.nb.json`; `docs/deploy.md`.
- `e2e/varsler.spec.ts` (stubbed `Notification` and `PushManager`, real backend).

## Tasks & Acceptance

**Execution:**
- [x] Backend module, migration, config, tests, content snapshot and script
- [x] Content lines and ui strings; `rules/push-payload.ts`, `sw.ts`
- [x] `api/push.ts`, `features/push/*`, Hjem ask, Varsler row, layout
- [x] e2e, Vitest, `docs/deploy.md`

**Acceptance Criteria:**
- Given my first finished Session with a Set, when I am on Hjem, then Buddy asks once and my answer is stored in `UserSettings`.
- Given opted in, signed in and permission granted, then the device's subscription reaches the backend; opting out removes it.
- Given pytest, then zones, DST, duplicates, non-Mondays, opt-out, gone endpoints and the mock all pass, and the content snapshot is checked.
- Given Varsler with permission denied, then the toggle is off with "Slått av i nettleseren.".
- Given CI, then ruff, pytest, lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Migration `0004_push` has `down_revision = "0003"`; Epic 8's password-reset migration is also numbered 0004 on another branch, so one of the two needs its `down_revision` re-pointed on merge.
- Backend: `app/modules/push/` (`models`, `schemas`, `router`, `service`, `sender`, `greetings`, `cron`). The job is `python -m app.modules.push.cron`; `send_due_greetings` claims the `(user, week)` row first, sends, deletes 404/410 subscriptions and releases the claim when nothing was delivered. `POST /api/push/subscribe|unsubscribe` answer 204, so `api/client.ts` now returns `undefined` for a 204. New env: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (one key alone is refused at start). New dependencies `pywebpush`, `tzdata`.
- Content: greeting lines are `weekly-greeting` (5 lines, the first is "Ny uke! Buddy har vannflaska klar.") plus `weekly-greeting-title`, `weekly-ask/yes/no/blocked` in `content/buddy.nb.json`; the backend copy `greetings.json` is built by `scripts/sync_push_content.py` and checked by `tests/test_push_content.py`.
- Client: `UserSettings.weeklyGreeting` (synced), device setting `pushRegistered` (`<account>:<endpoint>`). `PushRunner` (layout) subscribes an opted-in, signed-in, online, permitted device and unsubscribes an opted-out one; permission is only ever asked from a tap (`enableWeeklyGreeting`). `sw.ts` handles `push` and `notificationclick` through `rules/push-payload.ts` (relative import, the worker bundle has no `@/`).
- The Varsler switch is on only where this browser has granted permission, so an opt-in made on another phone shows off here until it is turned on.
- `e2e/fixtures.ts` stubs `Notification.permission` as denied for every spec, so the new question stays out of other specs' Hjem; `varsler.spec.ts` stubs `Notification` and `PushManager` itself.
- Not verified: real push delivery (no VAPID keys, no push service in the sandbox), iPhone Home Screen behaviour, the Railway cron job (documented in `docs/deploy.md`, not created).

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents, per Jens's standing choice).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | e2e | `innstillinger.spec.ts` counted every `.toggle-state` and met the new Varsler switch | low | Failed in the full run, passes serially after scoping the locator to "På denne telefonen" | fixed: test |
| 2 | e2e | The new stub let `requestPermission` flip a blocked permission to granted | low | Test-only: a real browser never re-prompts | fixed: stub |
| 3 | self | Switch showed on for an opt-in made on another phone though this browser had no permission or subscription | medium | An off-and-on dance would have been needed to subscribe this device | fixed: on only when permission is granted |
| 4 | self | Two stacked buttons push Hjem's caption strip under the Tab bar until scrolled | low | Same as the longer password prompt; page scrolls | reject |
| 5 | self | Mock-mode public key lets a real browser subscribe with a key that sends nothing | low | Needed so one client path works locally; documented | reject |

Full chromium run: 428 passed, 1 failed (#1); serial rerun passed. Backend 132 passed (ruff clean), Vitest 1034 passed.

## Design Notes

- Intent gaps settled from the docs: a late greeting would say "Ny uke!" on a Wednesday, so a send is due only on the local Monday itself, from 08:00 (alternative: any time after Monday 08:00; one line in `is_due`). Opt-in is read from the synced record as well as the subscription, so an opt-out on another device stops sends at once; no record or bad zone means no send.
- A subscription belongs to a device; the opt-in is the account's. `PushRunner` reconciles: opted in plus granted permission plus token registers this device, opted out unsubscribes it.
- Decisions the user may want to revisit: the late-greeting rule above; Ja takk refused by the browser stores `false` (asked once) instead of staying unanswered; no `FEATURE_PUSH`/`NEXT_PUBLIC_FEATURE_PUSH` flag (the mock already makes keys optional); the question is skipped when the browser already blocks notifications or cannot do push (iPhone outside the Home Screen reads the hint in Innstillinger instead).
- Mock public key is a throwaway P-256 point (no private half kept); sends stay mocked.

## Verification

**Commands:**
- `cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest` -- expected: pass
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `BASE_URL=http://localhost:8087 npx playwright test --project=chromium` -- expected: pass
