---
title: 'Story 1.11: Zero-Set finishes and stale Sessions'
type: 'feature'
created: '2026-12-11'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'b1ee74d691109676b77494410736c561874c3214'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ending a Session with no Sets works, but Hjem shows only the normal greeting, not Buddy's kind zero-Set line. A Session left unfinished stays "open" forever, so START ØKT keeps reopening yesterday's room and no one asks what to do with it.

**Approach:** Add the AD-18 Session state rule (finished / stale / open, at most one open) in `rules/`, with tests. On Hjem, a stale Session with Sets asks Fortsett / Avslutt og lagre, and a stale zero-Set one closes silently. The zero-Set Avslutt returns to Hjem with Buddy's line as the one status message (FR-14, UX-DR31, AR-18, AD-18).

## Boundaries & Constraints

**Always:**
- **State rule (`rules/session.ts`, pure):** activity = the latest of the Session's start, and each of its Sets' `loggedAt` and `updatedAt` (edits and deletes count). Stale = unfinished with `now − activity > 4 h`. Open = the newest unfinished Session if it is not stale. Every other unfinished Session is stale. Nothing is written.
- **START ØKT is free again** when the newest unfinished Session is stale: `startOrResumeSession` starts a new Session instead of reopening it.
- **Stale check (Hjem, once the plan and events have loaded):** only the newest-first stale Sessions are handled, one at a time.
  - **0 live Sets:** close it silently with `finishZeroSetSession` (its `finishedAt` = last activity, or the start if none). No dialog, no status, no line.
  - **≥ 1 live Set:** Choice dialog "Hei John! Økta di fra i går står fortsatt åpen. Fortsett eller avslutt og lagre?" [Fortsett økta] [Avslutt og lagre] (Fortsett first, with focus). Fortsett goes to `/rom` on that Session (same station, via the 1.5 resume), where it stays stale until a Set is logged. Avslutt og lagre goes to `/rom` and runs the normal finish at once (no end-early dialog): the same animation and Finish view as 1.10.
  - Esc or a tap outside = Fortsett.
- **Zero-Set Avslutt (Rom → Hjem):** Hjem's Speech box shows Buddy's `zero-set` line (the no-name variant, as the greeting does until Epic 2) instead of the greeting or the Home Screen invite. The same text is the one status message, and focus is on the Hjem `<h1>` (existing `RouteFocus`). The line lives only in memory: a reload or a later visit shows the greeting.
- No XP, Level, Level-up card or heart. Nivå, the XP bar and the rotation are unchanged, so START ØKT offers the same Workout again (`toRotationHistory` already ignores a zero-Set finish).
- All strings go in `content/ui.nb.json`. "John" is the fixed persona name, as in the other Norwegian copy.

**Never:**
- Writing for a stale Session with Sets (only the User's answer finishes it). Counting its Week (Epic 4). A new Dexie version, route or event type. Name entry (Epic 2).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Zero-Set Avslutt | open, 0 Sets, Avslutt | `SessionFinished` `loggedSetCount: 0`, Hjem with the zero-Set line, one status, focus on `<h1>`, same Workout offered | write fails → stay, error logged |
| Fortsett | same, Fortsett / Esc | dialog closes, nothing written, Buddy stays | N/A |
| Stale, Sets | 3 Sets, last activity 5 h ago, open Hjem | dialog; START ØKT starts a new Session | N/A |
| Fortsett (stale) | same, Fortsett økta | `/rom`, Buddy at the newest Set's station, nothing written | N/A |
| Avslutt og lagre | same | `/rom`, finish with 3 Sets, celebration, then Hjem "Nivå 2" | write fails → leaves to Hjem, error logged |
| Stale, 0 Sets | no Sets, started 5 h ago | closed silently, no dialog, rotation unchanged | write fails → retried next open |
| Within 4 h | last activity 3 h 59 min ago | no dialog, START ØKT returns to the same station | N/A |
| Two unfinished | older one with Sets, newer one open | newer is open, older is stale (dialog) | N/A |
| Edit counts | Set edited 1 h ago, logged 6 h ago | not stale | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/rules/session.ts` -- `openSession(events)` is the "newest unfinished" (the room keeps using it, so Fortsett can reopen a stale Session). Add `STALE_AFTER_MS`, `sessionState`-style helpers (`staleSessions`, `currentOpenSession`) taking `now` and a `lastActivity` map. Tests in `session.test.ts`.
- `src/data/session.ts` -- `startOrResumeSession` (`:58`) must ignore a stale Session. Add `lastActivityBySession()` (Sets via `db.sets`), `useStaleSessions()` and `closeStaleZeroSet`. Reuse `finishZeroSetSession` (add an optional `finishedAt`). Tests in `session.test.ts` (data).
- `src/features/hjem/HjemView.tsx` -- stale effect, `ChoiceDialog` (`kit/ChoiceDialog.tsx`), zero-set line and status. `Hud.tsx` stays as is.
- `src/features/rom/RomScreen.tsx` -- `finish()` (`:~210`) sets the Hjem notice before `router.replace("/")`. On arrival with a finish request for this Session it runs `finishWithSets()` once Sets have loaded.
- New `src/features/hjem/notices.ts` -- tiny in-memory store: `zero-set` notice and a `finishOnArrival` Session id (peek and clear, never consumed in render).
- `content/ui.nb.json`, `src/content/content.test.ts` -- new `hjem.stale.*` strings. `content/buddy.nb.json` already has `zero-set`.
- `e2e/room.ts`, `e2e/rom.spec.ts` -- helpers and the existing zero-Set test to extend; new `e2e/stale.spec.ts` (back-date events and Sets through IndexedDB).

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/session.ts` + `session.test.ts` -- state rule: finished, stale after 4 h (exactly 4 h is not stale), open, one open, older are stale, edits count, stale writes nothing, a stale Session with Sets counts in its start Week.
- [x] `src/data/session.ts` + tests -- activity query, stale hook, stale-aware start, silent close at last activity.
- [x] `content/ui.nb.json`, `content.test.ts` -- stale dialog strings.
- [x] `src/features/hjem/notices.ts`, `HjemView.tsx`, `RomScreen.tsx` -- dialog, silent close, zero-Set line and status, finish on arrival.
- [x] `e2e/stale.spec.ts`, `e2e/rom.spec.ts` -- the matrix rows: line, one status, focus, rotation, dialog, Fortsett, Avslutt og lagre, silent close, within 4 h, axe on the dialog.

**Acceptance Criteria:**
- Given a zero-Set Session, when John taps Avslutt, then Hjem shows Buddy's zero-Set line as the one status message with focus on the `<h1>`, and Nivå and START ØKT are unchanged.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- `rules/session.ts`: `currentOpenSession`, `staleSessions` (with `lastActivityAt`), `STALE_AFTER_MS`. `openSession` stays "newest unfinished" for the room.
- `startOrResumeSession` reads Set activity before its write transaction, so a start never takes a `sets` write lock (the 1.7 commit-timing e2e counts those).
- `HjemView` closes stale zero-Set Sessions silently at their last activity and asks for the newest stale one with Sets. Fortsett / Esc / outside go to `/rom`; Avslutt og lagre sets `requestFinishOnArrival` and `RomScreen` finishes on load (deferred one tick for the lint rule on set-state-in-effect).
- Zero-Set notice lives in `features/hjem/notices.ts` (in memory). Verified: Vitest 352, lint, tsc, Playwright 188.

## Spec Change Log

## Review Triage Log

Pass 1: inline self-review of the diff (no review subagents were launched; none were requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Staleness is not re-evaluated by the clock alone, only when data changes or Hjem mounts | low | The rule runs on every Hjem open (AC: "next open the app"). A tab left open past 4 h shows the dialog on its next mount | reject |
| 2 | self | Avslutt og lagre on a Session whose Sets were all deleted meanwhile leaves the room open | low | `finishWithSets` rejects 0 live Sets (the zero-Set path stays separate). Reachable only with a cross-tab delete, and the room's Back still offers the zero-Set finish | reject |
| 3 | self | `startOrResumeSession` reads activity before its transaction, a tiny race with a Set write | low | A Set logged in that window only makes the Session more active. The worst case is one stale-looking start that the next tap corrects | reject |

## Design Notes

- **Why the room keeps "newest unfinished":** a stale Session is not open for START ØKT, but Fortsett must still reach it. The state rule decides who is open, and `/rom` loads by id intent, not by a stored flag.
- **Notices in memory:** the zero-Set line and the finish request survive a client-side route change only. A reload shows the greeting and never replays a finish.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
