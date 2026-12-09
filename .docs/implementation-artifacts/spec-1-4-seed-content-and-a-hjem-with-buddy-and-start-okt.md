---
title: 'Story 1.4: Seed content and a Hjem with Buddy and START ØKT'
type: 'feature'
created: '2026-12-09'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '11cef0b2d80962c6a5acff55e6cdd1bf6759f41a'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hjem is still a placeholder. There is no content (Exercises, Equipment, Split, Buddy lines) and no plan on the device, so Story 1.5 has nothing to snapshot and John has nothing to start.

**Approach:**
- Add reviewed bokmål content JSON with permanent ids.
- On first start, seed the plan "Helkropp A/B" through the repository in one transaction.
- Build the minimal Hjem:
  - the HUD (Nivå and an empty XP bar)
  - the 6× room scene with idle Buddy and the window sky by local time
  - a Speech box greeting
  - START ØKT with "Neste: <Workout>"
- Derive the next Workout from a pure, tested `rules/` function.

## Boundaries & Constraints

**Always:**
- Content ids are permanent kebab-case slugs (`exercise.bench-press-barbell`). Records store ids, never copied text. Every line that contains `{name}` has a no-name variant; until Story 2.2 the no-name variant is used.
- Seeding is one Dexie `rw` transaction:
  - `SplitChosen` event, `Split`, 2 `Workout` records and `UserSettings.activeSplitId`, each with its outbox entry
  - runs only when `activeSplitId` is unset (checked inside the transaction)
  - all or nothing
- Events are immutable and carry `id` (UUIDv7), `type`, `occurredAt`, `deviceId`, `schemaVersion` and `data`. Their outbox entry uses `occurredAt` as `updatedAt`.
- Never persist derived values: Level, the next Workout and the sky are computed in `src/rules`.
- Hjem at 375 × 812: START ØKT and its caption strip are fully visible without scrolling. No horizontal scroll at 320 px or at 200 % text. 44 px hit areas, axe clean, one `<h1>` "Hjem" (visually hidden, in `<main>`, the RouteFocus target).
- Buddy is `role="img"`, named "Buddy, glad". Idle loop: breathe in 2 frames plus a blink about every 4 s. Under `prefers-reduced-motion` Buddy stays still on the open-eyed frame.
- The sky follows local time: day 07:00–17:59, evening 18:00–20:59, night 21:00–06:59. It re-checks each minute. Only the sky colour changes.
- XP bar: `role="progressbar"`, named "XP for denne økta", empty, described by "XP får du for hvert sett. Full bar = nytt nivå."
- The offline indicator stays in the HUD on Hjem. All new strings live in `content/`.

**Never:**
- No `SessionStarted` or `SessionFinished` writes and no Gym Room (Story 1.5).
- No Mood, emote, Ukemål, streak or "Bytt ▶" (Epic 4).
- No name entry (Story 2.2).
- No canvas or game engine.
- No hard-coded user-facing text.

**Decisions (human, 2026-12-09):**
- Helkropp B is the same six Exercises in a new order, 3 Sets each: Knebøy, Nedtrekk, Benkpress, Triceps pushdown, Skulderpress, Bicepscurl.
- Until Story 1.5, tapping START ØKT shows Buddy's line "Treningsrommet bygges nå. Snart kan vi trene sammen!" in the Speech box and announces it once through the status region. Story 1.5 replaces this.
- Story 1.4 stays one story (no split), even though the spec is about 3,000 tokens.

**Decisions (agent, for the human to confirm at approval):**
- Helkropp A, 3 Sets each (gives the PRD's 320 XP bar): Benkpress, Knebøy, Skulderpress, Bicepscurl, Nedtrekk, Triceps pushdown.
- Buddy lines (`{name}` variant / no-name variant):
  - greeting-happy: "Hei, {name}! Klar for en økt sammen?" / "Hei! Klar for en økt sammen?"
  - set-logged: "Sterkt sett! Du bestemmer tempoet."
  - rest: "Pust ut litt. Klar når du er."
  - zero-set: "Helt greit, {name}. Noen dager blir det sånn – vi tar det neste gang!" / "Helt greit. Noen dager blir det sånn – vi tar det neste gang!"
- HUD: Level badge "Nivå 1", an "XP" label with "til nivå 2", and the XP bar. `aria-valuetext` is "0 XP" between Sessions.
- While the iPhone Home Screen invite is pending, it takes the place of the greeting in the one Speech box. After "Ok", the greeting shows.
- Cold load before the seed finishes: the scene, Buddy, an empty cream Speech box, START ØKT and an empty strip. No spinner.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First start | empty DB | `activeSplitId` = the new Split; 2 Workouts (A position 0, B position 1); 1 `SplitChosen`; one outbox entry per write | N/A |
| Later start | `activeSplitId` set | no writes | N/A |
| Two tabs start together | both run the seed | exactly one Split and 2 Workouts | check inside the transaction |
| Seed write fails | a put throws | nothing stored, promise rejects; Hjem shows the cold-load state; retried next start | log, no UI error |
| No finishes | rotation [A, B], history [] | next = A | N/A |
| A finished, ≥ 1 Set | `source: "rotation"` | next = B; after B as well → A | N/A |
| A finished, 0 Sets | `loggedSetCount: 0` | next = A | N/A |
| B finished via switch | `source: "switch"` | next unchanged | N/A |
| Open (unfinished) A | no finish | next = A | N/A |
| Last finished Workout not in the Split | id missing | next = first Workout | N/A |
| Sky edges | 06:59 / 07:00 / 17:59 / 18:00 / 20:59 / 21:00 | night / day / day / evening / evening / night | N/A |

</frozen-after-approval>

## Code Map

- `content/ui.nb.json` -- existing UI strings. Remove `screen.hjem.placeholder`; add the HUD, XP and START ØKT strings.
- `frontend/src/data/{db,records,outbox,user-settings}.ts` -- `writeEditable` already does record + outbox in one transaction, and nests inside an outer `db.transaction`. Extend `EditableType` and `UserSettings` (`activeSplitId?: string`).
- `frontend/src/features/app/AppStart.tsx` -- `startApp()`: add `ensureSeedPlan()` after `ensureUserSettings()`.
- `frontend/src/features/app/AppHeader.tsx` -- holds the offline indicator logic. Render the HUD in its title slot when `usePathname() === "/"`; don't fork it.
- `frontend/src/features/kit/{ButtonPrimary,SpeechBox,HeaderBar,RpgBox,TextLink}.tsx` -- reuse. ButtonPrimary already falls back below 360 px through `@max-[360px]:type-pixel-label`.
- `frontend/src/features/app/HomeScreenInvite.tsx` -- fold it into the Hjem Speech box choice.
- `frontend/src/styles/tokens.css` -- the tokens already exist: `--room-scene-sky-{day,evening,night}`, `--spacing-scene-dashboard-height` (192 px), `--spacing-buddy-dashboard-{width,height}`, the `--color-xp*` colours, `--spacing-level-badge-*` and `--spacing-xp-bar-height`.
- Art sources (DOM SVG with `shape-rendering="crispEdges"`):
  - `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/key-hjem.html`
    - symbol `scene-hjem`: 63 × 42 art px. Its sky fill `#BCD9E0` becomes `var(--room-scene-sky)`.
    - HUD and scene CSS: lines 107–131.
  - `mockups/color-themes-1.html`
    - `v0-a-front` and `v0-a-front1`: the breathe frames, 24 × 32.
    - `v0-s-blink`: the blink frame.
- `frontend/e2e/{views,shell,a11y,offline,smoke}.spec.ts` -- `shell.spec.ts` uses `PLACEHOLDERS["/"]`; replace that with Hjem assertions.

## Tasks & Acceptance

**Execution:**
- [x] `content/{exercises,equipment,splits,buddy}.nb.json` -- add the seed content:
  - 6 Exercises (id, name, equipmentId)
  - 5 Equipment types (id, name, spriteId)
  - the sprite ids plus `sprite.generic-machine` ("Apparat")
  - split template `split.full-body-ab` with `workout.full-body-a/-b` (exerciseId, plannedSets)
  - Buddy lines (id, category, text, textNoName)
- [x] `frontend/src/content/content.test.ts` (plus a typed loader `src/content/index.ts`) -- ids are unique, match `^[a-z]+(\.[a-z0-9]+(-[a-z0-9]+)*)+$` and all references resolve. Each line has at most one "!" and no emoji. `{name}` appears only together with a `textNoName` variant.
- [x] `frontend/src/data/db.ts` -- Dexie v2: add `splits: "id"`, `workouts: "id, splitId"` and `events: "id, type"`. Add `Split`, `Workout` and the `EventRecord` types, and the outbox `type` union.
- [x] `frontend/src/data/{events,plan}.ts` + tests -- `appendEvent()` (event + outbox, in the caller's transaction); `ensureSeedPlan()`; `usePlan()` (live: settings, active Split, Workouts sorted by position). Tests cover every data row of the matrix.
- [x] `frontend/src/rules/{rotation,level,sky,buddy-line,workout-name}.ts` + Vitest:
  - `nextWorkout(workouts, history)` (matrix rows)
  - `level(finishes)` = 1 + finishes with ≥ 1 Set
  - `skyAt(date)` (edges)
  - `buddyLine(lines, category, name?)`
  - `workoutName(workout, content)`
- [x] `frontend/src/features/kit/{XpBar,LevelBadge}.tsx` -- the HUD pieces, exported from the kit index.
- [x] `frontend/src/features/hjem/{art/*.tsx,Buddy,RoomScene,Hud,HjemView}.tsx`:
  - the art as committed TSX path data
  - Buddy's idle and blink CSS steps, with reduced motion
  - a full-bleed scene, the Speech box, START ØKT and the cream caption strip
- [x] `frontend/src/app/(tabs)/page.tsx`, `AppHeader.tsx`, `AppStart.tsx` -- wire Hjem, the HUD on "/" and the seed.
- [x] `frontend/e2e/hjem.spec.ts` + updates to `shell.spec.ts`:
  - at 375 × 812, START ØKT and "Neste: Helkropp A" sit in the viewport
  - Buddy is an image named "Buddy, glad"; the HUD shows "Nivå 1" and the XP progressbar
  - the IndexedDB holds the seeded plan
  - the sky attribute matches a mocked clock (`page.clock`)
  - the START ØKT label's computed font size is 20 px at 320 px and 375 px, and 30 px at 1280 px (deferred from Story 1.2)
  - axe is clean; no horizontal scroll at 320 px; reduced motion stops the animation
  - Hjem renders offline after one online visit

**Acceptance Criteria:**
- Given a fresh install, when Hjem opens at 375 × 812, then the HUD, idle Buddy, the greeting "Hei! Klar for en økt sammen?", START ØKT and "Neste: Helkropp A" all show without scrolling.
- Given the dev tools IndexedDB view after first start, then it holds the seeded Split, 2 Workouts, one `SplitChosen` event and a `user-settings` record with `activeSplitId`, each with matching outbox entries.
- Given CI, then lint, `tsc`, Vitest and Playwright (smoke, shell, a11y, offline, hjem) pass.

## Implementation Notes

- Sky split: in `scene-hjem` the colour `#BCD9E0` is also the water bottle's glass. Only the window pixels (x < 24) became `var(--room-scene-sky)`; the bottle keeps `#BCD9E0`. Otherwise the bottle would turn night-blue too.
- Wide screens: the 63-art-px scene is continued past both edges by an SVG `<pattern>` tile. The tile is sampled from the art itself: wall planks with period 8, wainscot with period 12, and plain trim and floor rows. No CSS background image is used, so the "no gradient" shell check still holds.
- The art lives as generated path data in `features/hjem/art/{scene-hjem,buddy-idle}.tsx`, extracted from the two mockups. The generator script was a one-off and is not committed.
- Buddy idle is one 4 s stepped animation over a 3-frame strip: open, breathe, open… then blink at 3.6–3.8 s. The global reduced-motion rule leaves him on frame 0, with eyes open.
- `updateUserSettings` used to rebuild the record from `timeZone` only. That would have dropped `activeSplitId` on the next time-zone change. It now keeps every field of the previous record (`recordData()` in `records.ts`), and a test covers this.
- `HomeScreenInvite.tsx` became the hook `useHomeScreenInvite()` (`home-screen-invite.ts`). Hjem picks the one Speech box text in this order: START ØKT line → invite → greeting (once the plan is loaded) → empty.
- `appendEvent()` gets the device id first (as `writeEditable` does). A caller transaction must therefore include `deviceSettings`; `ensureSeedPlan` does.
- e2e changes: `shell.spec.ts` now checks the HUD on "/" instead of "RepRoute" and START ØKT instead of the placeholder. Its bar focus-ring check moved to `/plan`, because START ØKT is now the first tab stop on Hjem. In `offline.spec.ts`, the user-settings outbox check now allows the seed entries that follow.
- "200 % text" in e2e is CSS `zoom: 2` on a 640 px viewport (320 CSS px of layout). Sideways scroll is checked through `window.scrollX`.
- Orchestrator fix after diff verification: Skulderpress was mapped as a dumbbell exercise on the Manualstativ (`exercise.shoulder-press-dumbbell`). Epic AC and the UX Exercise → sprite table say "Skulderpress stang", sharing the Knebøystativ with Knebøy (Helkropp A = 5 stations, Story 1.5). It is now `exercise.shoulder-press-barbell` on `equipment.squat-rack`, and a content test guards the shared station.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG). Before review, the orchestrator also fixed the Skulderpress mapping in diff verification (see Implementation Notes).

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | VG, BH | The invite → greeting handoff in the one Speech box is untested on iPhone | medium | The `offline.spec.ts` iPhone test asserts only that the invite is present and later absent; `hjem.spec` runs on Chromium, where the invite never shows | patch (test) |
| 2 | VG | The cold-load / failed-seed Hjem UI has no e2e | low | Data layer covered in `plan.test.ts`; the UI guard is `&& plan`; forcing an IDB failure in Playwright needs a stub | reject |
| 3 | VG, BH | "Only the sky colour changes" never checks that the bottle keeps `#BCD9E0` | low | The test only finds a night-coloured path; one assertion fixes it | patch (test) |
| 4 | VG, BH | AppStart logs a failed seed as "local data store unavailable" | low | `startApp()` now also rejects on a seed failure; a message correction | patch |
| 5 | BH | XP bar `max={100}` disagrees with the 320 bar | low | Hjem's bar is empty between Sessions with valuetext "0 XP" (human-confirmed decision); Story 1.9 sets the real max | reject |
| 6 | BH | `usePlan` swallows read errors without logging | low | Deliberate since Story 1.3 #6 (no render crash); empty state is the defined fallback | reject |
| 7 | BH, EC | A tombstoned or missing active Split (or a Split with 0 Workouts) leaves Hjem empty forever | false | No code in this diff or earlier tombstones a Split or a Workout; first reachable in Epic 3 / Epic 6 | reject |
| 8 | BH | The `SplitChosen` outbox entry precedes the Split it references | low | Seq 2 names a `splitId` first written at seq 3; reordering the writes is a direct fix | patch |
| 9 | BH | START ØKT while the invite shows hides the invite for that page view | low | Not dismissed, so it shows again next visit; the START ØKT line goes in Story 1.5 | reject |
| 10 | BH | Every START ØKT tap announces again | false | One announcement per event (per tap) is the UX status rule; a repeat tap is a new event | reject |
| 11 | BH, EC | The sky stays stale after a resume (interval only) | low | iOS PWA timers freeze in background, so reopening in the evening shows day for up to 60 s; add a `visibilitychange` re-check | patch |
| 12 | BH | The prerendered HTML always shows the day sky (night flash before hydration) | low | Fixing it needs a pre-paint inline script; brief and cosmetic | reject |
| 13 | BH | Scene and Buddy sizes are duplicated between TS constants and CSS tokens | low | Tokens come from the final DESIGN.md; drift needs a token change no story plans | reject |
| 14 | BH, EC | Buddy categories are cast unchecked; no uniqueness check; the test uses `replace` instead of `replaceAll` | low | A misspelled extra category is unselectable and silently ignored; content-test additions are direct | patch (test) |
| 15 | BH, EC | `format()` uses `key in values`, so `{constructor}` matches the prototype | low | Direct correction to `Object.hasOwn` | patch |
| 16 | BH | The 200 % text e2e uses `zoom`, not text-only resize | maybe-false | Whether the HUD row or the caption clips under text-only 200 % is unverified; settle with a root `font-size: 200%` run at 320 px | defer (medium, unverified) |
| 17 | BH | The Hjem focus-ring check moved to `/plan` | low | ButtonPrimary's ring is covered on `/komponenter`; no Hjem-specific styling | reject |
| 18 | BH, EC | The wide-screen room ends past about 2,778 px | low | Ultra-wide only; cosmetic | reject |
| 19 | BH | Tracking files disagree; "Skulderpress" lacks "stang" | false | Sprint status syncs in step 5; the UX mocks name it "Skulderpress", and the id carries the variant | reject |
| 20 | BH, EC | `readStores` in `hjem.spec` can hang on an IDB error; it opens without a version | low | Only on an already failing run, which still fails at the timeout; it runs after app start | reject |
| 21 | EC | `replaceAll` treats `$&` in a name as a pattern | low | Names arrive in Story 2.2; a function replacer is a direct fix | patch |
| 22 | EC | Rotation: `NaN` from an unparseable `finishedAt` | false | `finishedAt` comes only from our own ISO timestamps | reject |
| 23 | EC | Rotation: an equal `finishedAt` falls back to array order | low | Two finishes in the same ms are impossible with one open Session at a time | reject |
| 24 | EC | `listEvents` sorts by id, not by `occurredAt` | low | An explicit `occurredAt` breaks the documented time order; direct `sortBy("occurredAt")` | patch |
| 25 | EC | XpBar clamps the fill but not `aria-valuenow` | low | Reachable in Story 1.9 (20 Sets = 350 > 320); a direct clamp | patch |

## Design Notes

Rotation (AD-17): walk the history, keep finished `source: "rotation"` Sessions with `loggedSetCount ≥ 1`, and take the latest by `finishedAt`. The next Workout is the one after its `workoutId` in position order, wrapping around. With none, or with an id no longer in the Split, it is the first Workout. The history type is local to `rules/` (`{ workoutId, source, finishedAt, loggedSetCount }`), so Stories 1.5 and 1.10 map their events onto it. Hjem passes `[]` until then.

Example outbox entry for an event: `{ id: "0193…", type: "SplitChosen", schemaVersion: 1, updatedAt: <occurredAt>, deviceId, deletedAt: null, data: { splitId, templateId: "split.full-body-ab" } }`.

## Verification

**Commands:**
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass, including the content, data and rules tests
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: all specs pass, including `hjem.spec.ts`
