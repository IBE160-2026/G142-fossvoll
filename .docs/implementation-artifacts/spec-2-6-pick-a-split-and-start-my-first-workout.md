---
title: 'Story 2.6: Pick a Split and start my first Workout'
type: 'feature'
created: '2026-12-12'
status: 'done'
baseline_commit: 'ca2ed4f90bd19dbd5a515022ad71f82ab35f0bce'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Step 6 is a placeholder that seeds a fixed Helkropp A/B plan. A User's goals, focus, Weekly Goal and Equipment never shape the plan, and they cannot start their first Workout from onboarding.

**Approach:** Step 6 "Velg plan": a Thinking indicator (≥ 1.2 s), then 2–3 rule-made Split option cards (name, Workouts per week, Workout list) each with Velg. Velg writes the Split; the User may add or remove Exercises in its Workouts, then START ØKT or "Til Hjem" completes onboarding (FR-8, AR-17, UX-DR13, UX-DR22).

## Boundaries & Constraints

**Always:**
- A pure `rules/` selector with Vitest tests picks 2–3 templates for the latest goal (Objective, focus, Weekly Goal, Equipment) and adapts them only by swapping in eligible Exercises (same muscle `group`, Equipment ticked or none ticked); an Exercise with no eligible swap is dropped; a Workout never ends empty, a template that would is skipped. Fewer than 2 eligible → fill from the remaining templates ignoring the Equipment filter, so options always exist, offline included. No goal → treat as Weekly Goal 3, no focus. Ranking: Workouts-per-week closest to the Weekly Goal first (never above 3 for goals 1–3), then focus overlap, then content order.
- `content/splits.nb.json`: Helkropp A/B (existing, seed id kept), Overkropp/Underkropp, Push/Pull/Bein, each Workout with planned Set counts. `content/exercises.nb.json`: placeholder Exercises added, each with `equipmentId` (existing five types only) and a `group` (bein, rygg, bryst, skuldre, armer, mage); permanent ids.
- Thinking indicator: Buddy with a 3-step thought bubble, shown ≥ 1.2 s, announced once ("Buddy tenker …"), static under reduced motion. Cards then appear; focus moves to the first card's Velg.
- Velg: one `rw` transaction writes `Split`, its `Workout`s, `SplitChosen` and `activeSplitId` (outbox entries), reusing the seed-plan writer. Failure writes nothing; the next tap retries. The choice is final in this step; Epic 3 edits the plan.
- Chosen Split view: each Workout lists its Exercises with "Fjern" (asks in place, "Ta bort X?" with Behold/Ta bort; absent on a Workout's last Exercise) and "Legg til" (lists eligible Exercises not already in it, 3 planned Sets). Edits are `Workout` record writes (LWW + outbox).
- START ØKT starts a Session on the first Workout (`startOrResumeSession`), marks onboarding completed, goes to `/rom`; "Til Hjem" marks it completed and goes to `/`. Completed means `onboardingCompleted`, or an `activeSplitId` on a device with no `onboardingStep` (pre-onboarding installs); a chosen Split with step 6 resumes Step 6 on reload. New installs no longer seed Helkropp A/B.
- Strings in `content/` (bokmål), Buddy line per category with no-name variant if it names the User. Hit areas ≥ 44 px, 320 px, 200 % text, axe clean, keyboard and screen reader.

**Never:**
- A server call, AI, reorder/set-count editing, re-picking a Split in onboarding, storing derived options, changing Step 1–5 behavior.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Typical | goal 3, no Equipment | 2–3 cards, ≥ one with 3 Workouts/week | N/A |
| Equipment filter | only dumbbells ticked | Exercises swapped or dropped; all remain on ticked Equipment | N/A |
| Nothing fits | Equipment leaves a template empty | Template skipped; ≥ 2 options still | N/A |
| No goal | none stored | Defaults; options shown | N/A |
| Velg | tap on a card | Records written; edit view, START ØKT, "Til Hjem" | write fails → stay, retry |
| Remove last | Workout has 1 Exercise | No "Fjern" offered | N/A |
| Reload | after Velg | Step 6 edit view restored | N/A |
| START ØKT | chosen Split | Session on Workout 1; `/rom`; never onboarding again | start fails → stay |

</frozen-after-approval>

## Code Map

Paths under `frontend/` (`content/` at repo root as `@content`).

- `src/rules/split-options.ts` (new) -- `splitOptions(goal, content)` → options (+ test).
- `src/content/index.ts` -- `Exercise.group`; template `perWeek` derived from Workout count.
- `src/data/plan.ts` -- generalise `ensureSeedPlan` into `createSplit(workouts)`; add `updateWorkoutExercises`. `src/data/onboarding.ts` -- `completed` rule, `completeOnboarding`, drop `completeOnboardingInterim`; chosen plan in state.
- `src/features/kit/Thinking.tsx` (new), `StepPlan.tsx` + `PlanOptions.tsx` + `PlanEditor.tsx` (new, `OnboardingView.tsx` renders it; `StepPlaceholder.tsx` removed).
- `HjemView.tsx` -- START ØKT pattern. `ChoiceDialog`, `SpeechBox`, `RealityForm.tsx` -- reuse patterns.
- `e2e/onboarding.spec.ts`, `plan.test.ts`, `onboarding.test.ts`, `content.test.ts` -- update (seed tests keep `SEED_SPLIT_ID`).

## Tasks & Acceptance

**Execution:**
- [x] `content/*`, `src/content/index.ts`, `content.test.ts` -- templates, placeholder Exercises, groups
- [x] `src/rules/split-options.ts` + test -- selector
- [x] `src/data/plan.ts`, `onboarding.ts` + tests -- createSplit, workout edits, completion
- [x] `Thinking.tsx`, `StepPlan.tsx`, `PlanOptions.tsx`, `PlanEditor.tsx`, `OnboardingView.tsx`, strings
- [x] `e2e/onboarding.spec.ts` -- matrix rows, axe, 320 px

**Acceptance Criteria:**
- Given Step 6, when it opens, then Buddy thinks ≥ 1.2 s, then 2–3 cards with Velg show, offline too.
- Given I tap Velg, then a `SplitChosen` event, `Split`, `Workout`s and `activeSplitId` exist and no seed plan was written.
- Given the chosen Split, when I remove then add an Exercise, then the Workout record reflects it and keeps ≥ 1 Exercise.
- Given START ØKT, then a Session starts on Workout 1, `/rom` shows, and onboarding never shows again.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1: Blind Hunter, Edge Case Hunter, Verification Gap.

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | gap | 1.2 s minimum not pinned (e2e asserts > 300 ms) | medium | Constant can drop to 400 ms with CI green | patch |
| 2 | gap | Stored goal / focus wiring in StepPlan untested | medium | Swapping operands passes all tests | patch |
| 3 | gap/blind | Reduced motion on Thinking unverified | false | globals.css `@media (prefers-reduced-motion)` sets `animation: none !important` on `*` | reject |
| 4 | edge/blind | Silent failures on Velg, edit, finish | low | Matrix says "stay, retry"; same accepted pattern as 2.4 #12, 2.5 #2 | reject |
| 5 | edge/blind | START ØKT then completion fails leaves open Session | low | `startOrResumeSession` reopens the open Session, so a retry is idempotent | reject |
| 6 | edge/blind | Fill-in options ignore Equipment without a note | low | Spec Always sanctions the fill-in; copy question only | reject |
| 7 | edge | NaN / invalid Weekly Goal reaches selector | false | Goal comes from `validWeeklyGoal`-normalised events | reject |
| 8 | edge | Velg with `activeSplitId` already set by another tab | low | Needs a second tab or device before sync exists | reject |
| 9 | edge | Synced `activeSplitId` at step < 6 skips Velg | low | Sync is Epic 6 | reject |
| 10 | edge | Thinking restarts if state goes null | low | `useOnboarding` keeps last known state | reject |
| 11 | edge | Fjern confirmed after plan shrank to 1 Exercise | low | Data layer rejects empty Workout; not reachable in one flow | reject |
| 12 | blind | Focus overlap scored before Equipment adaptation | low | Spec ranking does not say; ranking only | reject |
| 13 | blind | Groups coarse (triceps swaps to biceps curl) | low | Placeholder content until Story 3.5 | defer |
| 14 | blind | "Legg til" flat long list, duplicated group label | low | Placeholder library; Story 3.5 | defer |
| 15 | blind | Goals above 3 get at most 3 Workouts; no 4+ template | low | Content has only the spec's three templates | defer |
| 16 | blind | Singular "1 økter" | false | Smallest template has 2 Workouts | reject |
| 17 | blind | JSON reformatting, naming, typing, test-name nits | low | Cosmetic; no named harm | reject |
| 18 | blind | Spec bookkeeping looks stale | false | Updated by the workflow in step 5 | reject |
| 19 | edge | `ensureSeedPlan` has no production caller | low | Kept as a wrapper used by tests | reject |
