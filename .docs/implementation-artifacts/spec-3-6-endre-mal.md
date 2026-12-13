---
title: 'Story 3.6: Endre mål'
type: 'feature'
created: '2026-12-13'
baseline_commit: '96c116292702bd75565d9a84b618c0ffda9c89cb'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** "Endre mål" in Plan is a disabled button, so John cannot change goals, Weekly Goal or Equipment, nor get new Split options, after onboarding.

**Approach:** Enable it to open a full-screen "Endre mål" flow that reuses the onboarding goal, Equipment, Hverdagen din and Split-option screens as "Steg 1 av 4" … "4 av 4", prefilled from the current goals. Goal changes append `GoalChange` events; picking an option makes a new active Split; history is never touched (FR-2, UX-DR33, AR-15).

## Boundaries & Constraints

**Always:**
- New route `/endre-mal` (full screen, no Tab bar, added to `PAGE_ROUTES`). Header title "Endre mål", sub "Endre mål · Steg n av 4"; the step lives in component state only, so a reload returns to step 1. Same focus/`<h1>`/document-title moves as onboarding. No device-settings drafts are read or written (stale onboarding drafts must not prefill).
- Prefill: goals and Equipment from the latest `GoalChange`; Hverdagen din from the stored `realityDraft`, else empty. Back on step 1 and the header Back return to `/plan` with nothing written; Back on steps 2–4 goes one step back with answers kept.
- Step 1 NESTE writes a `GoalChange` only when an answer differs from the latest (new `saveGoalsChange`, effective from the current ISO Week); Step 2 uses `saveEquipmentChange`; Step 3 uses `saveWeeklyGoalChange` when a lower goal is accepted. No write for unchanged answers. Past `GoalChange`s are never edited.
- New pure `rules/goals` function `weeklyGoalForWeek(changes, week)`: the Weekly Goal of the latest change whose `effectiveFromWeek` ≤ `week` (ISO Week keys sort as text), `undefined` when none; later changes in the same Week win.
- Step 4 shows `PlanOptions` (rule-made from the updated goals, "Buddy tenker …" first) plus a "Behold nåværende plan" button. Velg calls new `changeSplit`: one transaction writes a new Split, its Workouts, `SplitChosen` and sets `activeSplitId`; the old Split's records, Sessions and Sets stay untouched; own Workouts stay. Then go to `/plan` and announce "{split} er valgt." Leaving before Velg keeps the updated goals and the current Split.
- Open Sessions keep their Workout (snapshot). Bokmål in `content/ui.nb.json`; 44 px targets, 320 px, 200 % text, axe clean, keyboard-only works.

**Never:**
- Deleting history, Split or Workouts, editing past `GoalChange`s, changing the Buddy or account steps, new event types, server calls, AI.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Plan → "Endre mål" | Step 1 "Endre mål · Steg 1 av 4", answers prefilled | N/A |
| Back out | Back on step 1 | `/plan`, nothing written | N/A |
| Weekly Goal | Change 3 → 4, Neste | `GoalChange` effective this Week; `weeklyGoalForWeek` of an earlier Week still gives 3 | write fails: form stays, retry |
| No change | Neste with same answers | No new `GoalChange` | N/A |
| New plan | Velg an option | New active Split; old Split and history untouched; `/plan` shows it | write fails: cards stay, retry |
| Leave early | Behold nåværende plan | Goals updated, same Split, `/plan` | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/src/`.

- `features/plan/PlanView.tsx:30` -- `ChangeGoalsButton` is disabled; make it navigate to `/endre-mal` (also in the empty state).
- `app/endre-mal/page.tsx` (new, copy `app/onboarding/page.tsx`), `app/page-routes.ts` -- route; `features/endre-mal/EndreMalView.tsx` (new) -- header (`HeaderBar`), step state, reuse `GoalsForm`, `EquipmentForm`, `RealityForm`, `PlanOptions`, `Thinking`, `splitOptions`.
- `data/goals.ts` -- add `saveGoalsChange`; reuse `saveEquipmentChange`, `saveWeeklyGoalChange`, `loadLatestGoal`.
- `data/plan.ts` -- add `changeSplit` beside `createSplit` (same writes, no `activeSplitId` guard); `loadPlan` already follows `activeSplitId`.
- `rules/goals.ts` (+test) -- `weeklyGoalForWeek`; `data/goals.test.ts`, `data/plan.test.ts` -- data tests.
- `features/onboarding/OnboardingView.tsx` -- leave as is; its step components keep onboarding drafts.
- `content/ui.nb.json` -- `endre.*` strings; `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- flow, axe, 320 px.

## Tasks & Acceptance

**Execution:**
- [x] `rules/goals.ts` + test -- `weeklyGoalForWeek` -- AR-15 rules test
- [x] `data/goals.ts`, `data/plan.ts` + tests -- `saveGoalsChange`, `changeSplit` -- no-op on unchanged, old Split kept
- [x] route, `EndreMalView`, `PlanView`, `ui.nb.json` -- the four-step flow and navigation
- [x] `e2e/plan.spec.ts`, `e2e/a11y.spec.ts` -- matrix scenarios, keyboard-only, axe, 320 px

**Acceptance Criteria:**
- Given Plan, when I open Endre mål, change the Weekly Goal, pick a new Split, then Plan shows the new Split and a reload keeps it.
- Given a past Week, then its Weekly Goal is the one that applied then.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (613) and the full Playwright suite (271, rebuilt Docker frontend) pass. `createSplit` and `changeSplit` share a private `writeSplit`. The flow holds goals, Equipment and Hverdagen din answers in view state, so Back keeps them; the Hverdagen din prefill is the device's stored `realityDraft`. Added `answersDiffer` to `rules/goals` for the no-write-when-unchanged rule. An unreadable store or no goal sends the User back to Plan.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Reality answers typed in Endre mål are not saved to the device draft | low | Spec says in-memory flow and no draft writes; onboarding is completed | reject |
| 2 | self | Velg while an open Session exists | false | Sessions snapshot their Workout; `changeSplit` never touches Workouts of the old Split | reject |

## Design Notes

A route with in-memory step state (not the `onboardingStep` device setting) keeps onboarding resume logic untouched and makes "leave = nothing pending" true by construction. `changeSplit` duplicates `createSplit`'s writes minus the guard; share one helper.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass (rebuild the Docker frontend first)
