# Epic 1 Context: First workout in the Gym Room

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Deliver RepRoute's core loop end to end, fully offline and saved locally: John opens the app on his phone, taps START ØKT on Hjem, walks Buddy through a generated Gym Room for the seeded example Workout (Helkropp A), logs Sets in one tap, and finishes at the Garderobe with XP and a new Level. The epic also lays the foundation every later epic builds on: the repo scaffold, the Pikselstua design system and app shell, the installable offline PWA with its local data store, and a deployed skeleton on Railway from the first story, so each story can be tested on a real phone.

## Stories

- Story 1.1: Scaffold and deploy the RepRoute skeleton
- Story 1.2: Pikselstua design system and app shell
- Story 1.3: Installable offline app with a local data store
- Story 1.4: Seed content and a Hjem with Buddy and START ØKT
- Story 1.5: Start a Session and generate the Gym Room
- Story 1.6: Walk Buddy between stations
- Story 1.7: Log a Set in one tap
- Story 1.8: Fix a Set and use shared stations
- Story 1.9: XP bar and Mini-map
- Story 1.10: Finish at the Garderobe with one celebration
- Story 1.11: Zero-Set finishes and stale Sessions

## Requirements & Constraints

- **Offline is the default path.** Start, log, edit/delete Sets and finish with XP and Level must all work with no connection. No logged Set is ever lost. Offline shows a small indicator, never a blocking banner. Sync is out of scope (Epic 6).
- **Speed:** a tap is acted on within 100 ms, even mid-animation. Animations never block or delay logging. A prefilled Set logs in one tap with no confirmation.
- **XP and Level:** +15 XP per logged Set. Bar total = planned Sets × 15 + 50 finish bonus. Before the Garderobe the fill caps at total − 50. Session XP = logged Sets × 15 + 50 (extra Sets count). Exactly +1 Level per finished Session with ≥ 1 Set. Start at Level 1. XP and Level are never taken away. The bar is empty between Sessions.
- **Finishing:** walk into (or tap) the Garderobe. If Exercises are left, a dialog confirms, then saves, counts and gives the full celebration; unlogged Exercises are recorded as skipped, never as failures. A zero-Set finish confirms and returns to Hjem with a kind line: no XP, no Level, no celebration, and the rotation does not advance. Only one Session can be open at a time. After 4 h with no activity a Session is stale: reopening within 4 h resumes at the same station; after that, Buddy asks "continue or finish and save"; a stale zero-Set Session closes silently.
- **Movement:** any station in any order, with skip and return. Touch: Joystick or tap; desktop: click. The room must be fully operable by keyboard and screen reader.
- **Tone:** Buddy never shames or pressures. No countdowns, red failure states or "you missed" copy. Every Buddy line comes from reviewed `content/`.
- **Language:** the UI is bokmål only. All User-facing strings live in `content/`, never hard-coded. Use a decimal comma. Fonts must render æøå.
- **Accessibility (WCAG 2.2 AA):** every screen, including the Gym Room, works by keyboard and screen reader, at 320 px width and 200 % text, with hit areas ≥ 44 × 44 px. An automated axe check runs in Playwright on each screen.
- **Hjem in Epic 1 is minimal:** HUD, Buddy scene, Speech box and START ØKT with "Neste: <Workout>". At 375 × 812, START ØKT is visible without scrolling. Streak, Ukemål, Mood and "Bytt" come in Epic 4.
- **Out of scope:** Effort input, How-To and nudges (Epic 5), the full Exercise library (blocked on a content decision), onboarding (Epic 2; Epic 1 seeds a temporary plan), and the sound, vibration and animation settings (Epic 7; Epic 1 honours OS reduced motion only).

## Technical Decisions

- **Stack (pin at scaffold):** Next.js 16.5.x App Router + Turbopack, React 19.3, TypeScript at the version Next 16.5 supports, Tailwind 4.3, `@serwist/turbopack` 9.6, Dexie 4.4 + dexie-react-hooks, `uuid` 14 (v7). Backend: Python 3.14 via uv, FastAPI 0.165, SQLAlchemy 2 async + asyncpg + Alembic, Pydantic 2. Caddy 2. Postgres runs locally in Compose and on Supabase in production (session pooler, IPv4, port 5432).
- **Repo layout:** `content/`, `frontend/`, `backend/` (`app/modules/{identity,sync,ai,push}`), `proxy/Caddyfile`, `docker-compose.yml`, `.github/workflows/`.
- **Frontend layers and allowed imports:** `src/app` and `src/features/*` (screens) may use `rules`, `data` and `api`. `src/rules` is pure and imports only `content/` types: no React, no Dexie, no network. `src/data` is the only code that touches Dexie, and a lint rule or test enforces this. `src/api` is the only code that makes HTTP calls. `src/sync` uses `data` + `api`. `src/sw.ts` is the service worker.
- **One origin:** Caddy routes `/api/*` to the backend and everything else to the frontend, with no CORS. Behind Railway the proxy speaks plain HTTP.
- **Environments:** local Docker Compose runs with zero secrets, with integrations mocked. Production runs on Railway, with Alembic as pre-deploy and secrets only in Railway variables. CI runs lint, Vitest, pytest and Playwright (including an offline run), and deploy runs only from a green `main`. The backend refuses to start in production with a missing or default `JWT_SECRET`, and logs structured JSON to stdout with no passwords, tokens or training data.
- **Local-first, facts-only:** persist only events and editable records. Never persist derived values (XP, Level, Session state, next Workout) as truth; compute them in `rules/` from Dexie live queries.
- **Entity classes:**
  - Immutable events: `SessionStarted`, `SessionFinished`, `SplitChosen`, `SessionFeedback`.
  - Editable last-write-wins (LWW) records: `Set`, `Workout`, `Split`, `UserSettings` (singleton id `user-settings`, holding `activeSplitId` and the IANA time zone).
  - Device-local only: the outbox, and settings such as sound, vibration and animations.
- **Records:** UUIDv7 ids are made on the device. Editable records carry `updatedAt` (`max(now, prev + 1 ms)`, UTC) and `deviceId`. Deletes are tombstones (`deletedAt`). Every record carries `schemaVersion`.
- **Writes:** every write goes through repositories in `src/data`. Each local write and its outbox entry happen in one Dexie transaction, and a Set is acknowledged only after that commit. The app requests `navigator.storage.persist()` and invites iPhone Safari users to add the app to the Home Screen.
- **Session snapshot:** `SessionStarted` stores `source` (`"rotation"` or `"switch"`), `localStartDate` (YYYY-MM-DD), the IANA zone and an immutable copy of the Workout (Exercise ids, order, planned Set counts, Equipment types). The room, Mini-map, XP bar and history read only this snapshot.
- **One frozen finish:** `SessionFinished.id` equals the Session id, and a second one is rejected. It freezes `loggedSetCount`. Level = 1 + the number of finishes with `loggedSetCount ≥ 1`, never stored. Later Set edits never change a finish or the Level.
- **Rotation:** the next Workout is derived from finished rotation Sessions with ≥ 1 Set. `"switch"` Sessions never advance the rotation.
- **Session state (pure rule):** finished if `SessionFinished` exists; stale if unfinished with 4 h of no activity; otherwise open. Stale writes nothing. At most one Session is open (the newest unfinished one). A stale Session with ≥ 1 Set counts in its start Week.
- **Pure `rules/` functions tested with Vitest:** next Workout, station grouping, XP, Level and Session state. Test against the PRD numbers. For example, 6 Exercises × 3 Sets gives a bar of 320; 20 Sets gives 350, 5 Sets gives 125, and the pre-Garderobe cap is 270.
- **Content:** reviewed bokmål JSON in `content/`, bundled into the app. Records reference content only by permanent kebab-case ids that are never reused (e.g. `exercise.bench-press-barbell`).
- **Seed content:** the six seed Exercises, their Equipment types and sprites (Benk med stang, Knebøystativ, Manualstativ, Nedtrekksapparat, Kabelapparat, with generic "Apparat" as fallback), the Split "Helkropp A/B", and the first Buddy lines. Each line that uses the User's name also needs a variant without it.
- **Rooms are DOM, not canvas:** sprite images use `image-rendering: pixelated` at whole-number scales (room 3×, Hjem 6×). Station tags are focusable HTML, all text is live HTML, and movement uses CSS transforms. No game engine.
- **Offline shell:** the app shell is client-rendered and no screen fetches on the server. Serwist precaches the shell, `content/` JSON, sprites and fonts. The PWA is installable.
- **Conventions:**
  - English identifiers using PRD glossary names (`Session`, `Set`, `Workout`, `MachineStation`).
  - Weight in kg as decimals; XP and counts as integers.
  - Timestamps in UTC ISO 8601.
  - API errors use `{ "error": { "code", "message" } }`.

## UX & Interaction Patterns

- **Visual system (Pikselstua / Kanelhøst):**
  - Tokens from the DESIGN.md frontmatter become CSS variables or the Tailwind theme. Light mode only.
  - Notched 3 px ink outlines, bevels, a hard 3 px drop and a pressed state. No radii, blurred shadows or gradients.
  - No text directly on the wall: captions sit in cream strips. Colour never carries meaning alone; pair it with ✓, ▼ or a word.
- **Typography:**
  - Self-hosted Pixelify Sans only for letters-only labels: `pixel-hero` at 30 px and `pixel-label` at 20 px.
  - Verdana for every sentence and numeral. Inputs are 16 px.
  - Write source strings in sentence case and use CSS uppercase for caps.
- **Shared kit:** RPG box, Speech box, Choice dialog, primary and secondary buttons, Icon button, Text link, Header bar, Tab bar, Toast, Stepper, Segmented control, XP bar, Level badge, XP pop and Offline indicator.
  - **Choice dialog:** the safe option comes first and gets initial focus. It traps focus, Esc or an outside tap cancels, and a confirmation replaces the content in place (dialogs are never stacked).
  - **Button primary:** one per screen, and never disabled for missing input.
- **Navigation:** tabs are Hjem · Plan · Fremgang · Buddy.
  - The active tab has a mustard top bar and `aria-current="page"`. Below 1024 px the tabs sit in a bottom bar; from 1024 px they become a left rail.
  - The Tab bar is hidden in the Gym Room and on the Finish screen.
- **Per-view rules:** each view has one `<h1>`, its own document title ("Plan – RepRoute"), `lang="nb"` and one polite `role="status"` region that makes one announcement per event.
- **Focus on change:** dialogs → safe option; sheet → title; sheet collapse → destination station; Finish → "Økt fullført!" heading (or the Hjem `<h1>` after a zero-Set finish).
- **Gym Room:**
  - Entrance door at the start end and the Garderobe ("GARDEROBE · FERDIG", mint rug) at the far end.
  - One station per Equipment type, in the order of each type's first Exercise. Exercises on the same Equipment share a station.
  - **Zig-zag layout:** every second station stands on a front row 72 art px further down the floor; stations are 40 art px apart along the room. The door and the Garderobe stay on the back wall, and each tag sits under its own machine.
  - **Floor props** (mats, plants, kettlebells, dumbbells, medicine balls) sit at seeded-random spots that are the same for a Workout every time, never on a machine, tag, door, Garderobe or Buddy's walking lines. Decorative only.
  - Station tags are cream, ≥ 44 px, and show the station's current Exercise and its number.
  - A NESTE marker points at the next station. When the room is wider than the screen, the camera follows Buddy, with an edge fade and an Edge chip "N til ▶".
- **Walking:** any tap-to-walk takes ≤ 1.2 s along a drawn path. Tap-to-walk works on touch, and click-to-walk on desktop (no keyboard joystick).
- **Floating Joystick (touch only):** hidden until a finger holds the floor (≈ 0.2 s) or drags past a 12 px deadzone; it then appears centred under that finger (128 px, see-through: base 45 %, knob 80 % opacity) and hides on release. 8 directions; speed scales with drag distance (30–100 % of 400 px/s at 3×, slower than tap-to-walk). A quick tap stays a tap; a press on a tag, box or Edge chip is never a Joystick. Taking it cancels a tap-to-walk. Buddy may roam the whole visible floor; a release counts as arriving only near a station or the Garderobe. After a Joystick stop the camera stays on Buddy. There is no left/right Joystick side setting any more.
- **Room focus order:** Back → station tags (Workout order, each once) → Garderobe. Enter walks Buddy there.
  - The Joystick, Mini-map, Edge chip, NESTE marker and walk path are `aria-hidden` and out of the tab order.
- **Exercise boxes (phone):** on arrival, one small box per Exercise at that station appears under its tag, in Workout order ("▶ Knebøy"; done = mint + ✓), named "Logg Knebøy" ("…, ferdig") for screen readers. Focus moves to the first box; tapping one opens the Logging sheet for that Exercise. The Garderobe gets one box, "▶ Avslutt økta". Walking on removes them. The sheet never pops up on its own on a phone, so walking is never interrupted.
- **Logging sheet:**
  - Phone: opens from an Exercise box. Docked (≥ 1024 px width or below 480 px height, as a 360 px right panel): opens on arrival for the Exercise Buddy walked to. Never at the door. Collapses when Buddy walks away.
  - Prefilled from the last Set in this Session or the last Session. The first time ever, it defaults to 10 reps and 0 kg, and Buddy's "Første gang! …" hint goes in the caption strip's first line (never a Speech box inside the sheet).
  - At a shared station with another unlogged Exercise, a one-tap "Bytt til <Exercise>" switch sits under the title.
  - kg steps by 2.5 on barbell, machine and cable, and by 1 on dumbbell. Reps step by 1.
  - **Fixed height on a phone, never scrolls:** title + pips, the Bytt til row (kept even when empty), "Sett n av N", the Steppers, LOGG SETT and a two-line caption strip. The room above shrinks instead, and its vertical camera keeps the machine in use and its tag in view above the sheet.
- **Log feedback:** Buddy lifts, then cheers with a heart; then "+15 XP" pops, the XP bar steps up, a Toast shows ≥ 5 s, and the rest state appears (optional count-up, never a countdown). The status region gets exactly one message, e.g. "Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP."
- **Finish:** a ≤ 2 s animation (any tap skips). One combined Level-up card ("ØKT FULLFØRT!" / "NIVÅ n!") shows the actual Set count and XP total, with one twinkle burst. Then two skippable questions (Lett · Passe · Tung; Lav · Grei · Høy) and a kind Buddy feedback line.
- **Reduced motion:** stops loops on a readable frame, makes walks instant, cuts the camera and makes XP pops static. Blinking cues stop after 5 s, at ≤ 2 Hz.
- **Layout checks:** no horizontal page scroll at 320 px, at 200 % text or at 812 × 375.

## Cross-Story Dependencies

- **Foundations first:**
  - 1.1 (scaffold, CI, deploy) comes before everything.
  - 1.2 (design system, shell, axe check) is needed by every UI story.
  - 1.3 (Dexie repository, outbox, offline shell) is needed by every story that writes data.
- **Core loop:** 1.4 seeds content and the plan that 1.5 snapshots. 1.5 generates the room that 1.6 navigates. 1.7 builds on arrival from 1.6. 1.8 extends the sheet from 1.7. 1.9 shows the XP that 1.7's status message references. 1.10 finishes Sessions and needs 1.9's XP rules. 1.11 adds the zero-Set and stale paths and extends 1.5's Back dialog.
- **Other epics:**
  - Epic 2 replaces the temporary seed plan and adds the User's name to Buddy lines.
  - Epic 4 extends Hjem and edits Sets from history.
  - Epic 5 adds Effort, How-To and nudges to the Logging sheet.
  - Epic 6 consumes the outbox for sync.
  - Epic 7 adds the motion, sound and vibration toggles. The Joystick side setting (Styrespak) is dropped by the floating Joystick, although Story 7.4 and the architecture's device-local settings list still name it.
