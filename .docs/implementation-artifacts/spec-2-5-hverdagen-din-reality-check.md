---
title: 'Story 2.5: Hverdagen din (Reality Check)'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: '2976c00dca677270de3f56f359e78f11718c87ac'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Step 5 of onboarding is a placeholder. A User can set a Weekly Goal that their job, weekends, kids or school make unrealistic, and the plan then fails them.

**Approach:** Replace the Step 5 placeholder with "Hverdagen din": Buddy asks four fixed yes/no questions (jobb, travle helger, barn, skole), one Speech box message at a time with a Segmented Ja/Nei each. NESTE runs a pure `rules/` check against the Weekly Goal; on a conflict Buddy suggests the lower number with two choices, else confirms warmly (FR-6, NFR-6, AR-13).

## Boundaries & Constraints

**Always:**
- Rule (confirmed 2026-12-06): each "yes" counts 1 point; realistic max = 6 − points, never below 2; conflict iff Weekly Goal > max; suggestion = max. Tests: busy weekends + kids → max 4, goal 5 → suggest 4, goal 3 → no conflict; all four yes → max 2.
- Questions and answer labels live in `content/ui.nb.json` (bokmål); Buddy lines in `content/buddy.nb.json` (`reality-conflict` with `{max}`, `reality-ok`; a conflict line leads with the first "yes" question's short lead, e.g. "Travle helger?", then "Hva med {max} økter i uka til å begynne med?"). Non-blaming tone.
- Questions appear progressively: each is a Speech box message plus a `fieldset` with legend and a Segmented Ja/Nei; the next appears once the previous is answered; answered ones stay editable. Focus moves to the new question's Segmented. NESTE is never disabled: with an answer missing, focus goes to the first unanswered question with a "!" line (as Step 3).
- Answers are a draft in `deviceSettings` (`realityDraft`), kept after the step (Back from Step 6 restores them). Not synced, nothing derived is stored.
- NESTE with all four answered shows the result in the step: no conflict → warm Buddy line and NESTE to Step 6; conflict → suggestion line and two buttons, "Ja, {max} økter" (appends a `GoalChange` copying the latest goal, incl. equipment, with the lower `weeklyGoal` and the current ISO Week, plus outbox entry, then Step 6) and "Behold {goal}" (writes nothing, Step 6). A failed write keeps the step; the next tap retries.
- Fully offline. Hit areas ≥ 44 px, 320 px and 200 % text, axe clean.

**Never:**
- Split selection (2.6), a server call, AI, storing the points or max, editing past events.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Conflict, accept | weekends+kids, goal 5 | New `GoalChange` weeklyGoal 4; Step 6 | write fails → stay, error logged |
| Conflict, keep | same | Nothing written; Step 6 | N/A |
| No conflict | goal 3, same answers | Warm line; NESTE → Step 6, nothing written | N/A |
| All "no" | any goal | max 6, no conflict | N/A |
| Incomplete | 2 of 4 answered | Focus + "!" line on the first unanswered | N/A |
| Resume | reload / Back from 6 | Answers restored from draft | N/A |
| No goal exists | latest goal null | Treated as no conflict | N/A |
| Suggestion | suggested ≥ goal | Never offered | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/rules/reality-check.ts` (new) -- `REALITY_QUESTIONS` ids, `realityCheck(answers, weeklyGoal)` → `{ points, max, conflict, suggestion? }`, `normalizeReality(value)`, `firstUnanswered` (+ `reality-check.test.ts`).
- `src/data/goals.ts` -- add `saveWeeklyGoalChange(weeklyGoal, now?, tz?)` reusing `loadLatestGoal`/`appendEvent`, carrying all fields; no-op if equal (+ `goals.test.ts`).
- `src/data/device-settings.ts` -- add `realityDraft`. `src/data/onboarding.ts` -- `OnboardingState.reality`, `weeklyGoal`; `saveRealityDraft`, `finishRealityStep(acceptedMax?)` (write + `goToStep(6)` in one transaction) (+ `onboarding.test.ts`).
- `src/content/index.ts` -- add `reality-conflict`, `reality-ok` to `BUDDY_LINE_CATEGORIES`. `buddy-line.ts` is `{name}`-only, so fill `{max}` with `format`.
- `src/features/kit/SpeechBox.tsx`, `Segmented.tsx`, `ButtonPrimary`, `ButtonSecondary` -- reuse. `GoalsForm.tsx` -- pattern (`Group`, `saving` ref, missing line).
- New `src/features/onboarding/RealityForm.tsx` (reusable: initial answers, weekly goal, `onChange`, `onAccept(max)`, `onKeep`) and `StepReality.tsx`; `OnboardingView.tsx` renders it for step 5.
- `content/ui.nb.json`, `content/buddy.nb.json` -- strings. `e2e/onboarding.spec.ts` -- matrix rows, axe, 320 px.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/reality-check.ts` + tests -- the rule and normalizing
- [x] `src/data/goals.ts`, `device-settings.ts`, `onboarding.ts` + tests -- lower-goal event, draft, finish step
- [x] `content/*`, `src/content/index.ts` -- questions, answers, Buddy lines
- [x] `RealityForm.tsx`, `StepReality.tsx`, `OnboardingView.tsx` -- the step
- [x] `e2e/onboarding.spec.ts` -- matrix rows

**Acceptance Criteria:**
- Given Step 5, when it renders, then Buddy's first question shows with a Segmented Ja/Nei and no answer is selected.
- Given weekends+kids yes and goal 5, when I tap NESTE then accept, then a `GoalChange` with weeklyGoal 4 and an outbox entry exist and Step 6 shows.
- Given the same and I keep mine, then no event is written and Step 6 shows.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Rule `rules/reality-check.ts` (`realityCheck`, `normalizeReality`, `firstUnanswered`, `firstYes`), `saveWeeklyGoalChange`, `realityDraft`, `finishRealityStep`, `RealityForm` (reusable) + `StepReality`, Buddy lines `reality-conflict` / `reality-ok`. Verified: lint, `tsc`, Vitest, Playwright (onboarding spec 3x repeat, all pass; two earlier Step 3/4 reload failures were flaky and did not recur).

## Design Notes

- **Why a result view in the step:** the suggestion needs two explicit choices, and a warm confirmation gives Buddy a moment before moving on.

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | gap/blind | `{max}` allowed on every Buddy line; conflict line not asserted to carry it | medium | Copy edit could drop the number with CI green | patch (done: narrowed, test added) |
| 2 | blind/edge | Failed writes give no visible feedback | low | Matrix: "stay, error logged"; same as 2.4 #12 | reject |
| 3 | blind/edge | Draft writes race / stale closure on rapid taps | low | Same as 2.3 #1, #2 | reject |
| 4 | edge | `saveWeeklyGoalChange` / accept can raise the goal on a stale prop | low | Only via another tab; suggestion is always below goal in the UI | reject |
| 5 | edge | Result labels stale if goal changes under the form | low | Not reachable in one flow | reject |
| 6 | edge | `focusQuestion` depends on tabindex=0 of Segmented | false | Segmented always gives the tab stop tabindex 0; e2e focus tests pass | reject |
| 7 | edge | Empty Buddy line / transaction missing a table | false | `content.test.ts` requires a line per category; rollback tests pass | reject |
| 8 | blind | Legend is short, question in Speech box | low | Segmented carries the full question as its accessible name | reject |
| 9 | blind | Lead "Barn?" curt; "Behold 5" lacks unit | low | Copy only, to review with Buddy lines | reject |
| 10 | blind | Missing e2e (all-yes, no goal, edit after result); test helper duplication/fragility | low | All-yes and no-goal covered by rule tests | reject |
| 11 | blind | Spec bookkeeping (sprint status, Code Map) | low | Sprint status moves in step 5 | reject |
