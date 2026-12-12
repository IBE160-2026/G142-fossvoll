---
title: 'Story 3.3: Add Exercises from the library'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: '49f4765940eedf4c734c8bc7004d852a88d566b9'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** John can reorder and remove Exercises in a Split Workout (3.2) but cannot add one, so a plan can only shrink.

**Approach:** "Legg til øvelse" under each Workout in Plan opens a full-height library sheet with Søk, body-part Chips and result rows; "Legg til" (after "Velg variant" where an Exercise has variants) appends the Exercise with 3 planned Sets through `updateWorkoutExercises` (FR-10, UX-DR14).

## Boundaries & Constraints

**Always:**
- Writes only through `updateWorkoutExercises` (append; reads the current list in its transaction). The filter is a pure function in `src/rules/` (Vitest); Plan keeps reading `usePlan()`. Never persist derived values.
- Sheet = native `<dialog>` `showModal()`, full-height, `aria-labelledby` its title. Opens with focus on the title (`tabIndex=-1`). Order: title, "Søk" `TextField`, body-part `Chip` group (fieldset + legend; the six `EXERCISE_GROUPS`, labels from the existing `onboarding.goals.focus.*` strings), result rows, a close button. Esc, close or backdrop closes and returns focus to that Workout's "Legg til øvelse".
- Filtering is live (name contains the text, case-insensitive; ANY toggled Chip, none = all). After typing pauses (~600 ms) announce the count once via `useStatus` ("12 øvelser", "1 øvelse"). Zero results: "Fant ingen øvelser. Prøv et annet ord eller fjern filteret." with "!" icon.
- Variants: optional `family` slug on an Exercise in `content/exercises.nb.json`; a family's members collapse into one row (name from a new `families` list). Legg til on it replaces the list in place with a "Velg variant" `Segmented` (options labelled by Equipment name) and "Legg til" (no option pre-selected; "Legg til" stays focusable and with none picked answers inline with "!" and "Velg en variant."). Tag existing pairs: bench press, shoulder press, row, biceps curl (barbell/dumbbell/cable members already in `content/`).
- Add appends `{exerciseId, plannedSets: 3}`, closes the sheet, focus to "Legg til øvelse", announces "{exercise} er lagt til i {workout}." The new row's Set count is changed with the existing Stepper.
- An Exercise already in the Workout shows "Er i økten" instead of Legg til (rows are keyed by `exerciseId`). Exercises outside the User's Equipment (latest `GoalChange.equipment`, via `loadLatestGoal` in a live query) get a visible "Ikke i utstyret ditt" tag, never hidden; no Equipment list = no tag.
- One edit in flight at a time (reuse PlanView's `edit`); a write failure logs, keeps the sheet open, next tap retries. Bokmål strings in `content/ui.nb.json`. 44 px targets, 320 px, 200 % text, axe clean, keyboard-only works. Open Sessions untouched (snapshot).

**Never:**
- Own Workouts / "Lag egen økt" (3.4), the ~30-40 Exercise content (3.5), "Endre mål" (3.6), new records, event types or server calls, Exercise detail/how-to, drag-based UI.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Tap "Legg til øvelse" | Sheet opens, title focused, all Exercises listed | N/A |
| Filter | "ben" + Chip Bein | Matching rows; count announced once after pause | none: no-results line |
| Add single | Legg til on a one-variant Exercise | Appended with 3 sets, sheet closed, focus on "Legg til øvelse" | write fails: logged, sheet stays |
| Add variant | Legg til → pick variant → Legg til | That variant appended | no pick: inline "Velg en variant." |
| Duplicate | Exercise already in Workout | "Er i økten", no Legg til | N/A |
| Equipment | Equipment list excludes the machine | Row shown with "Ikke i utstyret ditt"; still addable | N/A |
| Cancel | Esc / close | Sheet closes, nothing written, focus restored | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/` (content under repo-root `content/`).

- `src/features/plan/PlanView.tsx` -- add "Legg til øvelse" per Workout; owns `edit` (reuse for the append) and the sheet open state.
- `src/features/plan/ExerciseLibrarySheet.tsx` (new) -- dialog, search, Chips, rows, variant step. Pattern for dialog focus/Esc: `src/features/kit/ChoiceDialog.tsx`; Chip, Segmented, TextField from `src/features/kit`.
- `src/rules/exercise-library.ts` (new) + test -- `filterLibrary(items, query, groups)`, grouping by `family`, count text input.
- `src/rules/workout-edit.ts` -- add `addExercise(list, exerciseId, plannedSets = 3)` (no duplicates).
- `src/content/index.ts` + `content/exercises.nb.json` -- optional `family` on `Exercise`, `families` list; `src/content/content.test.ts` -- every `family` resolves to a family, each family has ≥ 2 members.
- `src/data/goals.ts` `loadLatestGoal` -- Equipment ids for the tag; read with `useLiveQuery`, never throw during render.
- `content/ui.nb.json` -- new `plan.add.*` / `library.*` strings; focus labels reuse `onboarding.goals.focus.*`.
- `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix rows, 320 px, axe on the open sheet.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/exercise-library.ts`, `workout-edit.ts` + tests -- filter, family grouping, add helper, edge cases (empty query, duplicates, no results)
- [x] `content/exercises.nb.json`, `src/content/index.ts`, `content.test.ts` -- `family` / `families` and their test
- [x] `content/ui.nb.json` -- strings (title, Søk, legend, count, no-results, variant, errors, tags, announcements)
- [x] `src/features/plan/ExerciseLibrarySheet.tsx`, `PlanView.tsx` -- sheet, variant step, Equipment tag, append write, focus handling
- [x] `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix scenarios, keyboard-only add, axe, 320 px

**Acceptance Criteria:**
- Given a Workout in Plan, then "Legg til øvelse" opens the sheet with focus on its title, Søk, Chips and rows with Legg til.
- Given the sheet, when I type or toggle Chips, then rows filter live and the count is announced once after a pause.
- Given an Exercise with variants, when I tap Legg til, then "Velg variant" replaces the list in place.
- Given I add an Exercise, then it is saved with 3 planned Sets, the next Session has it in its room, and open Sessions are unchanged.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Subagent implemented all tasks; lint, tsc, Vitest (577) and the plan/a11y Playwright specs (32) pass. `useLatestEquipment` lives in `src/data/goals.ts` (lint forbids `dexie-react-hooks` in features). Review patches applied by the main session. Gap: the "Ikke i utstyret ditt" tag is unit-tested only (no Equipment-seeded e2e).

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | all | Focus lost on "Tilbake til lista" | medium | Focused button unmounts | patch (focus title, applied) |
| 2 | blind/edge | "Velg en variant." not announced | medium | Plain `<p>`, describedby only | patch (announce, applied) |
| 3 | blind/edge | Filtered family row keeps family name but adds one named variant | medium | `groupByFamily` kept the family name for one member | patch (plain row under member name, test added) |
| 4 | gap | Equipment tag unasserted | medium | No test touched the predicate | patch (`isOutsideEquipment` + Vitest; no e2e seed) |
| 5 | blind | Dead `add` branch | low | `if (await ...) return;` no-op | patch (simplified) |
| 6 | gap/edge | Write-failure path untested | low | Shared 3.2 `edit` catch; spec accepts log-and-keep | reject |
| 7 | gap/blind | Next Session has the added Exercise not asserted | low | Session reads the live plan; 3.2 covers it | reject |
| 8 | edge | Count announce re-fires / StrictMode / unstable `announce` | false | `announce` is `useCallback([])`; effect keyed on query, groups, count | reject |
| 9 | blind | Variant labels are Equipment names | low | Only matters once 3.5 adds same-Equipment variants | defer |
| 10 | edge | Search ignores ø/å folding and family names | low | Spec says name contains; fix adds complexity | reject |
| 11 | edge/blind | `free` empty, Esc in variant step, `lastSheetId`, CSS class reuse, role dup, thin content guards | low | Unreachable or cosmetic | reject |
| 12 | blind | Spec / sprint status out of step | false | Bookkeeping done in step 5 | reject |

## Design Notes

Variants are modelled as separate Exercises sharing a `family` (not as a variant field on the record), so records, rotation, XP and Stations keep one `exerciseId`, one Equipment type. The ~30-40 content stays Story 3.5's; this story only tags the existing pairs.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass
