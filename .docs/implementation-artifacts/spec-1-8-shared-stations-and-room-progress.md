---
title: 'Story 1.8: Shared stations and room progress'
type: 'feature'
created: '2026-12-10'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '0d1d54ac70a77b9cee0b4cd7b918a7991570672a'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The room ignores logged Sets. Each tag always shows its station's first Exercise, so Skulderpress (sharing the Knebøystativ with Knebøy) can never be logged and a Workout can never be completed. NESTE, the tag badges, "Øvelse n av N" and the Edge chips never move.

**Approach:** Add pure progress rules over the Session's live Sets and drive the room from them: which Exercise each tag shows, its state, where NESTE stands, and what the Edge chips count. At a shared station the Logging sheet offers a one-tap "Bytt til <Exercise>".

## Boundaries & Constraints

**Always:**
- **Done.** An Exercise is done when its live Sets in this Session ≥ its planned Sets. "Unlogged" in the UX docs means not done. A station is done when all its Exercises are done.
- **Next.** The first not-done Exercise in Workout order, which may sit at a station already visited. When all are done there is no next.
- **Tag shows** (EXPERIENCE → Machine Station): the sheet's Exercise while its sheet is open there ("active"); else the first not-done Exercise there in Workout order; when all are done, the last one.
- **Tag state:**
  - **done:** `--machine-station-tag-background-done` tag, `badge-done` badge with ✓ in place of the number.
  - **next:** the station holds the next Exercise; the `notice-light` badge, as now.
  - **later:** everything else.
  - "Active" changes only which Exercise the tag shows, with no extra visual.
  - State never rides on colour alone: the ✓ glyph plus the accessible name.
- **Tag name** (UX focus model):
  - "Knebøy, øvelse 2 av 6, neste", "…, ferdig" or no suffix.
  - A shared station adds its other Exercises with their state: "Skulderpress, øvelse 3 av 6. Knebøystativ, også Knebøy, ferdig".
- **NESTE marker:** over the next Exercise's station. With all done, it sits over the Garderobe.
- **Header:** "Øvelse n av N" with n = the next Exercise's number; with all done, "Alle øvelsene er ferdige".
- **Edge chips:** "N til" counts the not-done Exercises at the stations past that edge. A tap walks to the nearest station that way with a not-done Exercise. With none, the chip hides.
- **Bytt til.**
  - At a station with other not-done Exercises, the sheet shows one "Bytt til <Exercise>" per such Exercise, under the title. Each is a ≥ 44 px button styled as a text link with ▶.
  - A tap reopens the sheet for that Exercise (fresh prefill and pips) and moves focus to its title. The tag then shows it.
  - The sheet never switches on its own: after Knebøy's 3rd Set it stays on Knebøy ("Sett 4 av 3").
- **Arrival** opens the sheet for the Exercise the tag shows. **Resume** opens it for the newest Set's Exercise.
- **Docked between stations:** points at the next Exercise, as now; with all done, "Garderobe" and "Gå til garderoben når du er ferdig".
- Derived each render from the live Sets. Nothing is persisted.
- Strings live in `content/`.

**Never:**
- Pip edit or delete, the Choice dialog, or extra pips past the plan: Story 1.8b.
- Target brackets or the skipped state (1.10). XP bar and Mini-map (1.9). A finish with Sets (1.10).
- No Dexie outside `src/data`, and no React in `src/rules`.
- Do not change the `stations()` grouping or the walk geometry.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Fresh Session | no Sets | tags as in 1.7; NESTE on the bench; "Øvelse 1 av 6" | N/A |
| Partly done | Benkpress 2 of 3, Buddy at the rack | NESTE stays on the bench; "Øvelse 1 av 6" | N/A |
| Bench done | Benkpress 3 of 3 | bench tag mint + ✓, "Benkpress, øvelse 1 av 6, ferdig"; NESTE on the rack | N/A |
| Shared switch | at the rack, sheet on Knebøy | "Bytt til Skulderpress" shown; a tap → sheet "Skulderpress", "Sett 1 av 3", focus on its title, tag "3 Skulderpress" | N/A |
| Shared after leaving | Knebøy 3 of 3, Buddy walks off | rack tag "3 Skulderpress", name "…. Knebøystativ, også Knebøy, ferdig" | N/A |
| Over plan | Knebøy 3 of 3, sheet open on it | stays on Knebøy, "Sett 4 av 3"; "Bytt til Skulderpress" still offered | N/A |
| All done | every Exercise at its plan | every tag done; NESTE over the Garderobe | N/A |
| Edge chip | 1280 px, the stations past the end all done | no end chip | N/A |
| Resume | newest Set is Skulderpress | Buddy at the rack, sheet on Skulderpress | N/A |
| All done, header | every Exercise at its plan | header "Alle øvelsene er ferdige"; docked panel "Garderobe" + "Gå til garderoben når du er ferdig" | N/A |

**Decisions (human, 2026-12-10):**
- **Scope:** Story 1.8 was split at the multi-goal check. Fixing a Set (pip dialog, edit, delete, extra pips) moves to Story 1.8b (`deferred-work.md`).
- **Done = all planned Sets:** an Exercise is done at logged ≥ planned, as in the `key-gym-room.html` mockup. One left at 2 of 3 stays NESTE.
- **All-done copy:** the header says "Alle øvelsene er ferdige". The docked between-stations panel shows "Garderobe" with "Gå til garderoben når du er ferdig". Both are flagged for copy review.
- **Size:** keep the full spec (about 2,500 tokens), since tag states, NESTE, Bytt til and the Edge chips share one set of progress rules.

</frozen-after-approval>

## Code Map

All paths are under `frontend/` unless noted.

- `src/rules/stations.ts`:
  - New `exerciseDone(exercise, sets)`, `stationDone`, `nextExercise(snapshot, sets)` → the `StationExercise | undefined`, and `stationState(station, sets, nextNumber)` → `"done" | "next" | "later"`.
  - `sessionProgress(snapshot, sets)`: `next` = the next Exercise's number, or undefined when all are done.
  - `stationCurrentExercise(station, sets, activeExerciseId?)` per "Tag shows".
  - `notDoneCount(station, sets)` for the Edge chips.
  - Sets are `LoggedSet` from `rules/logging.ts` (the `deletedAt` filter is the same as `setNumber`).
- `src/rules/stations.test.ts`: the matrix rules.
- `src/features/rom/RoomView.tsx`:
  - New props `sets: readonly LoggedSet[]` and `active?: { station: number; exerciseId: string }`.
  - `tagLabel` takes the state and the others' states.
  - `nextIndex` comes from the rules. When there is no next, the marker sits over the Garderobe slot centre (`slotLeft(lastSlot) + SLOT_WIDTH*scale/2`, `top` from `GARDEROBE_TOP`).
  - `exercisesPastEdges` gets the per-station `notDoneCount`. `walkPastEdge` skips stations that are done.
- `src/features/rom/room-layout.ts`: `stationPastEdge` takes an optional `eligible(i)` predicate.
- `src/features/rom/StationTag.tsx`: replace `next: boolean` with `state`, and render `CheckIcon` (from `kit/icons`) in the done badge.
- `rom.css`: `.station-tag[data-state=done]` and `.station-tag-badge[data-state=done]` with the existing tokens.
- `src/features/rom/RomScreen.tsx`:
  - `OpenSheet` gains `exerciseId`. Arrival takes it from `stationCurrentExercise(station, sets)`, and resume from `latestSet(sets).exerciseId`.
  - `shown` follows `sheet.exerciseId`. Pass `sets` and `active` to `RoomView`.
  - New `handleSwitch(exerciseId)`: a new key, `focus + 1`.
  - `progress`/`nextExerciseId` use the sets.
- `src/features/logging/LoggingSheet.tsx`:
  - New props `switchTo?: string[]` (Exercise ids) and `onSwitch(id)`.
  - Render the buttons right under the title row: `<button className="text-link …">` + `RightIcon`, because `TextLink` is a navigating `Link`.
  - Docked with no next: the all-done copy.
- `content/ui.nb.json`:
  - `rom.tag.done` "{name}, ferdig", the state variants inside `rom.tag.shared`'s others, and `logging.switch` "Bytt til {exercise}".
  - The all-done strings: `rom.progress.done` "Alle øvelsene er ferdige", `logging.docked.garderobe` "Garderobe" and `logging.docked.finish` "Gå til garderoben når du er ferdig".
- `e2e/room.ts` helpers; `TAGS_A` and its users must stay green.
- Reuse: `latestSet`, `setNumber`, `format`, `CheckIcon`/`RightIcon`, and the e2e Dexie seeding pattern in `logging.spec.ts:56-72`.

## Tasks & Acceptance

**Execution:**
- [x] `src/rules/stations.ts` + `stations.test.ts` -- the progress rules and the matrix as unit tests -- the single source the room and sheet read.
- [x] `room-layout.ts`, `StationTag.tsx`, `rom.css`, `RoomView.tsx` -- tag state, names, NESTE incl. Garderobe, Edge chips.
- [x] `RomScreen.tsx`, `LoggingSheet.tsx`, `logging.css` -- sheet by Exercise, Bytt til, resume on the newest Set's Exercise, the all-done docked panel.
- [x] `content/ui.nb.json` -- the new strings; `content.test.ts` stays green.
- [x] new `e2e/stations.spec.ts` -- the matrix end to end (seed Sets through IndexedDB where logging 18 Sets is slow), keyboard Bytt til with focus on the new title, the tag names, axe on a done tag, no sideways scroll at 320 px.

**Acceptance Criteria:**
- Given 375 × 812 at the Knebøystativ with Knebøy done, when John taps "Bytt til Skulderpress" and LOGG SETT, then a Skulderpress Set is stored, and after he walks away the tag reads "3 Skulderpress".
- Given a keyboard only, when every Exercise is logged to plan through the tags and Bytt til, then every tag is announced "…, ferdig" and NESTE sits over the Garderobe.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- **NESTE over the Garderobe hangs under its sign.** At `GARDEROBE_TOP` the marker sat fully under the "GARDEROBE · FERDIG" sign (`top-2 right-2`) and was invisible. With all done it is still centred on the Garderobe slot, but its top edge is `max(GARDEROBE_TOP·scale, sign bottom + 6 px)` (the sign is measured) and `data-at="garderobe"` hangs it from `top`. The marker now renders before Buddy, so he walks in front of it on the rug (at 2× he covers part of it).
- **Tag name suffix is per Exercise.** The shown Exercise and each of the others get ", ferdig" / ", neste" / nothing from their own state (`exerciseState`). The tag's colour state stays per station (`stationState`). So an active, done Knebøy at a NESTE rack reads "Knebøy, øvelse 2 av 6, ferdig. Knebøystativ, også Skulderpress, neste".
- The header's "Øvelse n av N" now waits for the Sets to load (a frame) instead of reading the snapshot alone.
- **Resume no longer pans the camera.** Since 1.6, placing Buddy at a station on load moved `.room-world` through its 0.3 s transition (0 → −233 px at 375 px). 1.7's resume test passed only because the sheet usually appeared after the pan; 1.8's timing made `buddySlot` measure mid-pan (about 2 in 20 runs failed, and 20/20 passed at baseline). The `placed` effect now sets `data-following`, places Buddy and the camera, forces a style read, then removes it. The resume test then passed 20/20 in the full check.
- **Flaky Story 1.6 test, deferred.** `rom.spec.ts:195` (the Edge chip walk) reads the camera while its settle pan is still running. It failed 4 of 40 at the 1.7 baseline, so it is pre-existing and is logged in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG | A shared tag's other Exercise announced ", neste" is never asserted | low | Pre-verified gap: no unit or e2e case covers `exerciseState` "next" for a non-shown Exercise | patch (test) |
| 2 | VG | Re-arriving at a shared station after "Bytt til" keeping the switched Exercise is untested | low | Pre-verified gap: dropping the same-station branch in `handleArrive` passes every test | patch (test) |
| 3 | BH | A done Exercise at a shared station cannot be reopened (no "Bytt til" for done ones) | low | Real, but the frozen intent offers "Bytt til" only for not-done Exercises (EXPERIENCE: "another unlogged Exercise"); 1.9's Mini-map opens the sheet for any Exercise | reject |
| 4 | BH | "Bytt til" remounts the whole sheet and replays the phone slide-up | low | `handleSwitch` bumps `sheet.key`, the `LoggingSheet` key, so `logging-sheet-up` runs again on every switch; keying the inner `OpenSheet` by Exercise resets the form without the slide | patch |
| 5 | BH | Tag names with two or more other Exercises are hard to parse; `tagLabel` has no unit tests | low | The seed has one shared pair; three Exercises on one Equipment needs Epic 3 Workouts; the fix is a new pure module and wording | reject |
| 6 | BH | No status message when an Exercise finishes, NESTE moves or all are done | false | The UX rule is exactly one status message per log (1.7); EXPERIENCE's status-message list has no progress event; the state is in each tag's name | reject |
| 7 | BH | Tracking files: no `1-8b` key in sprint status, `source_spec: none`, spec and sprint status disagree | low | `source_spec: none` is the format Build's step 1 prescribes; the status difference is synced at the present step by design; the missing 1.8b key is added to `sprint-status.yaml` | patch (tracking) |
| 8 | BH | The Code Map no longer matches the code (`exerciseState`, `tagLabel` arguments) | low | The fix edits this build's spec; the per-Exercise suffix matches the frozen "with their state" | reject |
| 9 | BH | `exercisesPastEdges` keeps the stale parameter name `stationSizes`; no unit case for zero counts | low | It now receives not-done counts; a rename and one test case are direct | patch |
| 10 | BH | NESTE now renders under Buddy at every station, not only the Garderobe | low | The station marker sits above the sprite (`FLOOR_Y - sprite.height - 2`), clear of Buddy's standing row; no overlap shown | reject |
| 11 | BH | With all done on a phone, the Edge chips hide and nothing points to an off-screen Garderobe | low | The frozen intent says "With none, the chip hides"; the Garderobe stays reachable by tab, Joystick and walking | reject |
| 12 | BH | `shown` has no fallback when `sheet.exerciseId` is not at the station | false | `handleSwitch` ids come from `switchTo` (that station's Exercises), and resume takes the station from the same newest Set (`resumeStationIndex`) | reject |
| 13 | BH | `handleArrive` uses `sets ?? []`, so an arrival before the Sets load opens the wrong Exercise | false | `RoomView` mounts only when `ready` (Session and Sets loaded), so no arrival can come earlier | reject |
| 14 | BH | The "Partly done" matrix row is tested with Buddy at the bench, not at the rack | low | `stations.spec.ts` asserts NESTE after 2 Sets without walking away; the row says Buddy is at the rack | patch (test) |
| 15 | BH | The e2e tests are tied to literals: done colour `rgb(…)`, `markerSlot` 56 and scale 3, `openSessionId` takes `at(-1)` | low | The colour literal pins the token value on purpose; `at(-1)` is the newest by `[type+id]` order with UUIDv7 ids; `markerSlot` should reuse `SLOT_ART_WIDTH` from `room.ts` | patch (56 → `SLOT_ART_WIDTH`) |
| 16 | BH | A blank line was left in `stations.test.ts` | low | A direct deletion | patch |
| 17 | EC | The same `exerciseId` twice on one Equipment: "Bytt til" offers the shown Exercise, keys duplicate, Set counts shared | low | Unreachable: the seeded Workouts list each Exercise once; a Workout builder is Epic 3; the guard adds branches | reject |
| 18 | EC | `openSessionId` throws a `TypeError` before any `SessionStarted` | low | A test helper failing loudly on a setup mistake is acceptable | reject |

## Design Notes

- **Why done = planned reached:** the mockup counts Knebøy as done at 3 of 3 and keeps NESTE on Exercise 1 while Buddy logs elsewhere ("possibly one already visited").
- **Bytt til is a button, not `TextLink`:** it changes the sheet, not the route. It reuses the `text-link` look with the 44 px target from EXPERIENCE ("Bytt ▶").

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
