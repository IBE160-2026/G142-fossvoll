---
title: 'Story 1.5: Start a Session and generate the Gym Room'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '33b8c650b1d73ce489b3fdb6c6b7795f11172272'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** START ØKT only shows a temporary Buddy line. No Session can be started, and there is no Gym Room, so Stories 1.6–1.11 have nothing to build on.

**Approach:**
- START ØKT writes a `SessionStarted` event that holds an immutable snapshot of the next Workout, or reopens the open Session if there is one.
- It then opens the full-screen route `/rom` ("Treningsrommet"). The room is generated from the snapshot:
  - a pure, tested station-grouping rule
  - a DOM room with the door, 5 station sprites with tags, Buddy at the door, NESTE, the Garderobe, and an edge fade plus Edge chip when the room is wider than the screen
- Back before logging asks "Avslutte uten å logge noe?". Avslutt writes a zero-Set `SessionFinished` and returns to Hjem.

## Boundaries & Constraints

**Always:**
- **Writing a start:** `startOrResumeSession(workout)` in `src/data` runs as one rw transaction over `events`, `outbox` and `deviceSettings`.
  - It first checks for an open Session (the newest `SessionStarted` with no `SessionFinished` of the same id). If one exists, it returns that Session's id and writes nothing.
  - Otherwise it appends `SessionStarted` (UUIDv7 id) with this data: `{ workoutId, templateId, source: "rotation", localStartDate, timeZone, exercises: [{ exerciseId, plannedSets, equipmentId }] }`.
  - The exercises are copied in Workout order, and each `equipmentId` is resolved from `content/` at start time.
- **Snapshot use:** the room reads only the snapshot, never the live Workout.
- **Writing a zero-Set finish:** `SessionFinished` has `id` equal to the Session id and data `{ loggedSetCount: 0, finishedAt }`. A second finish for the same id is rejected inside the transaction.
- **Derived state:** the open Session, the station list and "Øvelse n av N" are derived in `rules/` and never stored. Hjem's next Workout now maps the Session events onto `RotationSession`, so a zero-Set finish leaves the next Workout as Helkropp A.
- **Timing:** navigation starts within 100 ms of the tap. There is no spinner and no confirmation.
- **Station grouping:** `stations(snapshot)` makes one station per `equipmentId`, ordered by the Workout position of each Equipment type's first Exercise. Each station lists its Exercises with their 1-based Workout numbers.
- **The room is DOM, not canvas:**
  - Sprites are SVG path data with `image-rendering: pixelated`, drawn at 3×. They drop to 2× when the viewport height is below 480 px. Whole-number scales only.
  - Background: the wall and floor reuse the Hjem scene tiles (`SCENE_EDGE_TILE`).
  - Order from the start end: the door, then the stations in order, then the Garderobe (mint rug `room-rug`, sign "GARDEROBE · FERDIG").
  - Buddy is the room-scale idle Buddy (72 × 96) at the door, `role="img"`, named "Buddy, glad".
- **Station tags** are focusable `<button>`s, cream, at least 44 px.
  - They show a number badge and the station's first unlogged Exercise. In this story that is always its first Exercise.
  - A shared station gets the 6 px `shared-edge` box behind its tag.
  - Accessible name: "Benkpress, øvelse 1 av 6, neste" on the NESTE station; "Nedtrekk, øvelse 5 av 6" on the others. A shared station adds the Equipment name and its other Exercise.
- **Focus order:** Back → station tags in station order → the Garderobe button "Garderobe – avslutt økta".
- **Decorative elements:** NESTE (cream box with "NESTE ▼" over Exercise 1's station), the edge fade and the Edge chip are all `aria-hidden` and out of the tab order.
- **Camera:**
  - The room clips horizontally and the page never scrolls sideways.
  - It starts with the door at the start edge. Focusing a tag or the Garderobe pans the camera so it is in view; under reduced motion the pan is instant.
  - Edge chip: "N til ▶" or "◀ N til", where N is the number of Exercises on stations past that edge. It shows only when N > 0.
- **Header:** Back (`a11y.back`), with `<h1>` set to the Workout name and the line "Øvelse 1 av 6" under it. Document title: "Treningsrommet: Helkropp A – RepRoute". No Tab bar.
- **Opening `/rom` with no open Session:** it replaces itself with "/".
- **Back and Garderobe:** both open the ChoiceDialog "Avslutte uten å logge noe?" with [Fortsett økta] [Avslutt]. Fortsett comes first and gets focus.
  - Fortsett closes the dialog.
  - Avslutt writes the finish and navigates to "/". Focus lands on Hjem's `<h1>`.
- **Offline:** `/rom` is added to `PAGE_ROUTES`, so it is precached and works offline.
- **Accessibility and layout:** axe clean; one `<h1>`; no horizontal page scroll at 320 px, at 812 × 375 or at 200 % text.
- **Strings:** all new strings go in `content/`. The `buddy.room-coming-soon` line, its category and the Hjem code that uses it are removed.

**Never:**
- No walking, Joystick, tap-to-walk or Edge chip action (Story 1.6). Activating a tag only focuses it and pans the camera.
- No Logging sheet or Set writes (1.7), no XP bar or Mini-map (1.9), no celebration (1.10).
- No stale-Session rule, no zero-Set Buddy line on Hjem, and no end-early dialog for Sessions with Sets (1.11).
- No "Bytt" / `source: "switch"` start (Epic 4). No canvas or game engine. No hard-coded user-facing text.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First start | no events; next = A | 1 `SessionStarted` (6 exercises, A order) and 1 outbox entry; navigates to `/rom` | N/A |
| Resume | one open Session | no write; same id returned; `/rom` shows that snapshot | N/A |
| Double tap / two tabs | two starts race | exactly one `SessionStarted` | check inside the transaction |
| Start write fails | a put throws | nothing stored, no navigation; START ØKT works on the next tap | log, no UI error |
| Zero-Set Avslutt | open Session | `SessionFinished` (same id, `loggedSetCount: 0`) and outbox; Hjem; next is still A | second finish rejected |
| Grouping A | bench, squat, shoulder, curl, lat, triceps | 5 stations: bench[1], rack[2,3], db[4], lat[5], cable[6] | N/A |
| Grouping B | squat, lat, bench, triceps, shoulder, curl | rack[1,5], lat[2], bench[3], cable[4], db[6] | N/A |
| Unknown sprite | equipment has no sprite in `content/` | generic "Apparat" sprite, same tag | N/A |
| Local date | 2026-12-09T23:30Z, zone Europe/Oslo | `localStartDate` "2026-12-10" | N/A |
| `/rom` cold | no open Session | `router.replace("/")` | N/A |

**Decisions (human, 2026-12-09):**
- **Art: cut and draw.**
  - Cut the bench, squat rack, dumbbell rack, lat-pulldown, cable machine, door and Garderobe out of the approved Kanelhøst `gym-room` symbol (`key-gym-room.html`) as separate sprites.
  - Draw whatever is missing, at least the generic "Apparat", in the same palette.
  - Commit everything as TSX path data, as in Story 1.4.
  - Do not use the old-school sprites.
- **Size:** Story 1.5 stays one story (no split), even though the spec is about 3,400 tokens.

</frozen-after-approval>

## Code Map

All paths are under `frontend/` unless marked otherwise.

- `src/data/db.ts`:
  - `EventType` is only `"SplitChosen"`. Add `SessionStarted` and `SessionFinished` to it and to `EventDataMap`.
  - The `events: "id, type"` index is enough, so there is no Dexie version bump.
- `src/data/events.ts`:
  - `appendEvent()` awaits `getDeviceId()` first, so a caller's transaction must include `deviceSettings`.
  - `listEvents(type)` sorts by `occurredAt`.
- `src/data/plan.ts` -- `ensureSeedPlan` is the model for a multi-table transaction. `usePlan()` returns `{settings, split, workouts}`.
- `src/data/user-settings.ts` -- `deviceTimeZone()` and `UserSettings.timeZone` (IANA).
- `src/data/test-db.ts` -- `withEmptyDb()` and `setNow()`. Tests import `fake-indexeddb/auto`.
- Dexie stays in `src/data`, enforced by `eslint.config.mjs` and `dexie-boundary.test.ts`.
- `src/rules/rotation.ts` -- `nextWorkout(workouts, history: RotationSession[])`. Hjem passes `[]` today. Add an event → `RotationSession` mapper in `rules/session.ts`.
- `src/content/index.ts` -- `content.exercises/equipment/sprites`, `GENERIC_SPRITE_ID`, `format()` and `BUDDY_LINE_CATEGORIES`. UI strings are imported directly as `import ui from "@content/ui.nb.json"`.
- `content/buddy.nb.json` -- remove `buddy.room-coming-soon`. `content/ui.nb.json` -- `a11y.back` exists; add the room keys.
- Routing:
  - `src/app/(tabs)/layout.tsx` renders the Tab bar. `/rom` lives outside `(tabs)`, like `src/app/komponenter/page.tsx`: its own `<main>`, `metadata` through `documentTitle()`, and an `<h1 tabIndex={-1}>`.
  - The static `metadata` title cannot hold the Workout name. Set `document.title` on the client once the snapshot loads.
  - `RouteFocus` focuses `main h1`.
- `src/app/page-routes.ts` -- add `/rom`. The SW (`src/sw.ts`) matches navigations by pathname, so a static path is required.
- `src/features/hjem/HjemView.tsx` -- `start()` is a placeholder; replace it. Remove `ROOM_COMING_SOON` and the `started` Speech-box branch.
- `src/features/kit` -- reuse:
  - `HeaderBar({title, sub, onBack, titleAs:"h1"})`
  - `ChoiceDialog({open, question, options, onCancel})` (first option = safe)
  - `useStatus()`
- `src/features/hjem/art/{ArtPaths,buddy-idle,scene-hjem}.tsx` and `Buddy.tsx` -- the path-data art pattern, the Buddy frames and the wall/floor tiles. Put the new art under `src/features/rom/art/`.
- Art sources:
  - `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/key-gym-room.html`: symbol `gym-room`, 248 × 219, on L211. Tag, shared, NESTE, edge and chip CSS is on L137–151; reduced motion is on L206.
- Tokens in `src/styles/tokens.css`: `room-rug`, `room-wall-top`, `spacing-buddy-room-*`, `machine-station-tag`, `next-marker`, `edge-chip`.
- `e2e/views.ts` (`VIEWS`, `axeViolations`, `smallControls`), `e2e/hjem.spec.ts` (the room-coming-soon test is removed) and `e2e/offline.spec.ts` (the "five page routes" precache test becomes six).

## Tasks & Acceptance

**Execution:**
- [x] `content/{ui,buddy}.nb.json` -- add the room strings (title prefix, "Øvelse {n} av {total}", tag name templates, Garderobe name and sign, NESTE, edge chip, dialog). Remove room-coming-soon. Update `src/content/index.ts` and its tests.
- [x] `src/rules/{stations,session,local-date}.ts` + Vitest:
  - `stations(snapshot)` (the grouping rows)
  - `openSession(events)` and `toRotationHistory(events)`
  - `localDate(date, zone)` (the date row)
- [x] `src/data/{db,session}.ts` + tests -- the event types, `startOrResumeSession`, `finishZeroSetSession` and `useOpenSession()`. Tests cover every data row of the matrix.
- [x] `src/features/rom/{art/*.tsx,StationSprite,StationTag,RoomView,RomScreen}.tsx` and `src/app/rom/page.tsx` -- the room, the camera, NESTE, the edge chip, the header, the dialog and the redirect.
- [x] `src/features/hjem/HjemView.tsx`, `src/app/page-routes.ts` -- START ØKT → start or resume, then `router.push("/rom")`. Map the history into `nextWorkout`.
- [x] `e2e/rom.spec.ts` + updates to `views.ts`, `hjem.spec.ts` and `offline.spec.ts`:
  - start → `/rom`: the title, h1 and "Øvelse 1 av 6"; no Tab bar; 5 tags in order; the IndexedDB snapshot
  - resume: the same id, still one event
  - Back → Fortsett → Back → Avslutt → Hjem: one finish, "Neste: Helkropp A"
  - the tab order
  - at 375 px, an edge chip "N til ▶"; at 1280 px, no chip
  - axe clean; no page scroll at 320 px or 812 × 375
  - `/rom` offline after one online visit

**Acceptance Criteria:**
- Given a fresh install, when John taps START ØKT at 375 × 812, then the room appears with the Workout name, "Øvelse 1 av 6", Buddy at the door, NESTE over Benkpress, 5 tagged stations with a shared edge on the Knebøystativ, the Garderobe at the far end, and an Edge chip.
- Given CI, then lint, `tsc`, Vitest and Playwright (including `rom.spec.ts`) pass.

## Implementation Notes

- **Dexie bump (deviation from the Code Map):** `SessionFinished.id` equals the Session id, which is the `SessionStarted` event's id, so both cannot live in `events` keyed by `id`. `events` is now keyed by `[type+id]` (indexes `id`, `type`). IndexedDB cannot change a primary key in place, so v3 moves the log to `eventsMove` and v4 recreates `events` and moves it back (one version change on upgrade; a fresh install creates v4 directly). `db.test.ts` covers a v2 log surviving the move. The second finish is rejected by an explicit check inside the transaction (and by the key).
- **Edge chip arrow:** "▶"/"◀" (U+25B6/U+25C0) are emoji-capable and fail the content emoji test, so the chip string is "{n} til" and the arrow is the pixel `RightIcon`/`BackIcon`, as in the mock.
- **axe `label-content-name-mismatch`:** the tag's number badge and the Garderobe sign sit beside (over) their buttons, not inside, so each button's visible text is part of its spec'd name.
- **Layout:** 56 art-px slots (7 slots × 3 = 1176 px fit 1280 px); every second tag drops a row so neighbouring tags never overlap at 2×. The background repeats the Hjem tile's plank row above it and its 6-row floor period below it.
- `appendEvent` takes an optional `id`; `content` gains `spriteIdOf()` (generic "Apparat" fallback); `Buddy` takes a `scale`; `HeaderBar` makes an `h1` title `tabIndex={-1}` for `RouteFocus`.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG | Hjem's "Neste" never reads the Session history in any test | medium | Every e2e state gives Helkropp A; reverting to `nextWorkout(..., [])` passes all tests | patch (test) |
| 2 | VG, EC | Failed START ØKT write: the UI's "no navigation, next tap works" guard is untested | low | Only `session.test.ts` covers the data rollback; no test drives `HjemView.start` into the catch | patch (test) |
| 3 | VG | The `RomScreen` finish failure path has no test | low | Needs failure injection or two tabs; the stuck-page bug it hides is fixed directly in #4 | reject |
| 4 | VG | After a rejected finish, `/rom` sticks empty: the redirect effect is blocked by the `leaving` ref and never re-runs | low | The live query emits `null` while `leaving.current` is true; the catch resets the ref but `session`/`router` deps are unchanged | patch |
| 5 | VG | Buddy's per-scale `--buddy-frame` is unasserted | low | Inline style now drives the keyframes; dropping it freezes Buddy with no failing test | patch (test) |
| 6 | BH | `[type+id]` events plus "LWW winner per id" on the server: start and finish of one Session collide on sync | medium | Pre-existing in the planning docs: AR-14 says `SessionFinished.id` = Session id, while AD-7/AR-19 and the spine (L98, L157) merge events by id alone. The story followed AR-14 | defer |
| 7 | BH, EC | The system or browser back leaves the room without the zero-Set question | false | The epic AC expects returning to Hjem with an open Session ("Given an open Session exists, when I return to Hjem and tap START ØKT, the existing Session reopens"); nothing is lost |  reject |
| 8 | BH | Avslutt's `router.replace("/")` leaves `[/, /]` in history | low | One extra back press on Hjem; a fix must branch on how `/rom` was reached | reject |
| 9 | BH, EC | Empty `<h1>` while the Session loads or when the template is unknown | low | `name` is `""` until the live query resolves; RouteFocus focuses `main h1` on the view change | patch |
| 10 | BH | Room "200 % text" e2e uses `zoom`, not text-only resize; staggered tags may overlap | maybe-false | Same method as the Story 1.4 Hjem check; settle with a root `font-size: 200%` run at 320 px in the room | defer (medium, unverified) |
| 11 | BH | Tag badge font and edge-fade width are hard-coded px | low | Cosmetic token drift; no user-visible harm named | reject |
| 12 | BH | Garderobe: visible "GARDEROBE · FERDIG" vs name "Garderobe – avslutt økta" (WCAG 2.5.3) | low | Both strings are frozen in the spec from the UX docs; "Garderobe" starts both, so voice "Garderobe" works; the fix edits the spec | reject |
| 13 | BH | Session read errors become "no data" (`[]` / `null`) | low | Deliberate since Story 1.3 #6 and 1.4 #6: no render crash; the empty state is the defined fallback | reject |
| 14 | BH, EC | A tap on START ØKT while the events load is dropped; the 100 ms budget is unmeasured | maybe-false | The load window is a few ms of IndexedDB; whether start → navigation stays under 100 ms on a real phone is unmeasured | defer (medium, unverified) |
| 15 | BH | The snapshot stores ids, not names, so the room reads live content | false | Records store ids, never copied text (Story 1.4 rule); content ids are permanent and never reused |  reject |
| 16 | BH | Generated sprite files can't be regenerated; no test that every sprite has art | low | Matches Story 1.4's one-off generator; the missing-art test is a direct addition | patch (test) |
| 17 | BH | Spec status and sprint status disagree | false | By design: step 5 syncs sprint status | reject |
| 18 | BH, EC | `Intl.ListFormat("nb")` is hard-coded; may be missing on older WebKit | false | The UI is bokmål only (epic constraint); `Intl.ListFormat` ships in Safari 14.1+ | reject |
| 19 | BH | `appendEvent`'s `id` is a 4th positional parameter | low | API ergonomics only; no wrong caller exists | reject |
| 20 | BH | Helkropp B and an unknown sprite are never rendered in e2e | low | Both are covered by `stations.test.ts` and `spriteIdOf` unit tests | reject |
| 21 | EC | An open Session with no plan or no Workouts can't be resumed | false | No code tombstones a Split or Workout yet (as Story 1.4 #7) | reject |
| 22 | EC | A start failure is only logged, with no UI feedback | false | The spec matrix says "log, no UI error" | reject |
| 23 | EC | An invalid stored time zone makes `localDate` throw on every tap | false | `timeZone` comes only from `deviceTimeZone()` (Intl resolvedOptions), always valid | reject |
| 24 | EC | A Workout with zero Exercises opens an empty room | false | Only seeded Workouts exist, each with 6 Exercises; editing arrives in Epic 3 | reject |
| 25 | EC | Back → Avslutt while the Session is still loading leaves the dialog open | low | `finish()` returns early when `session` is undefined; a direct guard on opening the dialog | patch |
| 26 | EC | A scale change or resize while a tag has focus can leave the camera off the tag | low | Rotation with a focused tag; the fix adds an effect | reject |
| 27 | EC | An old v2 tab stays open while a new tab upgrades the DB to v4 | maybe-false | Any schema bump has this (v1→v2 in Story 1.4 too); settle with a two-tab upgrade test or a `versionchange` reload | defer (medium, unverified) |
| 28 | EC | Fortsett or Esc while a finish is in flight closes the dialog, then navigates anyway | low | The transaction takes milliseconds; a guard adds state | reject |
| 29 | EC | The CSS default for `--buddy-frame` was removed | false | Only `Buddy` renders `.buddy-idle`, and it always sets the variable | reject |
| 30 | EC | The removed START ØKT announcement leaves failures silent for screen readers | false | The matrix specifies no UI error; the announcement was the temporary 1.4 line | reject |
| 31 | EC | The edge chip arrow is not asserted | low | Cosmetic; the text "N til" is asserted | reject |

## Design Notes

Snapshot example: `{ workoutId: "0193…", templateId: "workout.full-body-a", source: "rotation", localStartDate: "2026-12-09", timeZone: "Europe/Oslo", exercises: [{ exerciseId: "exercise.bench-press-barbell", plannedSets: 3, equipmentId: "equipment.barbell-bench" }, …] }`.

Room layout is a horizontal strip, with stations at a fixed slot width. The door slot and the Garderobe slot sit at each end. Room width = slots × slot width × scale. If that exceeds the viewport, the camera clips the room. The strip is one row tall, so 812 × 375 fits at 2×. Station activation (Enter or tap) only focuses the tag in this story; Story 1.6 turns it into walking.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass, including the stations, session, local-date and data tests
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass, including `rom.spec.ts`
