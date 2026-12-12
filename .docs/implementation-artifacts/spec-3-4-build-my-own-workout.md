---
title: 'Story 3.4: Build my own Workout'
type: 'feature'
created: '2026-12-13'
status: 'done'
baseline_commit: 'f8abe0a123eb7d08d814528fffbf06eb3102a47b'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** John can only edit the Workouts of a chosen Split (3.2, 3.3); "Dine økter" in Plan is always empty, so he cannot train his own way.

**Approach:** "Lag egen økt" in Plan → Dine økter opens an in-place draft: name, Exercises added through the 3.3 library sheet, the 3.2 row controls, and "Lagre økt". Saving writes a `Workout` (UUIDv7, LWW) outside the Split rotation; saved own Workouts are listed under Dine økter and edited with the same controls (FR-10).

## Boundaries & Constraints

**Always:**
- Own Workout = `Workout` with `splitId: ""` (not a Split's, so rotation and `loadPlan().workouts` never see it) and a new optional `name` (trimmed, 1–40 chars). `workoutName` returns `name` first, then the template name. No Dexie version bump (`splitId` is already indexed). Writes only in `src/data` via `writeEditable` (record + outbox in one transaction); `position` 0; each Exercise `plannedSets: 3`.
- `createOwnWorkout({name, exercises})` throws, writing nothing, on empty/invalid name or zero Exercises. `loadPlan`/`usePlan` also return `ownWorkouts` (live, `splitId === ""`, `deletedAt === null`, oldest first).
- Draft lives in component state only (nothing persisted until Lagre økt). It uses `PlanExerciseRow` and `ExerciseLibrarySheet` unchanged in behaviour; moves, removes and Set counts operate on the draft list via the pure `rules/workout-edit` helpers. Last-Exercise removal shows the existing rule. Focus rules as in 3.2/3.3: after adding, focus returns to the draft's "Legg til øvelse".
- Lagre økt with zero Exercises writes nothing, shows an inline "!" line ("Legg til minst én øvelse før du lagrer.") and moves focus to the draft's "Legg til øvelse". Empty name: inline `TextField` error, focus to the field. Saving succeeds → draft closes, announces "{name} er lagret.", focus to the new Workout's "Legg til øvelse" (or its heading). Avbryt discards the draft and returns focus to "Lag egen økt".
- Saved own Workouts render as the Split Workouts do (same card, rows, Legg til øvelse, no "Neste" tag); edits go through `updateWorkoutExercises`. The empty line "Du har ingen egne økter ennå." shows only with no own Workouts and no open draft.
- Bokmål strings in `content/ui.nb.json`; 44 px targets, 320 px, 200 % text, axe clean, keyboard-only works. Open Sessions untouched (snapshot).

**Never:**
- Rename/delete of own Workouts, the Hjem "Bytt ▶" picker (4.2), starting a Session from Plan, new event types, server calls, drag-based UI, the ~30-40 Exercise content (3.5), "Endre mål" (3.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Tap "Lag egen økt" | Draft opens, focus on the name field | N/A |
| Add | Legg til øvelse → library → add | Row with 3 sets in draft; sheet closed; focus on "Legg til øvelse" | N/A |
| Save | Name + ≥1 Exercise → Lagre økt | Workout saved, listed in Dine økter, not in Split, no "Neste" | write fails: logged, draft kept, retry |
| Zero Exercises | Lagre økt with none | Nothing written; inline line; focus "Legg til øvelse" | inline "!" line |
| No name | Blank/whitespace name | Nothing written; field error; focus on the field | inline error |
| Edit saved | Move/remove/Set count on an own Workout | Persisted as in 3.2; survives reload | as 3.2 |
| Cancel | Avbryt | Draft discarded, nothing written | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/data/db.ts` -- `Workout`: add optional `name`; document `splitId: ""` = own.
- `src/data/plan.ts` -- add `createOwnWorkout`, `ownWorkouts` in `Plan`/`loadPlan`; reuse `updateWorkoutExercises` for edits. `loadPlan` split query must stay `equals(splitId)`.
- `src/rules/workout-name.ts` (+test) -- `name` wins; `src/rules/workout-edit.ts` (+test) -- `validOwnWorkoutName`, `MAX_OWN_NAME`.
- `src/features/plan/PlanView.tsx` -- extract the Workout card for reuse by Split and own Workouts; own section with "Lag egen økt"; `edit` stays the one-at-a-time write path.
- `src/features/plan/OwnWorkoutDraft.tsx` (new) -- name `TextField`, draft rows (`PlanExerciseRow`), `ExerciseLibrarySheet`, Lagre økt / Avbryt.
- `src/features/plan/PlanExerciseRow.tsx`, `ExerciseLibrarySheet.tsx` -- reuse; change only if a prop blocks draft use.
- `content/ui.nb.json` -- `plan.own.*` strings.
- `src/data/plan.test.ts`, `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix rows, axe on the open draft, 320 px.

## Tasks & Acceptance

**Execution:**
- [x] `src/data/db.ts`, `src/data/plan.ts` + `plan.test.ts` -- `name`, `createOwnWorkout`, `ownWorkouts`; tests: saved, UUIDv7, outbox entry, rejects empty/zero, rotation/Split Workouts unaffected
- [x] `src/rules/workout-name.ts`, `workout-edit.ts` + tests -- name precedence, name validation
- [x] `content/ui.nb.json` -- strings (Lag egen økt, name label, Lagre økt, Avbryt, errors, announcements)
- [x] `src/features/plan/OwnWorkoutDraft.tsx`, `PlanView.tsx` -- draft, shared card, own list, focus handling
- [x] `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix scenarios incl. keyboard-only build, reload persistence, axe, 320 px

**Acceptance Criteria:**
- Given Plan → Dine økter, when I name a Workout, add Exercises from the library and save, then it is listed with each Exercise at 3 planned Sets and survives reload.
- Given an own Workout, then it never gets "Neste", never changes the Split rotation, and I can move/remove/change Sets with the 3.2 controls.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (583) and the full Playwright suite (against a rebuilt Docker frontend) pass. "Lagre økt" uses ButtonSecondary (ButtonPrimary failed the 320 px target-size axe check). The 320 px e2e scrolls to the top first because the fixed tab bar can cover a button scrolled to the viewport bottom (pre-existing shell behaviour).

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Own Workouts leak into rotation / Hjem | false | `loadPlan` split query is `equals(splitId)`; only `plan.ts` reads `db.workouts` | reject |
| 2 | self | Fixed tab bar can cover the focused "Legg til øvelse" after scroll | low | Shell-wide, also affects 3.2/3.3 | defer |
| 3 | self | No delete/rename of own Workouts | low | Excluded by spec Never | defer |

## Design Notes

`splitId: ""` keeps one record type and one index; the alternative (a nullable `splitId` or an `own` flag) would touch the indexed query and every reader. Deleting own Workouts is deliberately left out (not in the story's ACs); 4.2 will list what exists.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass
