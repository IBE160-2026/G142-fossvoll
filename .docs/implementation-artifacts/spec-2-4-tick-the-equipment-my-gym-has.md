---
title: 'Story 2.4: Tick the equipment my gym has'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: 'a8ed860529043df256589eb85f0b66e367864c80'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Step 4 of onboarding is a placeholder. The app does not know which machines the User's gym has, so Split options (Story 2.6) could suggest Exercises the User cannot do.

**Approach:** Replace the Step 4 placeholder with "Utstyr": the five Equipment types from `content/` as Chips, NESTE and a secondary "Hopp over". NESTE with ticks stores the list on a new `GoalChange`; skipping stores no filter (FR-7, UX-DR12, AR-15).

## Boundaries & Constraints

**Always:**
- Chips show `content/equipment.nb.json` names in content order; the stored values are the permanent `equipment.*` ids. Chips are independent toggles (`aria-pressed`, ☑ when on, hit area ≥ 44 px) in one `fieldset` with a visible `legend`. A Buddy line opens the step. "Du kan endre alt senere." sits under the buttons. Bokmål only, strings in `content/`.
- NESTE with ≥ 1 tick appends a `GoalChange` copying the latest goal's answers (experience, objective, focus, weeklyGoal) plus `equipment`, with `effectiveFromWeek` = the current ISO Week, and moves to Step 5, in one transaction with its outbox entry. Past events are never edited.
- "Hopp over", and NESTE with nothing ticked, are the same: no filter. If the latest `GoalChange` has no `equipment` (or the same set is ticked again), nothing is written and Step 5 shows. If it has `equipment` (the User came Back and cleared or skipped), a new `GoalChange` without `equipment` is appended.
- Ticks live as a draft in `deviceSettings` (`equipmentDraft`) so a reload keeps them; with no draft, the latest `GoalChange`'s `equipment` prefills (Back from Step 5, Epic 3 reuse). Unknown ids are dropped. Build the form as a reusable component taking initial ids, `onSubmit(ids)` and `onSkip`.
- Equipment is optional: NESTE and "Hopp over" are never disabled and no error line exists. Step 3's NESTE keeps carrying `equipment` over (already done).
- "Hopp over" is a secondary button (`ButtonSecondary`) under NESTE.

**Never:**
- Eligibility filtering or Split selection (Story 2.6). Reality Check (2.5). A server call. Storing derived values.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Tick and NESTE | two chips on | `GoalChange` with those ids + goal answers, current Week; Step 5 | write fails → stay, error logged |
| Hopp over | no prior equipment | Nothing written; Step 5 | N/A |
| NESTE, none ticked | no prior equipment | Same as Hopp over | N/A |
| Same set again | Back, NESTE with unchanged ticks | Nothing written; Step 5 | N/A |
| Cleared after ticking | Back, untick all or Hopp over | `GoalChange` without `equipment`; Step 5 | N/A |
| Resume | reload / Back from Step 5 | Ticks restored (draft, else latest `GoalChange`) | N/A |
| Unknown id | stored id not in `content/` | Dropped from the chips and from what is written | N/A |
| Step 3 again | Back to 3, NESTE | New `GoalChange` still carries `equipment` | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/`; `content/` is at the project root.

- `src/data/goals.ts` -- `loadLatestGoal`, `saveGoalChange` (carry-over) to reuse; add `saveEquipmentChange(ids, now?, tz?)` (+ tests in `goals.test.ts`).
- `src/rules/goals.ts` -- add `normalizeEquipment(value, knownIds)` (drops unknown, content order, no duplicates) (+ `goals.test.ts`); `rules/` imports no `content/` runtime, so ids are passed in.
- `src/data/device-settings.ts` -- add `equipmentDraft: string[]`. `src/data/onboarding.ts` -- `OnboardingState.equipment`, `saveEquipmentDraft`, `saveEquipmentStep(ids)` (write + drop draft + `goToStep(5)` in one transaction) (+ `onboarding.test.ts`).
- `src/content/index.ts` -- `Equipment` list to reuse; add `"equipment-intro"` to `BUDDY_LINE_CATEGORIES`. `src/content/content.test.ts` checks every category has a line.
- `src/features/kit/Chip.tsx`, `ButtonSecondary.tsx`, `SpeechBox.tsx` -- reuse. `src/features/onboarding/GoalsForm.tsx` -- pattern (`saving` ref, error handling).
- New `src/features/onboarding/EquipmentForm.tsx` and `StepEquipment.tsx`; `OnboardingView.tsx` renders it for step 4 (placeholder stays for 5–6).
- `content/ui.nb.json` -- `onboarding.equipment.legend`, `.later`, `.skip`; `content/buddy.nb.json` -- `buddy.equipment-intro`.
- `e2e/onboarding.spec.ts` -- matrix rows, axe, 320 px / 200 %.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/goals.ts`, `src/data/goals.ts` + tests -- `normalizeEquipment`, `saveEquipmentChange` (no-op cases, clear case, outbox entry)
- [x] `src/data/device-settings.ts`, `onboarding.ts` + tests -- draft, prefill, `saveEquipmentStep`
- [x] `content/*`, `src/content/index.ts` -- Buddy line and strings
- [x] `src/features/onboarding/EquipmentForm.tsx`, `StepEquipment.tsx`, `OnboardingView.tsx` -- the step
- [x] `e2e/onboarding.spec.ts` -- matrix rows

**Acceptance Criteria:**
- Given Step 4, when it renders, then the five Equipment Chips, NESTE, "Hopp over" and "Du kan endre alt senere." show and no chip is on by default.
- Given two chips ticked, when I tap NESTE, then one `GoalChange` with those ids, my goal answers and an outbox entry exist and Step 5 shows.
- Given I tap "Hopp over" with no prior equipment, then no event is written and Step 5 shows.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- `normalizeEquipment` (rules), `saveEquipmentChange` (data, throws with ticks and no goal), `equipmentDraft`, `saveEquipmentStep`, `EquipmentForm` (reusable) + `StepEquipment`, Buddy line `equipment-intro`. Verified: lint, `tsc`, Vitest 473, Playwright 225 passed (before the last patch, unit-level only).

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | edge/blind | Ticks silently dropped when no `GoalChange` exists | low | Step 3 always writes one first; still silent loss if reached | patch (done: throws, test added) |
| 2 | gap | No test for stored list of only unknown ids | medium | Branch untested; mutation passes | patch (done) |
| 3 | blind | Draft write races / stale draft after delete | low | Same as 2.3 #2: IndexedDB orders same-store transactions | reject |
| 4 | edge | Rapid double toggle uses stale closure | low | Same as 2.3 #1 | reject |
| 5 | edge | Chips toggle during save | low | Save is one transaction; draft put precedes it | reject |
| 6 | blind | "Hopp over" erases visible ticks | false | Spec: skip = no filter, clearing event | reject |
| 7 | blind/edge | Empty Buddy line if category missing | false | `content.test.ts` requires a line per category | reject |
| 8 | blind | "Hopp over" may submit the form | false | `ButtonSecondary` defaults `type="button"` | reject |
| 9 | blind | Known-ids list repeated; duplicate "later" string; `_old` lint workaround | low | Cosmetic | reject |
| 10 | edge | Same-ms `occurredAt` ties; non-array garbage equipment | low | Same as 2.3 #9; not reachable | reject |
| 11 | blind/gap | Weak e2e (five-chip count, draft-vs-goal precedence) | low | Covered indirectly by resume rows | reject |
| 12 | blind | Save failure invisible | low | Matrix: "write fails → stay, error logged" | reject |

## Design Notes

- **Why no-op when nothing changed:** the `GoalChange` history stays meaningful for Epic 4; "Hopp over" is not a goal change.
- **Why a clearing event:** `GoalChange` is immutable and the latest applies, so removing a filter is a new event without `equipment`.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
