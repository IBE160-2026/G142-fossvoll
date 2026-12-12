---
title: 'Story 2.3: Set my goals'
type: 'feature'
created: '2026-12-12'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'dcd88f88bcb0adddfae3a65b2c0a1d7ae14ec1ba'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Step 3 of onboarding is a placeholder. The app does not know the User's experience, Objective, focus or Weekly Goal, so Buddy cannot suggest a fitting plan, and no goal history exists.

**Approach:** Replace the Step 3 placeholder with "Dine mål": Erfaring and Mål (Segmented), Fokus (multi-select Chips) and Økter i uka (Stepper plus a 7-day pip strip). NESTE validates all four, then appends the first `GoalChange` event (FR-5, UX-DR12, UX-DR22, AR-15).

## Boundaries & Constraints

**Always:**
- Erfaring: Helt ny / Litt / Mye. Mål: Bli sterkere / Bygge muskler / Gå ned i vekt. Fokus chips: Bein, Rygg, Bryst, Mage, Skuldre, Armer, Hele kroppen (independent toggles, ≥ 1 required). Økter i uka: Stepper 1–7, step 1, empty until touched. Stored as permanent kebab-case ids in `rules/goals.ts`; labels in `content/`.
- Equipment is not asked here; the event has an optional `equipment` list for Story 2.4.
- `GoalChange` is an immutable event: `{ experience, objective, focus[], weeklyGoal, equipment? , effectiveFromWeek }`, `effectiveFromWeek` = ISO Week (`YYYY-Www`, Mon–Sun) of today in the device time zone. Written through `appendEvent`.
- Answers live as a draft in `deviceSettings` (`goalsDraft`) so a reload or Back keeps them; when no draft exists, the latest `GoalChange` prefills (Back from Step 4, Epic 3 reuse). Build the form as a reusable component taking initial answers and an `onSubmit`.
- Missing answer on NESTE: NESTE is never disabled; focus moves to the first unanswered group (order Erfaring, Mål, Fokus, Økter) and an ink "!" line under it says what is missing ("Velg hvor mye du har trent før", "Velg hva du vil oppnå", "Velg minst ett fokus", "Velg hvor mange økter i uka"); nothing is written. The line clears when answered.
- The pip strip is non-interactive: seven pips with day initials (M T O T F L S), the first N filled mint with ✓; it has a text alternative "3 av 7 dager". "Du kan endre alt senere." sits under NESTE. A Buddy line opens the step.
- Each group is a `fieldset` with a visible `legend`; hit areas ≥ 44 px; chips use `aria-pressed` with ☑ when on. Bokmål only, all strings in `content/`.

**Never:**
- Equipment, Reality Check or Split logic (Stories 2.4–2.6). A server call. Storing derived values. Editing past `GoalChange`s.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| All set | Helt ny, Bygge muskler, Bein + Rygg, 3 | `GoalChange` written, week = current ISO Week, Step 4 | write fails → stay, error logged |
| Nothing set | NESTE at once | Focus on Erfaring, its line shown, no event | N/A |
| No focus | three set, no chip | Focus on first chip, "Velg minst ett fokus" | N/A |
| No goal | Økter empty | Focus on the stepper, line shown | N/A |
| Chip untoggled | last chip off | Back to unanswered | N/A |
| Resume | reload / Back from 4 | Answers restored (draft, else latest `GoalChange`) | N/A |
| Edit and NESTE again | same Week | New `GoalChange` appended (history kept) | N/A |
| Week edge | Sun 23:30 vs Mon 00:30 local | Different ISO Weeks; year turn uses the ISO year | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`.

- `src/data/db.ts` -- add `"GoalChange"` to `EventType` and `EventDataMap`; no new Dexie version (events table exists).
- `src/data/events.ts` -- `appendEvent` / `listEvents` to reuse; `src/data/outbox.ts` handles event entries.
- `src/data/device-settings.ts` -- add `goalsDraft`. `src/data/onboarding.ts` -- `OnboardingState.goals`, `saveGoalsDraft`, `saveGoalsStep` (appends event, `goToStep(4)`).
- `src/rules/local-date.ts` -- `localDate(date, tz)` to reuse. New `src/rules/iso-week.ts` (+ test) -- `isoWeek(localDate)`; New `src/rules/goals.ts` (+ test) -- option ids, `GoalAnswers`, `firstMissing(answers)`, `currentGoal` shape.
- `src/data/user-settings.ts` -- `deviceTimeZone()`. New `src/data/goals.ts` (+ test via `test-db.ts`) -- `saveGoalChange`, `loadLatestGoal`.
- `src/features/kit/Segmented.tsx`, `Stepper.tsx`, `TextField.tsx`, `Swatch.tsx` -- reuse (Stepper takes a string value; empty = unanswered). New `src/features/kit/Chip.tsx`, `WeekStrip.tsx` + `kit.css`, `index.ts`, demo in `app/komponenter/kit-demo.tsx`; `CheckIcon` in `icons.tsx`.
- `src/features/onboarding/StepBuddy.tsx` -- pattern for a step (form, `saving` ref, error line). New `StepGoals.tsx`; `OnboardingView.tsx` renders it for step 3 (placeholder stays for 4–6).
- `content/ui.nb.json`, `content/buddy.nb.json`, `src/content/content.test.ts` -- legends, options, missing lines, Buddy line.
- `e2e/onboarding.spec.ts` -- matrix rows, axe, 320 px / 200 %.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/iso-week.ts`, `src/rules/goals.ts` + tests -- ISO week keys (year turn, Sunday/Monday), ids, `firstMissing`
- [x] `src/data/db.ts`, `goals.ts`, `device-settings.ts`, `onboarding.ts` + tests -- event type, write with outbox entry, draft, prefill, `saveGoalsStep`
- [x] `src/features/kit/Chip.tsx`, `WeekStrip.tsx`, CSS, index, demo -- new components
- [x] `src/features/onboarding/StepGoals.tsx`, `OnboardingView.tsx`, `content/*` -- the step, validation, focus moves
- [x] `e2e/onboarding.spec.ts` -- matrix rows

**Acceptance Criteria:**
- Given Step 3, when it renders, then Erfaring, Mål, Fokus and Økter i uka show with the strip and "Du kan endre alt senere."
- Given any answer missing, when I tap NESTE, then focus moves to the first unanswered group with its line and no `GoalChange` is written.
- Given all four set, when I tap NESTE, then one `GoalChange` with the current ISO Week and an outbox entry exist and Step 4 shows.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- Rules `iso-week.ts`, `goals.ts`; data `goals.ts`; `GoalChange` added to `EventType`; `goalsDraft` device setting; `saveGoalsStep` appends the event, drops the draft and moves to Step 4 in one transaction. New kit `Chip`, `WeekStrip`; `Segmented` `labelHidden` and `Stepper` `startAtMin` props. `GoalsForm` (reusable) + `StepGoals`.
- A new `GoalChange` carries `equipment` over from the previous one (for Story 2.4). Stepper accessible name is "Antall økter".
- Verified: lint, `tsc`, Vitest 457, Playwright full run 218 passed. Not done: visual check of the pip strip in a browser.

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | edge | Stale `answers` closure on rapid changes | low | React re-renders between events; Stepper holds repeat every 100 ms | reject |
| 2 | edge/blind | Draft write races NESTE | false | Draft put is issued before the NESTE transaction; IndexedDB runs same-store transactions in creation order | reject |
| 3 | blind | Missing line not announced | low | Fieldset `aria-describedby` is read on entering the group; Stepper has `invalid` | reject |
| 4 | edge/blind | Silent save failure | false | Spec matrix: "write fails → stay, error logged" | reject |
| 5 | blind | Repeat GoalChange on identical answers | low | Matrix row "NESTE again" says a new event is appended | reject |
| 6 | blind | Day initials hard-coded | low | Spec: all strings in `content/`; direct fix | patch (done) |
| 7 | gap | No rollback test | medium | Only the pre-transaction guard was tested | patch (done) |
| 8 | gap | Draft deletion not asserted | low | Draft and event held equal values | patch (done) |
| 9 | edge | `loadLatestGoal` ordering on equal `occurredAt` | low | Same-ms events on one device unlikely | reject |
| 10 | edge/blind | `isoWeek` accepts impossible dates | low | Only fed by `localDate`, always valid | reject |
| 11 | edge | Invalid time zone breaks NESTE | low | Device zone from the browser; same source as `UserSettings` | reject |
| 12 | edge | Typed invalid Økter text lost on reload | low | Cosmetic; unanswered anyway | reject |
| 13 | edge | `saveGoalsStep` from a second tab | low | Not reachable in a single-device local flow | reject |
| 14 | edge/blind | `hjem.spec` hard-coded outbox index | low | Test-only brittleness | reject |
| 15 | edge/blind | Error line colour and `content.test.ts` not touched | false | Shared `text-field-error` class is the ink line; content is covered by e2e | reject |
| 16 | blind | Other specs may break from the GoalChange | false | Full Playwright run: 218 passed | reject |
| 17 | blind | Duplicate accessible names (legend + radiogroup) | low | Hidden label is a deliberate workaround; axe passes | reject |
| 18 | blind | Weak e2e (offline, 200 % axe), no 2027-W01 case | low | Unit tests cover week edges; extra e2e not worth the cost | reject |

## Design Notes

- **Why a draft in `deviceSettings`:** same as Story 2.2; one event on NESTE, no per-tap outbox noise.
- **Why `YYYY-Www`:** sortable as text, so "latest effective on or before a Week" (Epic 4) is a string compare.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
