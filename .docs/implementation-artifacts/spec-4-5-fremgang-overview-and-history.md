---
title: 'Story 4.5: Fremgang overview and history'
type: 'feature'
created: '2026-12-13'
baseline_commit: 'fab89a217f383e2f7e63993969dfde9a79b69410'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Fremgang tab is a placeholder, so John cannot see his Level or what he has done.

**Approach:** Replace the placeholder with the Level badge plus "n økter fullført" and a newest-first list of finished Sessions. With no Sessions it shows two empty chart frames, Buddy's line and START ØKT (FR-18, FR-20, UX-DR34).

## Boundaries & Constraints

**Always:**
- Derived live, never stored. The Level is `rules/level`; "n økter fullført" is the number of finishes with `loggedSetCount ≥ 1` (Level − 1). The list holds every finished Session, zero-Set ones too, newest start first. Open and stale unfinished Sessions are not listed.
- Row (≥ 44 px, `<li>` in a `<ul>`): Workout name (`workoutName` of the snapshot), "Ons 25. nov · 52 min · 6 øvelser" (bokmål weekday and month from `localStartDate`; `sessionMinutes`; the snapshot's Exercise count, "1 øvelse" when one), and "+320 XP" (`sessionXp` of the Sets ever logged in the Session, tombstones included, so editing or deleting a Set never lowers it).
- A zero-Set row shows "Ingen sett" in place of the count, in neutral ink with no warning color or icon, and no XP figure (it earned none).
- No Sessions: two empty chart frames (weight, Sessions per Week; their content is Story 4.6), Buddy's line "Etter første økt tegner jeg den første streken." and START ØKT, which starts the next Workout exactly as Hjem's button does (shared code, not a copy). A Session that is only open (no finish yet) still counts as no history.
- The Hjem "Fremgang ▶" link and the Tab bar already point to `/fremgang`. Rows stay non-interactive (Story 4.7 makes them open Økt-detalj). Bokmål in `content/ui.nb.json`; 320 px, 200 % text, axe clean; one `<h1>` as focus target.

**Never:** Charts and their data (4.6), row tap or Økt-detalj (4.7), storing anything, new event types, red/✗/warning styling for rest or zero-Set.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| History | 3 finishes with Sets | Level 4, "3 økter fullført", 3 rows, newest first | N/A |
| Zero-Set | Finish with 0 Sets | Row says "Ingen sett", neutral, no XP | N/A |
| Deleted Set | Sets logged, one deleted later | Row XP unchanged | N/A |
| Empty | No finished Session | Empty frames, Buddy line, START ØKT | N/A |
| Only zero-Set | Only zero-Set finishes | Level 1, "0 økter fullført", zero-Set rows | N/A |
| One exercise | Snapshot with 1 Exercise | "1 øvelse" | N/A |
| Loading | Data not loaded | Nothing flashes: no empty state | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `app/(tabs)/fremgang/page.tsx` -- replace the placeholder with `<FremgangView />`; drop `screen.fremgang.placeholder` from `content/ui.nb.json` if unused.
- `features/fremgang/FremgangView.tsx`, `HistoryRow.tsx`, `ChartFrame.tsx` (new) -- view, row, empty frame. Reuse `features/kit/LevelBadge`, `RpgBox`, `SpeechBox`, `ButtonPrimary`, `Buddy`.
- `rules/history.ts` (+ test, new) -- pure `historyRows(events, earnedBySession)`: newest first, `{id, name, localStartDate, minutes, exerciseCount, loggedSetCount, xp}`; reuse `rules/session.ts` types, `rules/finish.ts:sessionMinutes`, `rules/xp.ts:sessionXp`, `rules/workout-name.ts`, `rules/level.ts`. Date label formatter beside it (`Intl` nb-NO, fixed time zone, capitalized weekday).
- `data/sets.ts` -- add `useEarnedSetCounts()`: Map sessionId → count over `db.sets` (tombstones included), like `countEarnedSets`; `data/session.ts:useSessionEvents`.
- `features/hjem/HjemView.tsx:start` -- extract the START ØKT logic (next Workout from `usePlan`, `startOrResumeSession`, `router.push("/rom")`) into a shared hook, used by Hjem and Fremgang.
- `content/buddy.nb.json`, `content/index.ts` (category `fremgang-empty`), `content/content.test.ts`; `ui.nb.json` keys for the row text, counts and frames.
- `e2e/fremgang.spec.ts` (new), `e2e/a11y.spec.ts`, `e2e/shell.spec.ts` (placeholder text); seed with `e2e/seed.ts` (add Sets and a zero-Set finish helper).

## Tasks & Acceptance

**Execution:**
- [x] `rules/history.ts` + test -- rows, ordering, XP, labels -- matrix rules
- [x] `data/sets.ts` + test, shared start hook, `HjemView.tsx` -- earned counts and one START ØKT path
- [x] `features/fremgang/*`, `page.tsx`, `content/*` -- view, empty state, strings
- [x] `e2e/*` -- history, zero-Set, empty, a11y, update the placeholder checks

**Acceptance Criteria:**
- Given finished Sessions, when I open Fremgang, then I see the Level badge, "n økter fullført" and the rows described above, newest first.
- Given no Sessions, when I open Fremgang, then the empty frames, Buddy's line and START ØKT show, and START ØKT opens the room on the next Workout.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (684) and the full Playwright suite (297) pass. New: `rules/history.ts` (`historyRows`, `dateLabel`), `useEarnedSetCounts` in `data/sets.ts`, `features/hjem/use-start-session.ts` (shared START ØKT, used by Hjem and Fremgang), `features/fremgang/*`, the `fremgang-empty` Buddy line, `e2e/fremgang.spec.ts`. `e2e/seed.ts` `seed` takes an optional `loggedSetCount`. The e2e seeds Sessions with no Sets in the store, so the row XP falls back to the frozen count (3 × 15 + 50 = 95); the deleted-Set case is covered in `rules/history.test.ts`. The unused `screen.fremgang.placeholder` string was removed from `ui.nb.json`.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | A stale unfinished Session with Sets is not in the history | low | Spec: open and stale unfinished Sessions are not listed | reject |
| 2 | self | Row XP falls back to the frozen count when the Set store has no rows | low | Only for synced or seeded data; real finishes always have Sets | reject |
| 3 | self | The e2e rows show "0 øvelser" and "1 min" (seeded snapshots) | low | Seed data only; the 1-exercise and minutes cases are in `rules/history.test.ts` | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
