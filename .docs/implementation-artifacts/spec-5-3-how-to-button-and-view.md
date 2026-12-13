---
title: 'Story 5.3: How-To button and view'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
baseline_commit: '0ff9dab2411e2d78c5ac601d552c6895b35482f6'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** While logging, a User who is unsure about form has nowhere to look it up without leaving the Set, and `content/` has no How-To data.

**Approach:** Add a subtle "?" next to the Exercise name in the Logging sheet that opens a How-To dialog (name, animation area, form-safety disclaimer). How-To metadata lives in a new reviewed `content/how-to.nb.json`. The six launch Exercises get an entry now; until Story 5.4 supplies the animations, the animation area shows a placeholder line ("Animasjon kommer").

## Boundaries & Constraints

**Always:**
- The "?" shows only for an Exercise with a How-To entry; others show nothing broken or empty. It never opens on its own and never blocks logging.
- Accessible name "Slik gjør du det: <Exercise>", hit area ≥ 44 × 44 px, subtle lavender look.
- The dialog uses the Choice dialog focus rules: focus on "Lukk", focus trap, Esc closes, tap outside closes, focus returns to "?". "Lukk" leaves the entered kg, reps and Innsats untouched (the dialog sits over the sheet; the form never unmounts).
- Reduced motion: the animation area holds no looping motion (nothing loops now; 5.4's animation must stop on a readable frame under the OS setting).
- Entries are keyed by Exercise id and are reviewed content. UI strings in `content/ui.nb.json`, bokmål; the disclaimer gives no medical advice.

**Never:**
- No animations, form text or trusted-source metadata (Story 5.4, blocked on the User's source choice); no generated content.
- No How-To "?" outside the Logging sheet (not on the docked between-stations state, not in Plan); no changes to logging behavior.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Launch Exercise | Sheet open for Knebøy | "?" named "Slik gjør du det: Knebøy" beside the title | N/A |
| No How-To | Exercise without an entry | No "?", layout unchanged | N/A |
| Open | Tap "?" | Dialog: Exercise name, animation area (placeholder), disclaimer caption; focus on "Lukk" | N/A |
| Close | Lukk, Esc or outside tap | Dialog closes, focus back on "?", kg/reps/Innsats as entered | N/A |
| Shared station | "Bytt til <Exercise>" | The "?" follows the open Exercise (shown or hidden) | N/A |
| Phone and docked | 375 px and 360 px docked, 320 px | Title row wraps cleanly; LOGG SETT stays visible; no small controls; axe clean | N/A |
| Stale entry | Entry for an unknown Exercise id | Never reached from the sheet; content test fails the build | Vitest |

</frozen-after-approval>

## Code Map

- `content/how-to.nb.json` -- new: `{ "howTo": [{ "exerciseId": "exercise.bench-press-barbell" }, …] }` for the six launch Exercises (bench, squat, shoulder press barbell, biceps curl dumbbell, lat pulldown machine, triceps pushdown cable). Story 5.4 adds animation and source fields here.
- `frontend/src/content/index.ts` -- load it into `content`, export `howToOf(exerciseId)`; pattern: `exerciseName`/`kgStepOf`. `content.test.ts` -- every entry references an existing Exercise; ids unique; the six launch Exercises all have one.
- `frontend/src/features/logging/LoggingSheet.tsx` -- `OpenSheet` title row (`h2` + `SetPips`): add the "?" after the title; hold `howToOpen` state; render the dialog. The form is in `SetForm` below and is not touched by the dialog.
- `frontend/src/features/logging/HowToDialog.tsx` -- new; wraps `features/kit/ChoiceDialog.tsx` (question = Exercise name, `children` = animation area + disclaimer, one option "Lukk" which is the safe first option). Reuse as is.
- `frontend/src/features/logging/logging.css` -- "?" button and placeholder area styles; reuse tokens (`--color-…lavender` if present, else existing muted ink).
- `content/ui.nb.json` -- `logging.how-to.*`: button name with `{exercise}`, "Lukk", "Animasjon kommer", disclaimer.
- `frontend/e2e/logging.spec.ts` -- new tests; `startSession`/`walkTo` helpers exist there.

## Tasks & Acceptance

**Execution:**
- [x] `content/how-to.nb.json`, `src/content/index.ts` + `content.test.ts` -- data, `howToOf`, integrity tests
- [x] `features/logging/HowToDialog.tsx`, `LoggingSheet.tsx`, `logging.css`, `ui.nb.json` -- button, dialog, strings
- [x] `e2e/logging.spec.ts` -- the e2e below

**Acceptance Criteria:**
- Given the Logging sheet for a launch Exercise, then a "?" named "Slik gjør du det: <Exercise>" is next to the title, ≥ 44 × 44 px, and the dialog opens only when I tap it
- Given the dialog is open, then it shows the Exercise name, the animation area and the disclaimer, focus is on "Lukk", Tab stays inside, and Esc, "Lukk" or an outside tap close it with focus back on "?"
- Given I typed kg, reps and an Innsats value then open and close the dialog, then all three are unchanged
- Given an Exercise without How-To, then no "?" is rendered and the sheet looks as before
- Given 320 px or the docked panel, then LOGG SETT stays visible, no control is under 44 × 44 px, and axe has no violations with the dialog closed and open

## Implementation Notes

- Implemented directly. The lavender "?" uses the existing `how-to-button-*` tokens (24 px square in a 44 px hit area); `tokens.css` is generated from DESIGN.md, so no token was added.
- The dialog is `ChoiceDialog` with one option "Lukk" and the animation placeholder as its body; 5.4 replaces the placeholder area and extends `content/how-to.nb.json`.
- Vitest 724, lint and tsc clean; full Playwright on a rebuilt stack 399 passed plus the three updated Tab-order tests passing.

## Spec Change Log

## Review Triage Log

Subagent layers not run (project rule: inline self-review plus e2e). Inline pass over the diff:

| Finding | Verdict | Evidence |
|---|---|---|
| The "?" adds a Tab stop between the title and the pips, breaking three keyboard e2e tests | low | Expected: matches DESIGN.md (the "?" is next to the name). The three tests (fix-set x2, stations) now expect title, "?", then pips/Bytt til. |
| "Exercise without How-To shows no \"?\"" has no e2e | low | Reaching a non-launch Exercise needs another Split; `hasHowTo` is a plain conditional and `howToOf` is unit-tested for non-launch ids. |
| Tab inside the dialog leaves to the browser chrome (single button) | false | The page behind is inert; e2e asserts focus never lands outside the dialog. |
| WebKit flakes in the combined full run | false | The WebKit project passes on its own (78 passed); the set of failing tests differs between runs. |

## Design Notes

Putting the data in its own file (not on each Exercise) keeps the 30–40 library entries unchanged and gives 5.4 one place to add animation ids and the checked source. The placeholder is deliberate: the "?" is real and testable on a phone now, and 5.4 replaces one area, not the flow.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: clean, all pass
- `docker compose up -d --build` then `cd frontend && npx playwright test` -- expected: all pass (e2e runs against the rebuilt stack)
