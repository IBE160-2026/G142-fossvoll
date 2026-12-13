---
title: 'Story 4.1: Ukemål card with this Week''s progress'
type: 'feature'
created: '2026-12-13'
baseline_commit: 'f7ecb38b0a24d3efe1db29172ea294e86e05227b'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hjem shows no Weekly Goal progress, so John cannot see how many Sessions he has done this Week against his goal.

**Approach:** Add pure `rules/` Weekly Goal functions and a Ukemål card on Hjem with one pip per planned Session, the line "n av m økter denne uka", and ★ when the goal is met. Make Hjem two-column at tablet width (FR-18, UX-DR23, UX-DR42, AR-12, AR-14, AR-15, AR-18).

## Boundaries & Constraints

**Always:**
- Counting Sessions: `SessionFinished` with `loggedSetCount ≥ 1`, plus stale Sessions with ≥ 1 live Set; each counts in the ISO Week of its `SessionStarted.data.localStartDate`. Zero-Set finishes and open Sessions count nothing. Extras count: "4 av 3 økter denne uka", all pips filled.
- The goal for a Week is read only through `weeklyGoalForWeek` over all `GoalChange`s (never `loadLatestGoal`). No goal for the Week: show no card. The current Week is the ISO Week of today in the device time zone.
- Derived, never stored. Rules are pure and import no `@/data`. Sets and goals are read live, so the card updates when a Session finishes or a goal changes.
- Pips: one per planned Session (1–7), mint + ✓ when filled, outline only when empty. The card is one text-alternative group (not colour alone); met goal adds ★ (`aria-hidden`) and the pips are all full. START ØKT stays available. Bokmål in `content/ui.nb.json`.
- The HUD keeps the Level badge, empty XP bar, "til nivå n" and the description "XP får du for hvert sett. Full bar = nytt nivå." (already built; add a test if none covers it).
- Tablet 600–1023 px: scene left, Ukemål card + START ØKT right. At 375 × 812 with the longest Speech text START ØKT is fully visible without scrolling; 320 px and 200 % text have no horizontal scroll; targets ≥ 44 px.

**Never:** The streak calendar, streak line or "Fremgang ▶" (4.3), Mood (4.4), "Bytt ▶" (4.2), new stored data or event types, changing the XP bar behaviour.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Progress | Goal 3, 2 counting finishes this Week | 2 of 3 pips filled; "2 av 3 økter denne uka" | N/A |
| Goal met | Goal 3, 3 counting | All filled, ★; START ØKT enabled | N/A |
| Extra | Goal 3, 4 counting | 3 pips full; "4 av 3 økter denne uka" | N/A |
| Zero-Set | Zero-Set finish this Week | No pip filled, card unchanged | N/A |
| Stale with Sets | Unfinished, 4 h idle, ≥ 1 Set, started this Week | Counts before the answer | N/A |
| Other Week | Counting Session in an earlier Week | Not counted this Week | N/A |
| Goal change | Goal 3 → 4 this Week | 4 pips; earlier Weeks keep 3 | N/A |
| Loading / unreadable | Events not loaded or store unreadable | Card hidden (no flash of "0 av") | Hidden, no throw |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `rules/goals.ts:weeklyGoalForWeek` -- reuse for the goal of a Week. `rules/iso-week.ts:isoWeek`, `rules/local-date.ts:localDate` -- Week keys.
- `rules/session.ts` -- event types, `StaleSession`; `rules/level.ts` -- `finishesOf` pattern to mirror.
- `rules/weekly-goal.ts` (+ `.test.ts`, new) -- `countingWeeks(events, staleWithSets)` and `weeklyProgress(counts, goals, week)` returning `{ goal, count, met }`.
- `data/session.ts` -- `useSessionEvents`, `useStaleSessions` (liveSetCount); `data/goals.ts` -- add `useGoalChanges()` live hook (all `GoalChange` data, `listEvents("GoalChange")`).
- `features/hjem/UkemalCard.tsx` (new) + `HjemView.tsx` -- the card between the Speech box and START ØKT; restructure to a two-column grid at `tablet:`; `hjem.css` for pip styling. Reuse `RpgBox`, `CheckIcon`; `WeekStrip`'s `.week-pip` CSS is day-based and stays untouched.
- `features/hjem/Hud.tsx` -- verify only. `content/ui.nb.json` -- `ukemal.*` strings. `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- card and layout checks. Seed events through the existing e2e fixtures.

## Tasks & Acceptance

**Execution:**
- [x] `rules/weekly-goal.ts` + test -- pure counting and progress -- AR-12/14/15/18 rules test
- [x] `data/goals.ts` -- `useGoalChanges` live hook -- feed `weeklyGoalForWeek`
- [x] `features/hjem/UkemalCard.tsx`, `HjemView.tsx`, `hjem.css`, `ui.nb.json` -- the card, tablet two-column, strings
- [x] `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- matrix scenarios, HUD description, 375 × 812 START ØKT visible, tablet layout, 320 px, axe

**Acceptance Criteria:**
- Given Hjem with a goal, when I finish a Session with Sets, then a pip fills and the line updates without reload.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (626) and the full Playwright suite (272 passed; one known-flaky click-to-walk timing test passed on rerun). The matrix rows are covered by `rules/weekly-goal.test.ts` (counting, Week keys, extras, goal change, no goal) plus e2e (empty card, tablet layout, 375 × 812, finish fills one pip). Hidden card while loading is by construction. The e2e does not seed zero-Set or stale Sessions; the rules tests cover them. The HUD description was already asserted in `hjem.spec.ts`.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Current Week is computed at render, so a Hjem left open past Sunday midnight shows the old Week until the next data change | low | Hjem remounts on every visit; fixing needs a clock timer | reject |
| 2 | self | A `SessionFinished` without a local `SessionStarted` is not counted | low | Cannot occur on one device; rotation history has the same shape | reject |
| 3 | self | Stale Session with Sets and a finished one never double count | false | Stale list holds only unfinished Sessions | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
