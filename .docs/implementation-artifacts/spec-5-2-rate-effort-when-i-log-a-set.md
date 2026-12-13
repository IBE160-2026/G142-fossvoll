---
title: 'Story 5.2: Rate effort when I log a Set'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: 'f9ecb21ff40b9f0c3a691e387761d4474f79cd74'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The scale chosen in Innstillinger (Story 5.1) is not used anywhere: a Set holds only kg and reps, so Buddy has no effort data and Økt-detalj shows none.

**Approach:** Add an optional Innsats control to the Logging sheet, after the kg and reps steppers, in the shape of the chosen scale. `Set` stores the rating together with the scale it was logged with; Økt-detalj shows it as a caption.

## Boundaries & Constraints

**Always:**
- Innsats is optional and starts at "Ikke valgt" for every Set, including the next Set after a log; LOGG SETT with it unset logs in one tap, exactly as today.
- A Set stores `effort: { scale, value }`, the scale being the one in force when it was logged. Later scale switches never rewrite or reinterpret it; each Set is shown in its own scale.
- RPE: Stepper, step 0.5, 1–10. 1–10: Stepper, step 1, 1–10. Lett/middels/tung: Segmented Lett · Middels · Tung (values `light`, `medium`, `heavy`).
- Validation and formatting of Effort are pure functions in `src/rules/effort-scale.ts` with Vitest tests. Strings in `content/ui.nb.json`, bokmål.
- LOGG SETT stays visible at the docked 360 px sheet and at 320 px; the sheet scrolls internally.
- Editing a Set (Endre sett) keeps its stored effort unchanged.

**Never:**
- No change of a Set's effort after logging (the edit dialog stays kg and reps only).
- No nudge suppression or any use of the rating in rules (Story 5.5); no How-To (5.3).
- No schema version bump (optional field); no Dexie access from components.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Unrated | Innsats "Ikke valgt", tap LOGG SETT | Set stored with no `effort` | N/A |
| Rated, Lett/middels/tung | Pick Tung, log | `effort: {scale: "light-medium-heavy", value: "heavy"}` | N/A |
| Rated, RPE | Stepper + once, log | `{scale: "rpe", value: 1}`; − / + step 0.5 and stay in 1–10 | N/A |
| Typed value | RPE "8,5" or 1–10 "7" | Stored as the number | "Sjekk tallet" and focus on a bad value (e.g. 11, 0, 7,5 on 1–10); nothing logged |
| Next Set | After a log | Innsats back to "Ikke valgt"; kg and reps behave as before | N/A |
| Scale switched | Set logged on RPE, scale then 1–10 | Old Set keeps `rpe`; Økt-detalj shows "Innsats: RPE 8,5"; new Sets use 1–10 | N/A |
| Edit a Set | Endre sett on a rated Set | kg/reps change, `effort` unchanged | N/A |
| Settings loading | Scale not read yet | Innsats control not shown; a log in that moment is unrated | N/A |
| Invalid stored effort | Unknown scale or value in a Set | Caption omitted, no crash | N/A |

</frozen-after-approval>

## Code Map

- `frontend/src/rules/effort-scale.ts` -- add `Effort` union, `EFFORT_RANGE` (rpe 1–10/0.5, one-to-ten 1–10/1), `parseEffort(scale, text)` (empty → no effort; invalid → not ok), `validEffort(unknown)`. Reuse `parseDecimal`/`formatDecimal` from `rules/logging.ts`.
- `frontend/src/data/db.ts:78` -- `SetRecord`: add `effort?: Effort`.
- `frontend/src/data/sets.ts` -- `LogSetInput.effort?`; `logSet` rejects an invalid one and stores it; `editSet` already spreads `recordData(set)` so effort is kept (add a test).
- `frontend/src/features/logging/SetFields.tsx` -- holds kg/reps; `SetActions` also uses it, so do not change `check()`. Add a separate `useEffortField(scale)` + `EffortControl` here or in a new `EffortField.tsx`: text state, `reset()`, `check()`.
- `frontend/src/features/logging/LoggingSheet.tsx` -- `SetForm`: read `useEffortScale()`, render the control after `SetSteppers`, include effort in `log()`/`enqueue`, reset it after each log. The sheet is keyed by Exercise, so "Bytt til" resets it.
- `frontend/src/features/kit/Stepper.tsx` -- has `startAtMin` (an empty value jumps to `min` on first − / +); add an optional `placeholder` prop so an empty value reads "Ikke valgt". `Segmented.tsx` already renders with no selection.
- `frontend/src/features/fremgang/SetRow.tsx` -- add the caption ("Innsats: RPE 8,5" · "Innsats: Middels" · "Innsats: 7 av 10"); allow the row to wrap at 320 px. A shared label helper (`features/logging/effort-label.ts`) builds the text.
- `content/ui.nb.json` -- `logging.effort.*` keys (label, "Ikke valgt", unit, valuetext, decrease/increase, Lett/Middels/Tung, captions).
- `frontend/e2e/logging.spec.ts`, `okt-detalj.spec.ts`, `e2e/seed.ts` -- add specs; check `seed.ts` helpers for seeding a rated Set.

## Tasks & Acceptance

**Execution:**
- [x] `rules/effort-scale.ts` + test -- Effort type, ranges, `parseEffort`, `validEffort`
- [x] `data/db.ts`, `data/sets.ts` + `sets.test.ts` -- field, `logSet` stores/validates, edit keeps it, unrated has no field
- [x] `kit/Stepper.tsx` -- optional `placeholder`
- [x] `features/logging/*` -- Innsats control per scale, log + reset, 320/docked fit
- [x] `features/fremgang/SetRow.tsx`, `ui.nb.json` -- caption
- [x] `e2e/logging.spec.ts`, `e2e/okt-detalj.spec.ts` -- e2e below

**Acceptance Criteria:**
- Given the Logging sheet on each of the three scales, then Innsats follows the kg and reps steppers in the right shape and starts "Ikke valgt"
- Given Innsats unset, when I tap LOGG SETT, then one tap logs the Set without effort
- Given I rate a Set and log it, then the next Set shows "Ikke valgt" and Økt-detalj shows that Set's caption in the scale it was logged with, also after I switch scale
- Given the docked 360 px sheet or a 320 px screen, then LOGG SETT stays visible and no control is under 44 × 44 px; axe has no violations

## Implementation Notes

- Implemented directly (no subagent). Vitest 721, lint and tsc clean; the Docker stack was rebuilt for e2e; full Playwright 397 passed, with the WebKit flakes noted in the triage log.
- Effort lives in a separate `useEffortField` (`features/logging/EffortField.tsx`) so `SetActions` (which also uses `useSetFields`) is untouched. `Stepper` gained an optional `placeholder`. `seedSessionSets` takes an optional `effort`.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| A failed save retried from Buddy's "Prøv igjen" could lose the rating | false | `enqueue(set)` captures the values with `effort` before the reset, so the retry carries it (`LoggingSheet.tsx` `SetToLog`). |
| Stored Set with unknown scale/value could crash Økt-detalj | false | `effortCaption` runs `validEffort` first and returns `undefined`. Covered by `validEffort` unit test. |
| "Innsats" with scale still loading shows no control | low | Intended by the matrix; the control appears once the setting is read (a local read). |
| 8 WebKit-iPhone e2e failures in the first full run | false | All passed on rerun (44 of 44 plus 1 skipped); load flake of the combined Chromium + WebKit run. |

## Design Notes

A Segmented cannot be deselected, so a mis-tapped Lett/middels/tung stays until the Set is logged; the control resets itself after every log. The unselected state is shown in the label ("Innsats · Ikke valgt").

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass (e2e runs against the rebuilt stack)
