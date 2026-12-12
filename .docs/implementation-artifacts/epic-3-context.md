# Epic 3 Context: Shape your own plan

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

In Plan the User edits the chosen Split (add, remove, reorder, change planned Set counts), builds their own Workouts from the Exercise library, and changes goals via "Endre mål" without losing any history. This gives users control over their training without AI help, and fills the library with enough variety (about 30-40 Exercises) to make plans worthwhile.

## Stories

- Story 3.1: See my plan
- Story 3.2: Edit the Workouts in my Split
- Story 3.3: Add Exercises from the library
- Story 3.4: Build my own Workout
- Story 3.5: Full Exercise library content
- Story 3.6: Endre mål

## Requirements & Constraints

- Plan shows the Split, its Workouts and the next rotation Workout; it never offers a way to start a Session.
- Exercises can be added, removed (with in-place confirmation) and reordered in any Split Workout, and planned Set counts changed. Reordering must never be drag-only.
- Own Workouts are built from a searchable, body-part-filterable library with machine/variation choice; each added Exercise defaults to 3 planned Sets; a Workout needs at least one Exercise; own Workouts are never part of Split rotation but can be started from Hjem via "Bytt".
- The library has about 30-40 Exercises, each with an Equipment type that decides its Machine Station. Library size, source and Exercise-to-Equipment mapping depend on an open content decision (PRD Q1); the content story is blocked until it is made.
- Endre mål may change experience, objective, focus, Weekly Goal and Equipment at any time. History is never deleted. A new Weekly Goal applies from the current Week only; past Weeks keep theirs. New Split options are offered, and the current Split stays active until the User picks one.
- Cross-cutting acceptance criteria apply: instant logging/non-blocking UI, offline-first, bokmål-only copy with a cozy non-judging tone, and accessibility (keyboard, screen reader, 320 px, 200 % text, WCAG 2.2 AA).

## Technical Decisions

- Local-first, facts-only: never persist derived values (next Workout, XP, etc.); derive them in the pure `frontend/src/rules` module (including rotation / "Neste"), never in components or backend.
- Writes only through `frontend/src/data` repositories (Dexie); each write and its outbox entry share one transaction. UI reads through live queries, then `rules/`.
- `Workout` and `Split` are editable LWW records: UUIDv7 ids made on device, `updatedAt` = max(now, prev + 1 ms), `deviceId` tiebreak, tombstone deletes (`deletedAt`), `schemaVersion` on every record.
- Goal changes are `GoalChange` events carrying `effectiveFromWeek`; per Week the latest effective one applies. Week = Mon-Sun keyed by ISO week of local start date. This must be verified by a `rules/` unit test (Vitest).
- Active Split is `UserSettings.activeSplitId`; choosing a Split writes `SplitChosen`. Switch Sessions never advance rotation.
- Session snapshot: a started Session holds an immutable copy of its Workout, so editing a plan never alters an open Session's room, Mini-map or XP bar.
- Content lives as reviewed JSON in `content/`; records store content ids only. Exercise ids are permanent kebab-case slugs (e.g. `exercise.bench-press-barbell`), never reused; placeholder ids from Epic 2 are kept or retired, not reused. Weight types: barbell, dumbbell, machine, cable, bodyweight. UI strings in bokmål only.
- Every Equipment type must map to a station sprite or the generic "Apparat" sprite; new sprites are 3x, Pikselstua style, rendered as DOM images with pixelated scaling. A Vitest content test checks unique Exercise ids, Equipment-to-sprite resolution and that template Exercises exist.
- Layering: screens (`src/app`, `src/features/*`) may use rules, data, api and content; `rules` imports only content types.
- Code, identifiers and content keys in English using PRD glossary names.

## UX & Interaction Patterns

- Plan layout: Split name, "Endre mål" entry, Workouts with Exercise rows (name, machine/variation, planned Set count), "Neste" tag, "Legg til øvelse", and a "Dine økter" section with "Lag egen økt". Empty state: Buddy says "Skal vi lage en plan?" with "Endre mål". Tapping START ØKT on Hjem with no Workout opens Plan.
- Row controls: always-present "Flytt X opp/ned" buttons, and a Fjern button of at least 44 px; repeated buttons carry the item name. Focus stays on the moved row's button after a move.
- Removal confirms in place: "Fjerne X fra Y?" with [Behold] (first, initial focus) and [Fjern]; Behold or Esc restores and returns focus to Fjern; after removal focus goes to the next row (or "Legg til øvelse"). Removing the last Exercise shows an in-place reason with "!" icon and OK, never a silently disabled button.
- Exercise library sheet is full-height: focus on its title, "Søk" field, body-part Chips, result rows with "Legg til". Filtering is live; the result count is announced once after typing pauses; the no-results line is "Fant ingen øvelser. Prøv et annet ord eller fjern filteret." Variants are chosen in place via a "Velg variant" Segmented. After adding, the sheet closes and focus returns to "Legg til øvelse". Exercises outside the User's Equipment are marked, not hidden.
- Saving an own Workout with zero Exercises moves focus to "Legg til øvelse" with an inline line.
- Endre mål reuses onboarding steps 3-6 as "Endre mål · Steg 1 av 4" to "4 av 4", all prefilled; Back from step 1 returns to Plan unchanged. Leaving before picking a new Split keeps updated goals and the current Split.
- Decorative glyphs are `aria-hidden`; text is live text only.

## Cross-Story Dependencies

- 3.3 provides the library sheet that 3.4 reuses; 3.4 reuses the 3.2 row controls.
- 3.1 is the base screen for 3.2, 3.3, 3.4 and 3.6.
- 3.5 is blocked on the PRD Q1 content decision and enriches the library used by 3.3 and 3.4.
- 3.6 reuses the Epic 2 onboarding goal steps and Split-option rules; it writes `GoalChange` and `SplitChosen` per Epic 2 conventions.
- Epic 1 supplies the Session snapshot, seed Exercises and Gym Room sprites; Epic 2 supplies the chosen Split and onboarding steps.
- Epic 4 (Story 4.2, "Bytt ▶" picker) consumes the own Workouts created here.
