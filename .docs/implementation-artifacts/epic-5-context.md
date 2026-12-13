# Epic 5 Context: Coach Buddy: effort, form and progression

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Logging gets smarter without getting slower: the User picks an Effort scale, rates Sets optionally, opens a How-To animation for the six launch Exercises, and Buddy suggests a small weight step up when the heaviest weight has stalled for two consecutive Weeks.

## Stories

- Story 5.1: Choose my Effort scale
- Story 5.2: Rate effort when I log a Set
- Story 5.3: How-To button and view
- Story 5.4: How-To animations for the six launch Exercises
- Story 5.5: Progression nudge

## Requirements & Constraints

- Effort scale is chosen in Settings (UI: "Innstillinger"): RPE, Lett/middels/tung, or 1–10. Default Lett/middels/tung. Switchable later; a switch applies to new Sets only, and existing Sets keep the scale they were logged with.
- Effort is always optional per Set; logging must never require it and accepting prefill stays one tap.
- How-To "?" is subtle, never auto-opens, never blocks logging, keeps entered kg/reps/Innsats; Exercises without How-To show nothing broken. Form-safety disclaimer required. Launch set: bench press (barbell), squat (barbell), shoulder press (barbell), biceps curl (dumbbell), lat pulldown (machine), triceps pushdown (cable). Form checked once against a named trusted source, never generated at runtime.
- Progression nudge: heaviest Set per calendar Week decides; same heaviest weight in two consecutive Weeks triggers; +2.5 kg barbell/machine/cable, +1 kg dumbbell; no nudge without weight; suppressed when last Session's heaviest Set was very hard (RPE ≥ 9.5, 9–10 on 1–10, "Tung"); unrated Sets never suppress; at most once per Exercise per Session. Both choices give equal XP and equally warm reaction. Messages from reviewed content, no medical advice.
- All UI strings bokmål. Hit areas ≥ 44 × 44 px. Everything works offline.

## Technical Decisions

- Effort scale lives in `UserSettings` (editable LWW record, written through the repository with outbox). Sets store the rating plus the scale it was logged with. `NudgeAnswer` is an immutable event.
- Nudge and other derived state are pure functions in `frontend/src/rules`, unit-tested with Vitest; components never re-implement them. Derived state is facts-only (nothing stored).
- Buddy lines, Exercise library, How-To metadata live as reviewed JSON in `content/` with permanent kebab-case ids; records store content ids only. How-To animations are precached by Serwist.
- Dexie access stays behind `data/` (boundary lint test); `rules/` imports no `@/data`.

## UX & Interaction Patterns

- Innstillinger is reached from a Menu row on the Buddy tab; own `<h1>` and document title. Innsats scale is a Segmented control with a one-line explanation per option.
- Logging sheet: Innsats control follows kg and reps steppers (Stepper for RPE step 0.5 / 1–10 step 1, Segmented Lett · Middels · Tung), starts "Ikke valgt" every Set; LOGG SETT always visible, sheet scrolls internally.
- How-To opens as a dialog with Choice-dialog focus rules (focus Lukk, trap, Esc, focus returns). Reduced motion stops animation on a readable frame.
- Nudge: "!" Emote bubble, Speech box, prefilled kg with "ny!" tag in the accessible value, Segmented "ny" / "Behold".

## Cross-Story Dependencies

- 5.2 depends on the scale setting from 5.1; 5.5's suppression depends on the rating stored by 5.2.
- 5.3 shows the "?" only where 5.4 supplies content; 5.4 is blocked on choosing a trusted technique source.
- Story 4.7's deferred Innsats caption in Økt-detalj is delivered by 5.2.
- Epic 4 retro A-4: consolidate shared `exerciseName` and date-label helpers before Epic 5 work spreads them further.
