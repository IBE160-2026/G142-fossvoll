---
title: 'Story 3.5: Full Exercise library content'
type: 'feature'
created: '2026-12-13'
baseline_commit: 'c64cd84fe17379da286ae6355681ec99c7aff0a0'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/.docs/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The library has 29 placeholder Exercises on 5 Equipment types and no weight type, so Plan and own Workouts lack variety (bodyweight, machines) and the "Velg variant" step shows rack names instead of variant names.

**Approach:** Draft the PRD Q1 content (decided by the assistant, reviewed by the owner here): grow `content/` to 38 Exercises with `weightType`, add 6 Equipment types (all on the generic "Apparat" sprite) and variant labels, with a Vitest content test for ids, sprites and template references (FR-11, AR-22).

## Boundaries & Constraints

**Always:**
- Existing Exercise, Equipment, family and sprite ids are kept unchanged and never reused (AD-10). Seed Split templates and their Exercises stay as they are.
- Every Exercise gets `weightType` ∈ `barbell | dumbbell | machine | cable | bodyweight`; kebab-case `exercise.*` id; bokmål name; existing `group` (bein, rygg, bryst, skuldre, armer, mage) as its body part.
- New Equipment (kgStep 2.5, `spriteId: "sprite.generic-machine"`, no new art): `equipment.leg-press-machine` Beinpress · `equipment.chest-press-machine` Brystpressmaskin · `equipment.leg-curl-machine` Lårcurlmaskin · `equipment.leg-extension-machine` Beinstrekkmaskin · `equipment.pull-up-bar` Chinsstang · `equipment.floor-mat` Gulvmatte.
- New Exercises (9, appended after existing ones): Chins (rygg, pull-up-bar, bodyweight) · Hengende beinløft (mage, pull-up-bar, bodyweight) · Armhevinger (bryst, floor-mat, bodyweight) · Setebro (bein, floor-mat, bodyweight) · Beinpress (bein, machine) · Brystpress i maskin (bryst, machine, family bench-press) · Lårcurl i maskin (bein, machine) · Beinstrekk i maskin (bein, machine) · Tåhev med manualer (bein, dumbbell).
- Optional `variant` label on Exercises in a family ("Stang", "Manualer", "Kabel", "Maskin"), required there; "Velg variant" shows it instead of the Equipment name.
- weightType matches Equipment: bodyweight only on `pull-up-bar`/`floor-mat`; dumbbell on the rack; cable on the cable machine; barbell on bench/squat rack; machine on the rest.

**Never:**
- Renaming or removing existing ids or Exercises, new sprite art, Exercise descriptions/how-to text (5.3), Equipment-ticking UI changes, changing Split templates, DB schema changes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Library | Open library in Plan | 38 Exercises; Chins, Armhevinger etc. listed; families collapse as before | N/A |
| Variants | Add Benkpress | "Velg variant" shows Stang / Manualer / Maskin | N/A |
| New Equipment | Room with Chins | Station uses the generic "Apparat" sprite | N/A |
| Equipment filter | Only Gulvmatte ticked | Library tags other Exercises "Ikke i utstyret ditt" | N/A |

</frozen-after-approval>

## Code Map

Paths under `frontend/` unless noted.

- `../content/exercises.nb.json` -- add `weightType`, `variant`; 9 new Exercises.
- `../content/equipment.nb.json` -- 6 new Equipment (generic sprite).
- `src/content/index.ts` -- `Exercise.weightType`, `WEIGHT_TYPES`, optional `variant`.
- `src/features/plan/ExerciseLibrarySheet.tsx:202` -- variant option label: `variant ?? equipmentLabel`.
- `src/content/content.test.ts` -- "five Equipment types" test becomes 11; new content tests.
- `src/rules/exercise-library.test.ts`, `e2e/plan.spec.ts` -- fixtures/labels that name Equipment in "Velg variant".
- Reuse as-is: `spriteIdOf`, `kgStepOf`, `EquipmentForm` (lists all Equipment), `split-options` swaps.

## Tasks & Acceptance

**Execution:**
- [x] `../content/*.json`, `src/content/index.ts` -- add Equipment, Exercises, `weightType`, `variant` -- Q1 content
- [x] `src/features/plan/ExerciseLibrarySheet.tsx` -- show variant label -- deferred item from 3.3
- [x] `src/content/content.test.ts` -- ids unique/kebab-case, 30–40 Exercises, weightType valid and consistent with Equipment, every Equipment resolves to a sprite (own or generic), template Exercises exist, families have variant labels
- [x] existing unit/e2e tests -- update counts and variant labels the change breaks

**Acceptance Criteria:**
- Given the content, then it holds 38 Exercises with unique permanent ids, all 29 old ids intact.
- Given the library variant step, then options read Stang/Manualer/Kabel/Maskin.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

Implemented directly (no subagents). Lint, tsc, Vitest (602) and the full Playwright suite (266, against a rebuilt Docker frontend) pass. The sprite test "every Equipment's sprite has its own art" now allows the explicit generic id. Fixtures in two rules tests gained `weightType`.

## Spec Change Log

## Review Triage Log

Inline self-review (subagent layers not run; none requested).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | self | Six more Equipment chips in onboarding Step 4 / Endre mål | low | List renders from content; e2e and axe pass at 320 px | reject |
| 2 | self | Library not sorted or grouped by body part (deferred from 2.6) | low | Not in 3.5's ACs | defer (already logged) |

## Design Notes

The owner delegated the Q1 content decision to the assistant ("I draft the library"); this spec is the proposal for review. New machines share the generic sprite because new station art is optional (UX-DR25) and costly; one station per Equipment id still works. Bodyweight Exercises need Equipment ids (Chinsstang, Gulvmatte) so the room has a station for them.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npm test` -- expected: pass
- `cd frontend && npm run e2e` -- expected: pass
