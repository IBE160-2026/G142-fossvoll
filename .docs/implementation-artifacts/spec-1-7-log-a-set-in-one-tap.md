---
title: 'Story 1.7: Log a Set in one tap'
type: 'feature'
created: '2026-12-10'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '31c874ce77f368b528d0682e760903c1b2020747'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buddy reaches a station (Story 1.6), but no Logging sheet opens and nothing can be logged. The core loop has no `Set`.

**Approach:**
- When Buddy arrives at a station, a Logging sheet opens for the Exercise that station's tag shows. It is prefilled from history, so one tap on LOGG SETT durably writes a `Set` and its outbox entry.
- The tap then gives feedback: a Toast, one status message, the next Set prefilled and a rest state.
- The sheet collapses when Buddy walks away. It docks as a right panel on desktop and on short viewports. Reopening resumes at the station.

## Boundaries & Constraints

**Always:**
- **Open.**
  - A station arrival (`onArrive`, 0-based `index`) opens the sheet for `stationCurrentExercise(station)` and moves focus to its title (`h2`, `tabIndex=-1`). The door and the Garderobe never open it.
  - The sheet shows:
    - the Exercise name;
    - the meta line "Sett n av N", with " · fylt inn fra sist" added when the prefill comes from a stored Set;
    - Set pips (planned count: done ✓ / now ▶ / to-do empty, with state also in text);
    - kg and reps Steppers;
    - a sticky LOGG SETT;
    - a caption strip.
  - On phones it slides up (`transform`, instant under reduced motion).
- **Prefill.** The values come from the newest non-deleted `Set` of that Exercise, in any Session (newest by UUIDv7 id). This covers "the last Set in this Session, else the last Session". With no Set ever, reps are 10 and kg is 0, and the Speech box says "Første gang! Velg en vekt som føles grei."
- **Stepper (new kit component).**
  - − / + change kg by the Equipment's `kgStep` (2.5, or 1 on the dumbbell rack) and reps by 1. Holding a button repeats after 400 ms, every 100 ms.
  - The value is an `<input inputmode="decimal">` with `role="spinbutton"`, `aria-valuenow` and `aria-valuetext` ("62,5 kilo", "8 reps"). Arrow keys step it. It accepts a decimal comma or point.
  - Invalid values are reps that are empty, 0 or not a whole number, and kg that is empty, negative or over 500. They show "!" + "Sjekk tallet" and `aria-invalid`. LOGG SETT then focuses the first invalid input and logs nothing.
- **Log.**
  - `logSet` writes the `Set` and its outbox entry in one `rw` transaction. Inside the transaction it rejects when the Session is missing or finished.
  - Only after the commit: Toast "Sett n logget · 60 kg × 8" (≥ 5 s, replacing any earlier one), exactly one status message "Sett n logget, 60 kilo, 8 reps. Pluss 15 XP.", the next Set prefilled, and the rest state.
  - `n` is that Exercise's Set count in this Session.
  - Each tap logs one Set. Taps are chained, never dropped, and never wait on an animation.
- **Rest state.** The caption strip shows "Pust ut litt. Klar når du er." and a count-up "Pause m:ss" since the last log. The count-up is not announced and there is never a countdown.
- **Save failure.** Retry silently twice (after 200 ms and 1 s). The values stay in the sheet, and nothing is acknowledged. If it still fails, the Speech box says "Jeg fikk ikke lagret settet. Prøv igjen?" with a "Prøv igjen" action that retries.
- **Walk away.**
  - A walk start toward another spot collapses the sheet and focuses the destination's tag (or the Garderobe button).
  - When the Joystick first moves Buddy, the sheet collapses and the tag of the station he left is focused.
- **Docked** (≥ 1024 px wide or < 480 px high).
  - A 360 px right panel sits beside the room: full height below the header, a 3 px ink left edge and no drop. kg and reps sit side by side.
  - Between stations it shows the NESTE Exercise's name and "Gå til apparatet for å logge".
  - Elsewhere the sheet is a flex sibling under the room, `position: sticky; bottom: 0`. Its body scrolls, and LOGG SETT is never hidden at 320 px, 200 % text or 812 × 375.
- **Resume.** Reopening the open Session places Buddy at the station of its newest logged Set, and the sheet is open there. Focus stays on the `<h1>` (the view-change rule). With no Sets he starts at the door.
- **Content.** All strings live in `content/` (bokmål, sentence case, decimal comma). The steps go in `equipment.nb.json` as `kgStep`.

**Never:**
- No Buddy reaction to a log (lift, cheer, heart, sip): that is Story 1.7b. Buddy keeps his idle pose.
- No Set pip editing or deleting, "Bytt til …", tag states, NESTE moves or extra pips (1.8). No XP bar or XP pop (1.9). No finish with Sets (1.10). No stale handling (1.11). No Effort, How-To or nudge (Epic 5).
- Never persist derived values (Set number, the prefill, the current station).
- No Dexie imports outside `src/data`, and no hard-coded user-facing strings.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First time | arrive at bench, no Sets ever | 10 reps, 0 kg; "Sett 1 av 3"; first-time line | N/A |
| One tap | prefill 60 × 8, tap LOGG SETT | Set committed; Toast "Sett 1 logget · 60 kg × 8"; one status message; "Sett 2 av 3 · fylt inn fra sist" | N/A |
| Next Session | Benkpress last logged 60 × 8 | prefill 60 × 8, "· fylt inn fra sist" | N/A |
| Steps | dumbbell rack, kg 10, + | 11 | barbell: 12,5 |
| Invalid | reps "0", tap LOGG SETT | "Sjekk tallet", focus to reps, no Set | N/A |
| Double tap | two quick taps | two Sets, Toast "Sett 2 …" | N/A |
| Write fails | `logSet` rejects 3× | no Toast, values kept, Buddy asks; "Prøv igjen" logs once | retries |
| Walk away | sheet open at bench, tap lat tag | sheet collapses, focus on lat tag, opens at lat on arrival | N/A |
| Over plan | 3 of 3 logged, tap again | 4th Set saved, "Sett 4 av 3" | N/A |
| Resume | reload after a Set at rack | Buddy at rack, sheet open, Sets intact | N/A |
| Docked | 1280 × 800, Buddy at door | panel "Gå til apparatet for å logge" | N/A |

**Decisions (human, 2026-12-10):**
- **Split:** Buddy's log reaction (lift → cheer with a heart → sip at rest) moves to Story 1.7b (`deferred-work.md`). For 1.7b, draw a new 2-frame sip pose from the idle frame plus the bottle.

</frozen-after-approval>

## Code Map

All paths are under `frontend/` unless noted.

- `src/data/db.ts`
  - Add `SetRecord extends EditableRecord { sessionId; exerciseId; weightKg; reps; loggedAt }` and `"Set"` to `EditableType`.
  - Add Dexie `version(5)` with `sets: "id, sessionId, exerciseId"`, additive and with no upgrade function.
- New `src/data/sets.ts`:
  - `logSet(input, now)` in a custom `rw` transaction over `[sets, outbox, events, deviceSettings]`, like `finishZeroSetSession` in `session.ts`. Reuse `stampEditable`, `getDeviceId`, `appendOutbox`/`toOutboxEntry` and `uuid` v7.
  - The live hooks `useSessionSets(sessionId)` and `useLatestSet(exerciseId)`, following the try/catch pattern of `useOpenSession`.
- New `src/rules/logging.ts`: pure functions `prefill`, `validateSet`, `parseDecimal`, `setNumber` and `resumeStationIndex(stations, sets)`. Also `src/rules/xp.ts` with `XP_PER_SET = 15` (1.9 extends it).
- `content/equipment.nb.json` + `src/content/index.ts`: `kgStep` per Equipment. `content/buddy.nb.json`: the categories `first-time` and `save-failed` (extend `BUDDY_LINE_CATEGORIES`). `content/ui.nb.json`: the sheet, Stepper, Toast, status, docked and pip strings.
- New `src/features/kit/Stepper.tsx`, plus styles in `kit.css` (tokens `--stepper-*`, `--stepper-stack-below`). Export it from `kit/index.ts` and add it to `src/app/komponenter/kit-demo.tsx`.
- New `src/features/logging/LoggingSheet.tsx` + `logging.css` (tokens `--logging-sheet-*`, `--set-pip-*`). The architecture places logging in `features/logging`. Reference markup: `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/key-gym-room.html:159-205`.
- `src/features/rom/RoomView.tsx`:
  - Add the props `initialStation?: number` (places Buddy there and sets the camera, with no arrival) and `onLeave(destination?: Spot)`.
  - `onLeave` fires on walk start (in `walkTo`, not under reduced motion's instant arrival to the same spot) and on the Joystick's first move (`steering.moved`).
- `src/features/rom/RomScreen.tsx`:
  - It owns the sheet state (the open station index), the Toast, the Speech box line and the docked layout (`flex-row` when docked).
  - It waits for both the Session and the Sets before mounting `RoomView`.
  - It uses `useStatus()` for the one announcement.
- Reuse: `Toast`, `SpeechBox`, `ButtonPrimary`, `useStatus`, `useRoomScale`/`SHORT_VIEWPORT_MAX_HEIGHT`, `format`.
- `e2e/rom.spec.ts` (helpers `startSession`, `tag`, `waitForArrival`). Tests that assume "a station arrival does nothing" must now expect the sheet.
- Do not change: the `stations()` grouping, the `stationCurrentExercise` semantics (1.8), or the walk geometry.

## Tasks & Acceptance

**Execution:**
- [x] `src/data/db.ts`, `sets.ts` + `sets.test.ts` -- the schema v5, `logSet` and the hooks. Test the atomic commit (outbox entry present), a rejection on a finished or missing Session (nothing written), and the v4 → v5 upgrade keeping events.
- [x] `src/rules/logging.ts`, `xp.ts` + tests -- the matrix rows for prefill, steps, validation, Set number and resume station.
- [x] `content/*.json`, `src/content/index.ts` -- the strings, `kgStep` and the categories; `content.test.ts` stays green.
- [x] `src/features/kit/Stepper.tsx`, `kit.css`, `kit-demo.tsx` -- the Stepper with hold-repeat, keyboard, invalid state and spinbutton semantics.
- [x] `src/features/logging/LoggingSheet.tsx`, `logging.css` -- the sheet, pips, rest state, docked variant and chained logging with retry.
- [x] `src/features/rom/RoomView.tsx`, `RomScreen.tsx` -- the arrival/leave wiring, focus moves, Toast, status, Speech box, docked layout and resume.
- [x] `e2e/rom.spec.ts` (or a new `e2e/logging.spec.ts`) -- the matrix rows end to end, including a Dexie read of `sets` + `outbox`, the one `role=status` message, docked at 1280 × 800 and 812 × 375, axe, no sideways scroll, LOGG SETT in view at 320 px / 200 % / 812 × 375, and resume after reload.

**Acceptance Criteria:**
- Given 375 × 812 on touch, when John taps the Benkpress tag and then LOGG SETT, then the sheet opens on arrival with focus on "Benkpress", and one tap logs a Set within 100 ms of the commit.
- Given offline, when a Set is logged and the app is reopened, then the Set is still there and Buddy is at that station.
- Given CI, then lint, `tsc`, Vitest and Playwright pass.

## Implementation Notes

- **No finish with Sets until 1.10.**
  - `finishZeroSetSession` rejects a Session with a live Set, inside its transaction.
  - In the UI, Back with Sets returns to Hjem and leaves the Session open, and arriving at the Garderobe with Sets does nothing. Story 1.10 replaces both.
- **1280 px:** the 360 px docked panel leaves a 920 px room view, so the room no longer fits and an Edge chip shows. The 1280 tests in `rom.spec.ts` were rewritten for this.
- **The Joystick** is `position: absolute` inside the room view, so it never covers the phone sheet.
- **e2e helpers** moved to `e2e/room.ts`. The new cases are in `e2e/logging.spec.ts`.
- **Copy for human review:** `logging.caption.ready`, the Stepper names "Kilo"/"Reps", and "Mindre vekt"/"Mer vekt"/"Færre reps"/"Flere reps".
- **Double tap:** two commits within 50 ms announce only the last status message (`StatusProvider` keeps the newest). Each Set still gets its Toast.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | BH, EC, VG | A Set that failed to save is lost or retried on the wrong sheet: `failed` is a single slot that is cleared on arrive, leave and any later commit | medium | `RomScreen.tsx:149,156,165` call `setFailed(null)`. Walking away, or a later queued Set committing, drops the unsaved Set, which breaks "the Set is never dropped". The Speech box renders inside whatever sheet is open | patch |
| 2 | EC | Permanent errors (Session finished elsewhere, invalid) are retried and offered "Prøv igjen" | low | A finished Session sends the screen to Hjem anyway; the fix adds error classification | reject |
| 3 | EC | Back while the Sets are still loading, or with an unreadable store, shows the zero-Set dialog | low | The window is one local read; Avslutt then rejects cleanly in `finishZeroSetSession`, which writes nothing | reject |
| 4 | EC | An unreadable store makes `useLatestSet` look like "first time" (0 kg) | low | With an unreadable store nothing can be logged anyway; the fix adds an error state | reject |
| 5 | BH, EC | A hold that ends with pointerleave/cancel leaves `repeated: true`, so the next keyboard activation does not step | low | `Stepper.tsx` `release` only clears the timers; the fix is direct: reset `hold.current` on leave/cancel | patch |
| 6 | EC | A fractional reps value (7,5) steps to 8,5 and stays invalid | low | Real but rare; "Sjekk tallet" shows; the fix adds rounding per field | reject |
| 7 | EC | Huge reps (1e21) are stored and format as "1e+21" | low | Absurd input only; the fix adds a validation rule the frozen intent does not state | reject |
| 8 | BH, EC | Resume at a shared station opens the first Exercise, not the newest Set's | false | In 1.7 the tag, and so the sheet, always shows the station's first Exercise (`stationCurrentExercise`), so a second shared Exercise cannot be logged yet (1.8 adds "Bytt til") | reject |
| 9 | BH | The rest count-up has no hours ("Pause 1203:17" on a next-day resume) | low | `formatRest` is minutes:seconds only; adding h:mm:ss is direct | patch |
| 10 | BH | The docked between-stations section is named by the NESTE Exercise ("Benkpress" region) | low | `aria-labelledby={titleId}` points at the Exercise name only; label it by the "Neste" line plus the name | patch |
| 11 | BH | The empty docked `h2` when `progress.next` is undefined | false | `next` is undefined only for an empty snapshot, which a Session never has (seeded Workouts have 6 Exercises) | reject |
| 12 | BH | `use-docked.ts` hard-codes 479.98 px apart from `SHORT_VIEWPORT_MAX_HEIGHT` | low | A second copy of the room's short-viewport limit; build the query from the constant | patch |
| 13 | BH | The sprint status and the spec status disagree; the notes are empty | false | `sprint-status.yaml` is synced at the present step by design; the notes are now filled in | reject |
| 14 | BH | The Garderobe with Sets does nothing, and Back leaves without a prompt | low | The frozen intent excludes a finish with Sets (1.10); recorded in Implementation Notes | reject |
| 15 | BH, VG | The 100 ms acknowledgement is tested as < 1000 ms from the click | low | `logging.spec.ts` bound is 10× and measured from the click; a delay inserted before `onLogged` passes | patch (test) |
| 16 | BH | The Toast "≥ 5 s, replacing" has no 1.7 test | low | `Toast` is kit-tested since 1.2; replacement is the `key` remount | reject |
| 17 | BH | 200 % text is tested with CSS `zoom` | low | Pre-existing; already deferred from Story 1.5 | reject |
| 18 | BH | No unit tests for the Stepper hold or the SetForm queue | low | Covered end to end (hold-repeat, retry, double tap); RTL timing tests are not a direct fix | reject |
| 19 | BH | "Sjekk tallet" and `aria-invalid` show on every keystroke while a field is cleared to type | low | `kgInvalid`/`repsInvalid` derive from the raw input each render; users meet it whenever they type a weight | patch |
| 20 | BH | The prefill is read twice, so "Første gang!" and "fylt inn fra sist" can disagree for a tick | low | `RomScreen` and `OpenSheet` each call `useLatestSet`; pass one result down | patch |
| 21 | BH | `logSet` accepts an `exerciseId` not in the Session | low | Unreachable from the UI; the fix adds a guard | reject |
| 22 | BH | kg precision is not defined (62,5555 → 62.556) | low | Odd input only; the fix decides a rule the intent does not state | reject |
| 23 | BH | `content.test.ts` pins every `kgStep` value | low | Intended for the seed content; no harm named until a new Equipment exists | reject |
| 24 | VG | Resume never checks that the camera starts on Buddy | low | `buddySlot` is world-relative; dropping `followBuddy` from the `placed` effect passes every test | patch (test) |
| 25 | VG | Docking on a later resize (rotation) is untested | low | Every docked test loads at its final size; a no-op `subscribe` passes | patch (test) |
| 26 | VG | Arriving at the station whose sheet is already open is untested | low | Deleting the same-station branch passes every test, though it throws away typed values | patch (test) |

## Design Notes

- **Why the newest Set:** within a Session it is the last Set, and across Sessions the latest Session wins. No Session lookup is needed.
- **Chained taps:** `queue = queue.then(() => write(values))`. Each tap captures the values when it is made, and the acknowledgement runs per commit.
- **Docked detection:** `matchMedia("(min-width: 1024px), (max-height: 479.98px)")` through the `useSyncExternalStore` pattern of `use-coarse-pointer.ts`.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass
