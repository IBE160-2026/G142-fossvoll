# Epic 2 Context: Meet Buddy and get a plan

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A new User goes through a 6-step onboarding on first launch: creates (locally) an account, meets and customises Buddy, sets goals, ticks Equipment, answers "Hverdagen din" (Reality Check), picks one of 2–3 rule-based Split options, and starts the first Workout. The whole flow works offline; only the email is kept on the device (never the password) until server accounts arrive in Epic 6. Onboarding replaces Epic 1's temporary seed plan.

## Stories

- Story 2.1: Onboarding frame and account step
- Story 2.2: Meet Buddy and make him mine
- Story 2.3: Set my goals
- Story 2.4: Tick the equipment my gym has
- Story 2.5: Hverdagen din (Reality Check)
- Story 2.6: Pick a Split and start my first Workout

## Requirements & Constraints

- Onboarding is full-screen on first launch (no Tab bar or rail) and resumes at the same step with earlier answers after close or reload. It must work fully offline, including the Reality Check and Split options.
- Account details are kept on the device except the password, which is never written to device storage. Account creation, email-taken handling and sign-in are Epic 6.
- Goals: Experience, Objective, focus body parts and Weekly Goal are all required before Split options appear; Equipment is optional. A missing answer moves focus to the first unanswered group with an inline line; NESTE is never disabled.
- Reality Check: fixed questions about job, busy weekends, kids and school. Rule: each yes counts 1 point, realistic max = 6 − points (min 2); conflict if the Weekly Goal exceeds that max, suggestion = the max. Messages are reviewed and non-blaming.
- Split options are always produced by rules (2–3 templates matching Objective, focus, Weekly Goal and Equipment, adapting only by swapping in eligible Exercises). AI is an optional online layer and is Epic 6.
- Buddy look: body shape and name "Buddy" are identical for all; gender only changes which hair presets are offered first. The user's own name is saved and used in Buddy lines (each such line needs a no-name variant).
- UI is bokmål only, all strings in `content/`. WCAG 2.2 AA: keyboard and screen reader, 320 px, 200 % text, hit areas ≥ 44 px, axe check per screen. Tone never shames or pressures.

## Technical Decisions

- Local-first, facts-only: persist only events and editable records; derive everything else in `rules/`. All writes go through `src/data` repositories (UUIDv7 ids, `updatedAt`/`deviceId`, outbox entry in the same Dexie transaction).
- Goals are history: each change is a `GoalChange` event with `effectiveFromWeek` = the current ISO Week; the latest effective one applies per Week. Onboarding writes the first one; Equipment is carried on a later `GoalChange`. Immutable events: `GoalChange`, `SplitChosen`.
- `BuddyLook` is a singleton editable record (id `buddy-look`, last-write-wins). `UserSettings` (singleton `user-settings`) holds the name and `activeSplitId`.
- The Reality Check conflict check and the Split selector are pure `rules/` functions with Vitest tests; `rules/` imports only `content/` types.
- Content ids (Exercises, Equipment, Split templates, message ids) are permanent kebab-case slugs, never reused. Records store ids, not text.
- Placeholder library Exercises (each with an Equipment type and permanent id) are used until the full library in Story 3.5.
- Epic 3's "Endre mål" reuses onboarding steps 3–6 prefilled, so build those steps as reusable forms.

## UX & Interaction Patterns

- Header shows read-only "Steg n av 6" and a Back icon (back one step, keeps answers). On each step change focus goes to the step's `<h1>` and the document title changes. Each question is a `fieldset` with a visible `legend`.
- Steps: 1 Konto, 2 Møt Buddy, 3 Dine mål, 4 Utstyr (with "Hopp over"), 5 Hverdagen din (one Speech box message at a time), 6 Velg plan.
- Components: Text field (16 px, validate on blur, ink error line with "!", `aria-invalid`, `aria-describedby`, correct `autocomplete`), Segmented, Chip (`aria-pressed`), Stepper with 7-day pip strip, Swatch, Speech box, Thinking indicator (≥ 1.2 s, announced once "Buddy tenker …"), Split option card with Velg.
- Step 6 ends with START ØKT or "Til Hjem"; onboarding is then marked complete and never shown again on this device. Buddy at 6× on this screen, whole-number scale.

## Cross-Story Dependencies

- 2.1 builds the frame and persisted progress that 2.2–2.6 plug into, and stops writing the Story 1.4 seed plan for new installs.
- 2.2 replaces Epic 1's default Buddy look on Hjem and in the Gym Room, and adds the user's name to Buddy lines.
- 2.3 writes the first `GoalChange`, consumed by 2.4 and 2.5 (new `GoalChange`s) and by 2.6's selector.
- 2.6 writes `SplitChosen`, `Split`, `Workout` records and `activeSplitId`, then hands off to Story 1.5 (START ØKT).
- Epic 3 reuses steps 3–6; Epic 4 derives the sign-up Week from the first `GoalChange`; Epic 6 turns the pending email into a real account.
