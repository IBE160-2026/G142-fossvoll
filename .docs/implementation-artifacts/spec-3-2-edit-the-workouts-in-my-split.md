---
title: 'Story 3.2: Edit the Workouts in my Split'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: 'd105bab473dee918dde57d2b35d964224fee9038'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Plan (Story 3.1) is read-only. John cannot reorder or remove Exercises in a Split Workout, or change planned Sets, so the plan cannot fit what he actually does.

**Approach:** Every Exercise row in Plan gets ↑ / ↓ buttons, a ≥ 44 px Fjern with in-place confirmation, and a Set-count Stepper. All edits go through `updateWorkoutExercises` (LWW + outbox) (FR-9, UX-DR17, UX-DR32).

## Boundaries & Constraints

**Always:**
- Edits only through `updateWorkoutExercises` in `src/data/plan.ts`; Plan keeps reading `usePlan()`. Reorder is a pure function in `src/rules/` (Vitest). Never persist derived values.
- Buttons named per item: "Flytt {exercise} opp" / "Flytt {exercise} ned", "Fjern {exercise}" (+ "fra {workout}" is in the confirm question). ↑ on the first row and ↓ on the last use `aria-disabled` (no-op, stay focusable) so focus never drops. After a move, focus stays on the moved row's same-direction button (re-focus by id once the live plan shows the new order); after a move, announce via `useStatus` ("{exercise} er flyttet opp/ned.").
- Fjern replaces the row's content in place: "Fjerne {exercise} fra {workout}?" with [Behold] first (▶ cursor, initial focus) and [Fjern]. Behold or Esc restores the row and focuses its Fjern. Fjern removes it and focuses the next row's Fjern, or the previous row's if it was last. Esc stops propagation only inside the confirm.
- Last remaining Exercise: Fjern answers in place with "!" icon, "En økt trenger minst én øvelse. Legg til en ny før du fjerner {exercise}." and OK; OK (or Esc) closes it and focuses Fjern. Never a disabled Fjern. ("Legg til øvelse" arrives in Story 3.3, so the text only states the rule.)
- Set count: the kit `Stepper` (integer, min 1, max 10, step 1, label "Antall sett for {exercise}", unit "sett"). A valid change writes immediately; an invalid typed value shows the Stepper's inline "!" line and writes nothing. Concurrent edits never overwrite each other (the update function reads the current list).
- Rows keyed by `exerciseId`; an edit in flight blocks a second one; a write failure logs and keeps the view (next tap retries). One live region only. Strings in `content/ui.nb.json` (bokmål). 44 px hit areas, 320 px, 200 % text, axe clean, keyboard only works.
- Open Sessions are untouched: they read their immutable snapshot (AR-16). A new Session's XP bar uses the edited `plannedSets`.

**Never:**
- Drag-only reordering, any start action in Plan, add-Exercise / library (3.3), own Workouts (3.4), "Endre mål" wiring (3.6), new records, event types or server calls. Do not edit onboarding `PlanEditor`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Move down | Row 1 of 3, ↓ | Becomes row 2; focus on its "Flytt … ned" | N/A |
| Edge move | ↑ on first / ↓ on last | No change, no write, focus kept | N/A |
| Remove | Fjern → Fjern in confirm | Exercise gone, next row's Fjern focused | write fails: logged, row stays |
| Keep | Fjern → Behold / Esc | Row restored, its Fjern focused | N/A |
| Last Exercise | Fjern with 1 Exercise | Rule message + OK, no write | N/A |
| Sets | Stepper + → 4 | Workout `plannedSets` 4, next Session has 4 | invalid text: no write |
| Open Session | Edit during open Session | Its room / Mini-map / XP unchanged | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/features/plan/PlanView.tsx` -- add per-row controls; keep Neste/empty/loading logic. Split row into new `PlanExerciseRow.tsx` (+ `plan.css` only if needed).
- `src/data/plan.ts` -- `updateWorkoutExercises(workoutId, update)` exists and is tested; reuse, no change.
- `src/rules/workout-edit.ts` (new) + test -- `moveExercise(list, exerciseId, "up"|"down")`, `setPlannedSets`, `removeExercise`: pure, return a new list; edge move returns an equal list.
- `src/features/onboarding/PlanEditor.tsx` -- pattern for the `edit`/`pendingFocus` effect and `useStatus` (copy the idea; do not import).
- `src/features/kit/Stepper.tsx`, `icons.tsx` (add `UpIcon`/`DownIcon`; `MoreIcon` is the down shape), `ButtonSecondary`, `IconButton`, `useStatus`.
- `src/data/session.ts` `snapshotOf` -- the snapshot already freezes `plannedSets`; confirm by test, no change.
- `content/ui.nb.json` -- new `plan.*` strings.
- `e2e/plan.spec.ts`, `e2e/a11y.spec.ts`, `src/data/session.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/workout-edit.ts` + `workout-edit.test.ts` -- pure move/remove/set-count helpers and edge cases
- [x] `content/ui.nb.json` -- strings for move, Fjern, confirm, last-Exercise rule, Stepper, announcements
- [x] `src/features/kit/icons.tsx` -- Up/Down icons
- [x] `src/features/plan/PlanExerciseRow.tsx`, `PlanView.tsx` -- row controls, in-place confirm, focus handling, writes
- [x] `src/data/session.test.ts` -- snapshot unchanged after a Workout edit; next Session uses new count
- [x] `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix rows, 320 px, small controls, axe; update the 3.1 "no link / no start" checks

**Acceptance Criteria:**
- Given an Exercise row in Plan, then it has "Flytt X opp", "Flytt X ned" and a ≥ 44 px "Fjern X", and moving keeps focus on the moved row's button.
- Given Fjern, then the in-place question shows with Behold first and focused; Behold/Esc restores; Fjern removes and focuses the next row.
- Given the last Exercise, when I tap Fjern, then the rule message with "!" and OK shows and nothing is written.
- Given the Stepper, when I change the count, then the `Workout` is updated through the repository and the next Session's XP total reflects it.
- Given an open Session, then it is unchanged after an edit.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | edge/gap | `neighbour.exerciseId` throws if the list shrinks to one row while a confirm is open | medium | Reachable with a cross-tab live-query change | patch (guarded, applied) |
| 2 | blind | A landing write resets the typed Set count and eats the next digit | medium | Render-time resync ignored focus | patch (resync skips while the field has focus, applied) |
| 3 | gap | Rapid Stepper taps untested | low | No e2e double-click | patch (e2e added, passes) |
| 4 | edge/blind | Queued Set writes resume together | low | Dexie serialises transactions in call order, each write is absolute | reject |
| 5 | edge | pendingFocus stays armed, target row in confirm, dropped taps silent, write failure leaves Stepper text | low | Narrow races; spec accepts log-and-keep-view | reject |
| 6 | edge | Esc/Behold while remove in flight | low | Write takes ms; fix adds state | reject |
| 7 | gap/blind | XP bar e2e only at data layer; a11y.spec.ts not changed; non-exact getByText; DownIcon = MoreIcon; hard-coded range string; confirm button names | low | Covered in Vitest and plan.spec axe; cosmetic | reject |
| 8 | blind | Spec bookkeeping unfinished | false | Done by the caller in this step | reject |

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass
