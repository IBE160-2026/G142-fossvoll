---
title: 'Story 4.2: Pick another Workout with "Bytt ▶"'
type: 'feature'
created: '2026-12-13'
baseline_commit: '0a3d393f5dc3ab80f43d6ab4f188bce0d629974a'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** John can only start the rotation's next Workout from Hjem, so he cannot adapt to the day or start one of his own Workouts.

**Approach:** Add a "Bytt ▶" control in the caption strip that opens a "Velg økt" Picker sheet. A pick changes what START ØKT starts, and the Session is stored with `source: "switch"` so the rotation is untouched (FR-18, UX-DR4, UX-DR14, AR-17).

## Boundaries & Constraints

**Always:**
- The caption strip reads "Neste: <Workout>" with a standalone "Bytt ▶" control of at least 44 px inside the cream strip. It appears only when there is a Workout to start. After a pick the strip names the picked Workout.
- The Picker sheet "Velg økt" is a native modal `<dialog>`. Menu rows are grouped under "Fra planen" (the rotation's next row marked "Neste") and "Dine økter" (own Workouts; the group is left out when there are none). Focus starts on the current choice. Tapping a row picks it and closes the sheet. The close icon, Esc or a tap outside changes nothing. Focus returns to "Bytt ▶" in every case.
- The pick lives in Hjem's component state only: it is never stored, and it resets on leaving Hjem and after a START ØKT. It is dropped if its Workout is gone from the plan.
- START ØKT with a pick starts a Session on that Workout's snapshot with `source: "switch"`; with no pick the source stays `"rotation"`. A Session already open is still reopened (no new Session). Switch Sessions never advance the rotation (the existing rules test in `rules/rotation.test.ts` stays green).
- Bokmål in `content/ui.nb.json`; 44 px targets, 320 px, 200 % text, axe clean, keyboard-only works. START ØKT keeps its position and stays visible at 375 × 812.

**Never:** Changing rotation rules, writing the pick to storage or settings, new event types, a one-off "Bytt" outside Hjem, editing Workouts from the sheet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Tap "Bytt ▶" | Sheet "Velg økt"; focus on the current choice (next, or the earlier pick) | N/A |
| Pick | Tap another row | Sheet closes, caption "Neste: <picked>", focus on "Bytt ▶" | N/A |
| Cancel | Close icon, Esc or outside tap | Choice unchanged, focus on "Bytt ▶" | N/A |
| Start picked | START ØKT after a pick | `SessionStarted` with that Workout's snapshot and `source: "switch"` | write fails: nothing stored, next tap retries |
| Rotation | Finish a switch Session with Sets | The rotation's next Workout is unchanged | N/A |
| Own Workouts | Own Workout exists | Listed under "Dine økter" and startable | N/A |
| No own Workouts | None | No "Dine økter" group | N/A |
| Pick vanished | Picked Workout removed in Plan | Back to the rotation's next | N/A |
| No plan | Plan not seeded | No "Bytt ▶" | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `features/hjem/HjemView.tsx` -- `next` and the caption strip; add the pick state, "Bytt ▶" and the sheet; pass the source on start.
- `data/session.ts:startOrResumeSession`, `snapshotOf` -- `source` is hard-coded `"rotation"`; add a `source` parameter (default `"rotation"`). `data/session.test.ts` -- test the switch source.
- `data/plan.ts:usePlan` -- `plan.workouts` and `plan.ownWorkouts`; `rules/workout-name.ts:workoutName` -- row names; `rules/rotation.ts:nextWorkout`, `SessionSource` -- reuse, unchanged.
- `features/hjem/WorkoutPickerSheet.tsx` (new) -- model on `features/plan/ExerciseLibrarySheet.tsx` (native `<dialog>`, `showModal`, Esc/backdrop, focus return) and the kit `IconButton` + `CloseIcon` (`a11y.close` "Lukk"). Rows are 44 px buttons with `aria-current` on the current one; ▶ cursor as in `ChoiceDialog`.
- `features/kit/kit.css` / `hjem.css` -- row and link styling (reuse `.text-link`). `content/ui.nb.json` -- `hjem.switch.*` strings (`plan.next` "Neste" exists).
- `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- flow, keyboard-only, axe, 320 px. Create an own Workout the way `e2e/plan.spec.ts` does.

## Tasks & Acceptance

**Execution:**
- [x] `data/session.ts` + test -- `source` parameter on `startOrResumeSession` -- AR-17 switch snapshot
- [x] `features/hjem/WorkoutPickerSheet.tsx`, `HjemView.tsx`, css, `ui.nb.json` -- "Bytt ▶", the sheet, the pick
- [x] `e2e/hjem.spec.ts`, `e2e/a11y.spec.ts` -- matrix scenarios, rotation unchanged after a finished switch Session, keyboard-only, axe, 320 px

**Acceptance Criteria:**
- Given Hjem, when I pick "Helkropp B" and tap START ØKT, then the Session starts on it with `source: "switch"`, and after finishing it the caption still reads the rotation's next Workout.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (628) and the full Playwright suite (280) pass. Found while testing: an own Workout has no template, so its Session snapshot had no name and the room heading was empty. `SessionSnapshot` now carries an optional `name`, copied at the start for own Workouts (the room and Finish already read `workoutName(snapshot)`). Picking the rotation's own next row clears the pick instead of storing it as a switch, so "Neste" starts a `rotation` Session. The picker rows reuse the `.choice-option` styling of the Choice dialog.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | A pick made while a Session is open has no effect on START ØKT (it reopens the open Session) | low | Matches AD-18 (one open Session); caption then names a Workout that is not the one resumed | reject |
| 2 | self | Own Workout snapshot lacked a name | high | Found by the e2e (empty room heading); fixed with `SessionSnapshot.name` | patch (done) |

## Design Notes

Component state (not storage) keeps "for this Session only" true by construction and the rotation facts-only (AR-7).

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
