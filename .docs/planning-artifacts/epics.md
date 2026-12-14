---
status: final
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - '.docs/planning-artifacts/prds/prd-Your Gym-2026-11-20/prd.md'
  - '.docs/planning-artifacts/architecture/architecture-Your Gym-2026-12-04/ARCHITECTURE-SPINE.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/EXPERIENCE.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/validation-report.md'
  - '.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/review-accessibility.md'
---

# RepRoute - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for RepRoute, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

Precedence when sources disagree: Architecture spine for how (AD-n), PRD for what (FR/NFR), UX spines for look and behavior (UX-DR). The two UX review reports were largely applied to the final spines (55 of 57 findings resolved per the UX memlog); they serve here as the accessibility verification checklist behind the UX-DRs marked *(a11y)*.

## Requirements Inventory

### Functional Requirements

FR-1: A visitor can create an account with email and password and sign in. A User can sign in on another device and see the same Buddy and history. Onboarding resumes where it stopped. The whole onboarding works offline (incl. Reality Check and Split options); details are kept on the device except the password, which is never stored; on reconnect Buddy asks for the password once more and the account is created on the server. Signing in to an existing account needs a connection. If deferred account creation fails (e.g. email taken), no local data is lost and the User is asked to fix it. Password managers and paste always work.
FR-2: A User can change Training experience, Objective, focus body parts, Weekly Goal and Equipment at any time from Plan ("Endre mål"), reusing the onboarding goal steps prefilled; history is never deleted; a new Weekly Goal applies from the current Week (past Weeks keep theirs); new Split options are offered and the current Split stays until the User picks one.
FR-3: A User can choose gender, body color, hairstyle and facial features for Buddy and tell Buddy what to call them. Body and name are the same for all; gender only changes which hair presets are offered first. The look is identical on Hjem and in the Gym Room and can be changed later.
FR-4: Buddy plays a short animation on each logged Set and a longer one at the Garderobe; animations never block the next tap. After a Session with ≥ 1 logged Set Buddy shows a temporary strength effect from the Garderobe through the finish screen; base shape never changes, and never as punishment.
FR-5: A User sets Training experience, Objective, focus body parts and Weekly Goal; all four are required before Split options are shown.
FR-6: Reality Check: Buddy asks about job, busy weekends, kids and school; if answers conflict with the Weekly Goal (rule-based), Buddy suggests a lower number, which the User can accept or decline. Works offline with fixed questions; messages come from a reviewed, non-blaming set.
FR-7: A User can optionally check off available Equipment; if set, Split options use only Exercises doable with it; if skipped, the full library is used.
FR-8: After onboarding Buddy presents 2–3 Split options built from fixed templates respecting Objective, focus, Weekly Goal and Equipment; each template sets planned Set counts; a "thinking" state precedes them; options are always produced (rules), with AI as an optional online layer. Onboarding ends with "Start a workout" or go to Hjem.
FR-9: A User can add, remove (with in-place confirmation) and reorder Exercises in any Workout of the chosen Split and change planned Set counts. Plan has no way to start a Session.
FR-10: A User can build their own Workout from the Exercise library (searchable, filterable by body part, choose machine/variation); each added Exercise defaults to 3 planned Sets; a saved Workout can be started from Hjem via "Switch".
FR-11: The app includes an Exercise library (~30–40 Exercises) larger than the How-To set; every Exercise has an Equipment type that decides its Machine Station.
FR-12: Starting a Session generates a Gym Room with one Machine Station per Equipment type the Workout uses, ordered by each type's first Exercise, between the entrance door and the Garderobe. Exercises on the same Equipment share a station; tags show the current/next Exercise; counts are per Exercise; Buddy starts at the door with a marker at Exercise 1's station; one drawing per Equipment type with a generic fallback; the room is wider than the screen and the view follows Buddy.
FR-13: A User can move Buddy to any station in any order, skip any, and return. Touch: joystick or tap a station; desktop: click. The room is fully operable by keyboard and screen reader. Skipped Exercises are recorded as skipped, not failures.
FR-14: The User finishes by walking into the Garderobe. Early stop with Exercises left asks for confirmation, saves, counts and gives the Level-up. Zero-Set finish asks for confirmation, returns to Hjem with a kind line, no XP/Level/celebration, stays in history as "no Sets", does not count or advance the rotation. Otherwise a skippable finish animation and one combined celebration (Session finished, Level-up, XP total, Set count, Weekly Goal status), then two skippable questions (feel, energy) and kind feedback. Only one Session open at a time. Stale Session: no activity for 4 h → auto-closed and saved, counts in its start Week; reopening within 4 h resumes at the same station; after 4 h Buddy asks continue or finish-and-save; stale zero-Set closes silently.
FR-15: A User can log a Set with reps, kg and optional Effort; prefilled from the last Set or last Session of that Exercise; accepting prefill is one tap; the logging sheet opens on arrival at a station; Sets can be edited or deleted during the Session and later from history.
FR-16: A User chooses the Effort scale in Settings (RPE, Light/medium/heavy, 1–10) and can switch later; existing Sets keep the scale they were logged with. The logging sheet is self-contained so a future list view can reuse it.
FR-17: A User can tap a subtle "?" while logging to open a How-To animation; never auto-shown; never blocks logging; entered values kept; Exercises without How-To show no broken/empty animation; How-To shows a form-safety disclaimer. Launch set: barbell bench press, barbell squat, barbell shoulder press, dumbbell biceps curl, lat pulldown (machine), cable triceps pushdown.
FR-18: Hjem shows Buddy with Level and XP bar, Weekly Goal status, Streak calendar (last 4 Weeks), "Start a workout" naming the next rotation Workout, a "Switch" link (another Split or own Workout for this Session only), and a link to Progress. Sessions start only from "Start a workout" (Hjem, end of onboarding, empty Progress). A Week is met when Sessions with ≥ 1 Set reach that Week's goal (extras count); a Week without such a Session is a rest Week, never a failure. Current and best Streak shown; no "streak broken" message; milestone line every 4 Weeks. At 375 × 812 "Start a workout" is visible without scrolling.
FR-19: Buddy is happy by default and a little sad (supportive message) only after a whole calendar Week without a Session with ≥ 1 logged Set; never sad before the first full Week after sign-up; happy again as soon as such a Session is saved; Mood shows only in Buddy (pose, eyes, emote), never in the room; messages never shame.
FR-20: A User can see Level, history, Sessions per Week and weight over time per Exercise; opening a past Session shows its Sets, editable/deletable without lowering the Level; every chart has a text summary and a table view; before the first Session an empty state with "Start a workout".
FR-21: A User can complete onboarding, start a Workout, log/edit/delete Sets and finish with XP and Level offline; data syncs when the connection returns. No logged Set is lost. Hjem, Mood, Streak, Plan editing, Progress, How-To, Buddy look and room colors work from local data. Sign-in to an existing account and cross-device sync need a connection. AI shows a clear "needs connection" state; Split options fall back to templates. Offline is a small indicator, never a blocking banner.
FR-22: The app shows Premium (AI-built Workouts, Avatar clothes, patterned room designs, furniture) as a non-functional mock-up; no payment.
FR-23: Progression nudge: same heaviest weight on an Exercise in two consecutive calendar Weeks → at the first Set of that Exercise in the next Session Buddy suggests a step (+2.5 kg barbell/machine/cable, +1 kg dumbbell; none without weight), prefilled, with "keep" one tap away; both give the same XP and reaction; suppressed when the last Session's heaviest Set was rated very hard (unrated Sets never suppress); at most once per Exercise per Session; reviewed messages, no medical advice.
FR-24: A User can recolor walls and floor (free, independent, applies to Hjem room and Gym Room, not UI chrome); patterned walls/floors and furniture (sofa, chair, TV) are Premium and open the mock-up; live preview with Buddy; saved on tap.
FR-25: The Gym Room shows a Mini-map with one square per Exercise marking done and next; tapping a square sends Buddy to that Exercise's station; squares ≥ 44 px target, states by icon not color alone.
FR-26: +15 XP per logged Set; the XP bar is sized per Workout (planned Sets × 15 + 50 bonus) and caps at total − bonus before the Garderobe; the Garderobe adds the bonus and fills the bar; Session XP = logged Sets × 15 + 50 (extras included); exactly one Level per finished Session with ≥ 1 Set; XP/Level never taken away; start at Level 1; bar empty between Sessions.
FR-27: A User can opt in (asked once after the first finished Session; toggle in Settings) to one positive Buddy greeting per Week, Monday 08:00 local, from a reviewed rotating set, identical whether last Week was full or empty; no other notification types.
FR-28: A User can turn sound effects, vibration and animations on/off in Settings; sound and vibration default on; animations default to the device's reduced-motion setting; sound never plays before the first tap in a visit.

### NonFunctional Requirements

NFR-1 Speed: The game never slows logging; animations are non-blocking; a tap during an animation is acted on within 100 ms.
NFR-2 Platform: Responsive web app (installable PWA), mobile-first, usable on tablet and desktop.
NFR-3 Offline: As FR-21 — every core flow works without a connection and syncs later with no data loss.
NFR-4 Content safety: Form guidance is checked once against a trusted source, never generated, and carries a disclaimer; all Buddy messages incl. nudges come from reviewed sets.
NFR-5 Privacy: Health-related data; the prototype needs a short privacy note; age limits and GDPR are decided before launch.
NFR-6 Tone: Cozy and encouraging; Buddy's text never judges.
NFR-7 Language: UI is Norwegian bokmål only; all copy written and reviewed in bokmål; fonts render æ, ø, å.
NFR-8 Accessibility: Every screen, incl. the Gym Room, works by keyboard and screen reader, at 320 px width and at 200 % text size (WCAG 2.2 AA; details in the UX spine).

### Additional Requirements

From the Architecture spine (AD-1…AD-20, conventions, stack, structural seed). No starter template is named; Epic 1 Story 1 scaffolds the repo per the structural seed.

**Scaffold and stack (Epic 1 Story 1)**
- AR-1: Scaffold at the repo root: `content/`, `frontend/` (Next.js 16.5.x App Router + Turbopack, React 19.3, TypeScript pinned to what Next 16.5 supports, Tailwind 4.3, `@serwist/turbopack` 9.6, Dexie 4.4 + dexie-react-hooks, `uuid` 14 for v7), `backend/` (Python 3.14 via uv, FastAPI 0.165, SQLAlchemy 2 async + asyncpg 0.32 + Alembic 1.20, Pydantic 2, pydantic-ai-slim[openrouter] 2.78, pywebpush 2.5), `proxy/Caddyfile`, `docker-compose.yml`, `.github/workflows/`.
- AR-2: Frontend layer folders and allowed dependency directions: `src/app` and `src/features/*` (screens) → `src/rules` (pure, imports only `content/` types), `src/data` (only code touching Dexie), `src/api` (only code making HTTP calls); `src/sync` → data + api; `src/sw.ts` service worker. Backend modules `identity`, `sync`, `ai`, `push` under `backend/app/modules/`.
- AR-3: Local environment via Docker Compose (proxy, frontend, backend, Postgres) running with zero secrets (all integrations mocked, AD-14).
- AR-4: Caddy is the single public origin: `/api/*` → backend, everything else → frontend (AD-12). No CORS between hosts.
- AR-5: CI on GitHub Actions: lint, Vitest, pytest, Playwright incl. an offline run; deploy only from a green `main`.
- AR-6: Production on Railway (proxy, frontend, backend, cron) + Supabase Postgres via session pooler (IPv4, 5432); Alembic runs as Railway pre-deploy; secrets only in Railway variables; no staging.

**Data model and local-first core**
- AR-7: Local-first, facts-only (AD-1): persist only events and editable records; never persist derived values (XP, Level, Mood, Streak, Weekly Goal status, next Workout) as truth; caches must be recomputable.
- AR-8: Entity classes (AD-15): Events (immutable) `SessionStarted`, `SessionFinished`, `GoalChange`, `SplitChosen`, `NudgeAnswer`, `SessionFeedback`; editable LWW records `Set`, `Workout`, `Split`, `BuddyLook`, `RoomColors`, `UserSettings` (Effort scale, `activeSplitId`, time zone, notification opt-in); device-local only: sound, vibration, animations, joystick side, sync cursor, outbox.
- AR-9: Ids (AD-3): UUIDv7 made on the device; singletons use fixed kind ids (`buddy-look`, `room-colors`, `user-settings`); editable records carry `updatedAt` (UTC, `max(now, prev + 1 ms)`) and `deviceId`; LWW per whole record with `deviceId` tiebreak; deletes are tombstones (`deletedAt`); every record carries `schemaVersion`.
- AR-10: Writes only through `frontend/src/data` repositories; each local write and its outbox entry in one Dexie transaction; a Set is acknowledged only after that commit (AD-19). Remote records applied only via `applyRemote()` (never writes to outbox). UI reads via Dexie live queries, then `rules/`.
- AR-11: App requests `navigator.storage.persist()`; on iPhone invites the User to add to Home Screen (AD-19).
- AR-12: Time (AD-5): UTC ISO 8601 timestamps; `SessionStarted` stores `localStartDate` (YYYY-MM-DD) and IANA zone; Week = Mon–Sun keyed by ISO week of `localStartDate`; current zone in `UserSettings`.

**Game rules (one pure module, AD-2)**
- AR-13: XP, Level, Mood, Streak, Weekly Goal status, Session state, next Workout, progression nudge, Reality Check conflict check and station grouping are pure functions in `frontend/src/rules`, unit-tested (Vitest) against PRD numbers (SM-4, SM-8). Never re-implemented in components or backend.
- AR-14: One frozen finish (AD-4): `SessionFinished.id` = Session id (first stored wins; client and server reject a second); freezes `loggedSetCount`; Level = 1 + finishes with `loggedSetCount ≥ 1`; Weekly Goal, Streak and Mood count only those (plus stale Sessions per AD-18); later Set edits never change a finish.
- AR-15: Goals as history (AD-6): each change is a `GoalChange` with `effectiveFromWeek`; per Week the latest effective one applies; onboarding writes the first.
- AR-16: Session snapshot (AD-16): `SessionStarted` stores an immutable copy of the Workout (Exercise ids, order, planned Set counts, Equipment types); room, Mini-map, XP bar and history read the snapshot.
- AR-17: Rotation (AD-17): active Split is `UserSettings.activeSplitId`; next Workout derived from finished rotation Sessions with `loggedSetCount ≥ 1`; "Switch" Sessions are `source: "switch"` and never advance the rotation.
- AR-18: Session state (AD-18): finished if `SessionFinished` exists; stale if unfinished with no activity for 4 h; else open. Stale writes nothing. `SessionFinished` written only at the Garderobe, on "finish and save", or by the silent close of a stale zero-Set Session. A stale Session with ≥ 1 Set counts in its start Week before the User answers. At most one open Session (newest unfinished; older ones treated as stale, also across devices).

**Sync and identity**
- AR-19: Sync protocol (AD-7): wire envelope `{ id, type, schemaVersion, userId, updatedAt, deviceId, deletedAt, data }` (`userId` set from JWT); server keeps one generic `records` table with LWW winner per `(type, id)` (unique on `(user_id, type, id)`; a Session's `SessionStarted` and `SessionFinished` share its id) and a server sequence number; `POST /api/sync/push` idempotent on `(type, id, updatedAt, deviceId)`; `GET /api/sync/pull?cursor=`; sync on app open, on `online` and after each save, never in the background; logging never waits for sync.
- AR-20: Identity (AD-8): offline onboarding stores the email locally, never the password; on reconnect Buddy asks for the password once more and backend creates the account (bcrypt, JWT valid 30 days). Email taken → "sign in to that account" or "use another email"; on sign-in all events merge into the account; the account's existing Split and goal history are kept; singletons resolved by LWW. App fully works without a valid token; on expiry sync pauses and Buddy asks to sign in again.
- AR-21: API conventions: JSON over same-origin `/api/*`; errors `{ "error": { "code", "message" } }`; `Authorization: Bearer <JWT>`.

**Content, AI, push, operations**
- AR-22: Content (AD-10): Buddy lines, Split templates, Exercise library, Exercise → Equipment mapping and How-To metadata live as reviewed JSON in `content/`, bundled into the frontend; the backend, which deploys without `content/`, keeps a snapshot of the ids it must accept (`backend/app/modules/ai/content_ids.json`, kept equal by a test); records store content ids only; ids are permanent kebab-case slugs (e.g. `exercise.bench-press-barbell`), never reused; UI strings bokmål only.
- AR-23: AI is a selector (AD-9): backend `ai` module (pydantic-ai → OpenRouter) returns only template ids, allowed adaptations and message-line ids, validated against `content/`; the client shows the rule-based result first; a valid AI result within the timeout replaces it before the User picks; invalid/timeout/offline/no key → rules stand; request carries only goals and Reality Check answers.
- AR-24: Rooms are DOM, not canvas (AD-11): sprite images with `image-rendering: pixelated` and whole-number scaling, focusable HTML station tags, live HTML text, movement by CSS transforms; no game engine.
- AR-25: Client-rendered app shell (AD-12): no screen fetches data on the server; Serwist precaches shell, `content/` JSON, sprites, How-To animations, sounds and fonts on install (AD-20); app version = content version; server accepts content ids from any version.
- AR-26: Weekly greeting (AD-13): backend `push` stores VAPID opt-in subscriptions; Railway cron every 15 min (UTC) sends the greeting to Users whose local Monday 08:00 passed and who have not had this Week's greeting, records the send; no other message type; iOS only for Home Screen installs.
- AR-27: Integrations mocked (AD-14): deterministic OpenRouter and Web Push mocks when keys are unset; `FEATURE_*` / `NEXT_PUBLIC_FEATURE_*` flags; production refuses to start with a missing or default `JWT_SECRET`.
- AR-28: Backend logs structured JSON to stdout; never logs passwords, tokens or training data. Secrets never in `NEXT_PUBLIC_*` or git.
- AR-29: Conventions: code, identifiers, API and content keys in English using PRD glossary names; weight in kg decimals; XP and counts integers.
- AR-30: Launch readiness (Epic 8): rate limiting of login, register, password reset, export, deletion and AI advice on the server (in-process sliding windows; `429 too_many_requests` with `Retry-After`); password reset by an emailed single-use link (Resend; a deterministic in-memory mock without `RESEND_API_KEY`, as in AR-27); account deletion (immediate, permanent) and data export through Bearer endpoints; `GET /api/health` that reports the database and the Alembic revision, checked after every deploy.

**Deferred (not built in the prototype; recorded so stories don't accidentally take them on)**: GDPR/under-18/account deletion/export, offsite backup and uptime monitoring, password reset email, admin content editing, staging, server trust in client data. Content decisions: default Effort scale = Lett/middels/tung (confirmed by user 2026-12-04, closes PRD Q13). Exercise library (PRD Q1): stories build on the six How-To Exercises plus a placeholder library; the full ~30–40 Exercise list + Equipment mapping is its own story, blocked on the user's content decision (confirmed 2026-12-04). FR-6 conflict function: 1 point per "yes" (job, busy weekends, kids, school), realistic max = 6 − points (min 2), suggest the max when the goal is above it (confirmed by user 2026-12-06). Nudge "very hard" thresholds (Q10): RPE ≥ 9.5; 9–10 on the 1–10 scale; "Tung" on Lett/middels/tung (confirmed by user 2026-12-06).

### UX Design Requirements

**Design system foundation (DESIGN.md)**
- UX-DR1: Implement the Kanelhøst token set from DESIGN.md frontmatter as CSS variables/Tailwind theme: surfaces (wall/stripe, cream card + inset + bevel, ink, ink-muted, bar/highlight/edge, primary, accent/light/dark, notice/notice-light, xp/light/dark/track, new-tag, rest/moon, disabled, control-selected, stepper-button, focus-ring/halo/on-bar), room option sets (5 walls, 5 floors), Buddy skin/hair/part ramps, sky day/evening/night. Light mode only, one theme.
- UX-DR2: Typography: self-hosted Pixelify Sans (offline, fallback Verdana) for `pixel-hero` (30 px) and `pixel-label` (20 px) letters-only ALL-CAPS labels; Verdana for every sentence and every numeral (tabular figures, decimal comma); minimum 12 px bold for small labels, 13 px captions; inputs 16 px; sentence-case source strings + `text-transform: uppercase`. Build check: æøåÆØÅ coverage and Ø/Å legibility at `pixel-label`.
- UX-DR3: Pixel shape system: 3 px UI pixel; notched 3 px ink outlines (no radii), bevels, hard 3 px drop, pressed state (down 3 px, bevel flips); spacing steps 3/6/9/12/16/24; no blurred shadows or gradients; pixel art only at whole-number scales (room 3×, Hjem 6×, falling to the largest integer that fits).
- UX-DR4: Contrast rules: no text directly on the wall (captions sit in cream caption strips); coral `notice` is graphics-only, `notice-light` + ink for any coral surface with text; mint/lavender/pastel fills never carry meaning alone (ink outline + ✓/★/moon/word).
- UX-DR5: Two-tone focus ring (halo gap + `focus-ring` + halo) on cards, wall and all room art; single `focus-ring-on-bar` inside bars; `:focus-visible` only. *(a11y: review-accessibility High #1)*
- UX-DR6: Rim rule: 1 px `buddy-rim` on Buddy and every Machine Station sprite whenever wall **or** floor is a dark option (Skogshytta, Bærkveld, Nattøkt), and always over bars and wall tops. *(a11y High #8)*
- UX-DR7: Hit areas ≥ 44 × 44 px including outlines for every interactive element, with invisible extended hit areas for How-To "?", Set pips (one 44 px row), Mini-map squares, Emote bubble (fixed offset above Buddy), station tags, Offline indicator and "Bytt ▶". *(a11y Medium)*
- UX-DR8: Reflow and zoom: all control sizes are min-heights; every screen works at 320 CSS px and 200 % text without horizontal page scroll, clipped text or lost controls (Gym Room scene excepted as a camera view); Speech box re-paginates; tab labels wrap; `pixel-hero` wraps then falls back to `pixel-label` below 360 px; orientation never locked. *(a11y High #6)*

**Core components (shared kit)**
- UX-DR9: RPG box, Speech box (one message at a time, ▼ paging, becomes a `<button>` "Neste melding" while ▼ shows, never covers Logging sheet or primary button, BUDDY tag on `notice-light`), and Choice dialog (`role="dialog"` + `aria-modal`, safe option first with ▶ and initial focus, Esc/outside = cancel, focus trap and return, confirmation replaces content in place, never stacked).
- UX-DR10: Button primary (one per screen, never disabled for missing input → focus first missing field + inline line; busy only while saving; acts within 100 ms mid-animation; caption strip below), Button secondary, Icon button (always named), Text link (standalone 44 px, trailing ▶ `aria-hidden`, never performs data actions).
- UX-DR11: Header bar (HUD variant on Hjem; room header with Workout name, "Øvelse n av N", XP bar, Mini-map row) and Tab bar (Hjem · Plan · Fremgang · Buddy; mustard top indicator bar as non-color cue + `aria-current="page"`; restores scroll; re-tap scrolls top; focus to `<h1>` on switch; left rail ≥ desktop breakpoint; hidden in Onboarding, Treningsrommet and Finish at every breakpoint).
- UX-DR12: Form controls: Chip (multi-select, `aria-pressed`, ☑), Segmented (radio group, `aria-checked`, arrow keys, ▶), Stepper (spinbutton with value+unit; steps kg 2.5 barbell/machine/cable, 1 dumbbell; reps 1; Innsats 1 or 0.5; numeric keyboard on tap; hold repeats; "ny!" suggested tag in `new-tag` included in accessible text; invalid → "Sjekk tallet" + "!" + `aria-invalid`), Text field (visible label, 16 px, validates on blur, ink error line with "!" + `aria-describedby`, `autocomplete` tokens, paste/password managers never blocked), Toggle (`role="switch"`, "På"/"Av" printed, ink-outlined knob, applies immediately).
- UX-DR13: Feedback components: XP bar (`role="progressbar"` "XP for denne økta", `aria-valuetext` "120 av 320 XP", hard steps, never drains), Level badge, Toast (visual only, ≥ 5 s, pauses on hover/focus, never blocks taps, one at a time), XP pop (8 hard steps, `aria-hidden`), Thinking indicator (≥ 1.2 s, announced once), Offline indicator (named "Frakoblet – alt lagres lokalt", tap → full explanation in Speech box).
- UX-DR14: Sheets: Picker sheet (Menu rows grouped "Fra planen" / "Dine økter", focus starts on current choice and returns to invoker, Esc = no change) and Menu row; Exercise library sheet (search-as-you-type, body-part Chips, "Legg til", in-place "Velg variant", result count as status message, no-results line).
- UX-DR15: One polite `role="status"` region per screen, one announcement per event, per the EXPERIENCE status-message table (Set logged; Finish + Level-up; zero-Set; new Buddy message with pages joined; offline/online; library count; thinking). Sync and rest count-up never announced. *(a11y Medium)*
- UX-DR16: Focus-on-change table implemented globally: dialogs → safe option, sheets → title, sheet collapse → destination station, Finish → "Økt fullført!" heading (or Hjem `<h1>` after zero-Set), Fjern → Behold, step/tab/screen change → `<h1>`, invalid primary action → first invalid field; every view has its own document title and one `<h1>`; `lang="nb"`. *(a11y Medium)*
- UX-DR17: Live text only (no SVG/bitmap text); decorative glyphs ▶ ▼ ☑ ★ ✓ · `aria-hidden`; "×" rewritten for AT ("60 kilo, 8 reps"); repeated buttons carry item names ("Fjern Benkpress", "Flytt Benkpress opp"). *(a11y Medium)*
- UX-DR18: Motion: stepped 2–6 frame loops, never blocking a tap; OS reduced motion or the Animasjoner toggle stops all loops on a readable frame, makes walks instant, camera cuts, XP pops static; blinking cues (▼, target brackets, caret, NESTE bob) stop after 5 s; all blinks ≤ 2 Hz, never > 3 flashes/s.

**Buddy**
- UX-DR19: Buddy sprite (Option A Kapsel, 24 × 32 art px; 3× room, 6× Hjem) with poses idle (1.6 s breathe), walk (0.5 s, mirrored left), lift (1.2 s), cheer (0.7 s), sip (rest), sit (sad), blink ~4 s/glance; customization slots hair (+ headband), face (eyes, cheeks, moustache, glasses), 5 skins, legs+shoes; fixed own colors; named by Mood ("Buddy, glad" / "Buddy, litt trist").
- UX-DR20: Emote bubble ("!" tip in `notice`, heart with ink outline, ":(" sad) as a button named by its message, tap opens message in Speech box; strength glow (1 px `xp` golden) from Garderobe through Finish only, never on Hjem.
- UX-DR21: Buddy message engine: categories (greeting happy/sad, Set logged, rest, nudge, Reality Check, thinking, Finish feedback per answer, zero-Set, stale Session, streak milestone every 4 Weeks, offline/needs connection), all from reviewed `content/` sets, never the same line twice in a row; voice rules (first person, "du", User's name, ≤ one "!", no emoji, decimal comma).

**Screens and flows (EXPERIENCE.md)**
- UX-DR22: Onboarding 6 steps ("Steg n av 6", step indicator, back keeps answers, focus to `<h1>` on step change, resumes where left): 1 Konto, 2 Møt Buddy, 3 Dine mål (segmented erfaring + mål, focus chips, Ukemål stepper + 7-day pip strip; missing answer → focus that group + inline line), 4 Utstyr (optional, "Hopp over"), 5 Hverdagen din, 6 Velg plan (thinking → 2–3 Split option cards → pick → add/remove Exercises → START ØKT or "Til Hjem"). Each question a `fieldset` + `legend`.
- UX-DR23: Hjem layout: HUD (Level badge, XP bar empty between Workouts, "til nivå n") → 6× scene with Buddy, window sky by local time (day 07–18, evening 18–21, night 21–07) → Speech box overlapping floor → Ukemål card (pips + 4-Week streak calendar + streak line + "Fremgang ▶") → START ØKT with caption strip "Neste: <Workout>" + standalone "Bytt ▶" → Tab bar. START ØKT fully visible at 375 × 812; tablet two-column; states happy, sad, first week, goal met (★, "4/3"), after zero-Set finish, no Workout yet (START ØKT opens Plan).
- UX-DR24: Streak calendar as a real `<table>`: day headers `<abbr>` with full names, cells named with date and state, row header "Uke 46: 4 av 3, ukemål nådd ★"; cells trained (mint + ✓), rest day, today (mustard + ▶), future (hatched), rest week (lavender + moon + "Hvile"); streak line "n uker på rad" + "Beste rekke: n uker". *(a11y Medium)*
- UX-DR25: Gym Room scene: Hjørnestua 3/4 room in DOM, entrance door at start end, Garderobe ("GARDEROBE · FERDIG" cream sign, mint rug, named "Garderobe – avslutt økta") at far end; wider than screen with camera following Buddy and keyboard focus (cut under reduced motion); edge fade + Edge chip "N til ▶" (tap walks to nearest unlogged station that way; out of tab order); Machine Station sprites (Benk med stang, Knebøystativ, Manualstativ, Nedtrekksapparat, Kabelapparat, generic "Apparat") with ≥ 44 px cream name tags, number badges, shared-edge for shared stations, states later/next/target/active/done/skipped; Next marker (NESTE ▼, `aria-hidden`).
- UX-DR26: Gym Room movement: Joystick (touch only, 8 directions, side per Innstillinger, hidden from AT and on mouse-only), tap/click-to-walk on station, tag, Mini-map square or Garderobe with drawn walk path (cream footsteps with ink outline), any walk ≤ 1.2 s; joystick cancels tap-to-walk.
- UX-DR27: Gym Room focus model: visible station tags are the focus targets; tab order Back → stations (Workout order of first Exercise, each once) → Garderobe → Emote bubble → Speech box "Neste melding" → Logging sheet; station names carry Exercise, number and state, shared stations announce other Exercises; Enter walks there; camera scrolls to focus with scroll padding so header, Joystick and sheet never cover it; Joystick, Mini-map, Edge chip, Next marker, walk path are `aria-hidden` and out of tab order. *(a11y High #2)*
- UX-DR28: Mini-map row: one square per Exercise in Workout order, done mint + ✓, next `notice-light` + ▼, later `stepper-button`, bracket for in-view span, wraps to a second row, ≥ 44 px targets; tap walks to that Exercise's station and opens its sheet. *(a11y High #5)*
- UX-DR29: Logging sheet: slides up on arrival (never at door), focus to title; title + How-To "?" + meta ("Sett 2 av 3 · fylt inn fra sist") + Set pips (done/now/to-do with glyphs; tap done → Choice dialog Avbryt · Endre sett · Slett sett with in-place delete confirm); "Bytt til <Exercise>" at a shared station; optional nudge Segmented; steppers kg, reps, Innsats (optional "Ikke valgt"; Segmented for Lett/middels/tung); sticky LOGG SETT never hidden; caption strip with rest line and optional count-up "Pause 0:45" (no countdown); internal scroll; docked 360 px right panel ≥ desktop or height < `bp-short` ("Gå til apparatet for å logge" between stations); first-time defaults reps 10, kg 0.
- UX-DR30: Logging loop feedback: LOGG SETT → Buddy lift/cheer + heart → XP pop → XP bar step → Toast "Sett 1 logget · 60 kg × 8" → next Set prefilled → rest sip; one status message "Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP."; local save failure retries silently and then Buddy asks "Prøv igjen?".
- UX-DR31: Finish screen: Garderobe finish animation ≤ 2 s (tap skips), one combined Level-up card ("ØKT FULLFØRT!" / "NIVÅ n!", one twinkle burst, summary with actual Set count incl. extras, full XP bar, XP total, Ukemål line), one jingle, Finish questions card (Lett · Passe · Tung; Lav · Grei · Høy; "Hopp over"), Buddy feedback, FERDIG → Hjem; end-early and zero-Set Choice dialogs with exact copy; skipped stations listed as skipped, never failures.
- UX-DR32: Plan screen: Split name, "Endre mål", Workouts with Exercise rows (name, machine/variation, set count, always-present ↑/↓ "Flytt opp/ned", Fjern ≥ 44 px with in-place "Fjerne X fra Y?" [Behold][Fjern], last-Exercise in-place reason + OK), "Legg til øvelse", next Workout tagged "Neste", no start action anywhere; empty state "Skal vi lage en plan?". *(a11y Medium: no drag-only reorder)*
- UX-DR33: Endre mål: onboarding steps 3–6 as "Endre mål · Steg 1 av 4…4 av 4", all prefilled; Back returns to Plan unchanged.
- UX-DR34: Fremgang: Level, weight-over-time stepped line chart per Exercise ("Bytt øvelse" Picker), Sessions-per-Week bar chart with dashed goal line and ★; focusable markers/bars with persistent tooltip (tap/hover/focus, Esc dismisses); "Vis som tabell" under each chart (Uke · Tyngste sett · Endring / Uke · Økter · Ukemål nådd); always-visible text summary ("+10 kg på 6 uker"); history rows (zero-Set shows "Ingen sett" neutrally); empty, single-point and never-logged states. *(a11y High #7)*
- UX-DR35: Økt-detalj: Set rows (≥ 44 px, "Sett 2", "60 kg · 8 reps", Innsats caption, "endret" tag), tap → Set Choice dialog; edits/deletes update charts and history; XP never taken back.
- UX-DR36: Buddy tab: Buddy at 6× above Menu rows Utseende, Rommet, Innstillinger, Premium.
- UX-DR37: Rommet: wall and floor Swatches (5 each, independent, named "Vegg: Skogshytta, valgt"), Premium patterns and furniture (Sofa, Stol, TV) with PREMIUM tag → Premium mock-up; live preview with Buddy; saved on tap; applies to both rooms, never to UI chrome; rim updates live.
- UX-DR38: Innstillinger: Innsats scale Segmented (RPE · Lett/middels/tung · 1–10, default Lett/middels/tung, one-line explanation each), Lyd, Vibrasjon (hidden if unsupported), Animasjoner (defaults to `prefers-reduced-motion`), Styrespak venstre/høyre, Varsler (sub-line when browser denied), konto (incl. sync status), personvern note.
- UX-DR39: Premium mock-up and Premium card/tag: non-functional; any action shows "Premium kommer senere. Dette er bare en smakebit."
- UX-DR40: Sound and haptics map: Set logged = short pip + light tap; XP pop = coin blip; Finish+Level-up = one jingle + double tap; nudge = soft chime; zero-Set = none; sound and vibration never the only feedback; no sound before first tap.
- UX-DR41: State patterns: cold load renders from local data instantly (no spinner; empty shell if none); offline indicator + one Toast + one status message per offline period, no blocking banner; pending account → Buddy asks for password once on reconnect; AI-needs-connection Buddy line; stale-Session Choice dialog copy; weekly-greeting opt-in "Vil du ha en hilsen fra meg hver mandag?" [Ja takk][Nei takk].
- UX-DR42: Responsive layouts: < 600 px single column + bottom Tab bar; 600–1023 px wider (Hjem scene left, Ukemål + START ØKT right; room shows more stations); ≥ 1024 px left rail on tab views, docked Logging sheet, Joystick hidden; landscape/200 % short viewports dock the sheet.

**Build checks (verification ACs to attach to the relevant stories)**
- UX-DR43: Verify at build: Pixelify Sans æøå coverage; every screen at 320 px, 200 % text and landscape phone (812 × 375) with no horizontal scroll, no clipped text, LOGG SETT visible; focus ring visible on every wall and floor option; keyboard-only and screen-reader pass through a full Session incl. a shared station visited twice; Hjem at 375 × 812 with longest streak line keeps START ØKT above the fold.

### FR Coverage Map

Legend: (local) local-first part · (rules) rule-based part · (server) backend part · (AI) optional AI layer. NFR-1…NFR-8 and the *(a11y)* UX-DRs apply as acceptance criteria in every epic.

FR-1: Epic 2 (local profile, resume, offline path) + Epic 6 (server account, sign-in, email taken, token expiry)
FR-2: Epic 3 - Endre mål with goal history
FR-3: Epic 2 (create Buddy) + Epic 7 (change the look later)
FR-4: Epic 1 - Buddy set and finish animations, strength glow
FR-5: Epic 2 - Dine mål
FR-6: Epic 2 (fixed questions + rule-based conflict check) + Epic 6 (AI wording)
FR-7: Epic 2 - Utstyr check-off
FR-8: Epic 2 (rule-based Split options) + Epic 6 (AI selector)
FR-9: Epic 3 - Edit a Split in Plan
FR-10: Epic 3 - Build own Workout
FR-11: Epic 1 (six seed Exercises) + Epic 3 (full library, blocked on Q1)
FR-12: Epic 1 - Gym Room generation
FR-13: Epic 1 - Move Buddy (joystick, tap/click, keyboard)
FR-14: Epic 1 - Finish, zero-Set, early stop, stale Session, finish questions
FR-15: Epic 1 - Log, edit, delete Sets in the Session (history edits in Epic 4)
FR-16: Epic 5 - Effort scale
FR-17: Epic 5 - How-To
FR-18: Epic 1 (minimal Hjem with START ØKT) + Epic 4 (full Hjem, streak, Bytt)
FR-19: Epic 4 - Mood
FR-20: Epic 4 - Fremgang and Økt-detalj
FR-21: Epic 1 (local-first, offline) + Epic 6 (sync)
FR-22: Epic 7 - Premium mock-up
FR-23: Epic 5 - Progression nudge
FR-24: Epic 7 - Rommet
FR-25: Epic 1 - Mini-map
FR-26: Epic 1 - XP and Level
FR-27: Epic 7 - Weekly greeting
FR-28: Epic 1 (honor OS reduced motion) + Epic 7 (Lyd, Vibrasjon, Animasjoner settings)
NFR-5: Epic 7 (short privacy note) + Epic 8 (export, deletion, age limit, full privacy note; rate limiting and operations before launch)
FR-1: also Epic 8 (password reset)

## Epic List

### Epic 1: First workout in the Gym Room
John opens RepRoute on his phone, taps START ØKT, walks Buddy through the Gym Room for the seeded example Workout (Helkropp A), logs Sets in one tap and finishes at the Garderobe with XP and a new Level, fully offline and saved locally. The skeleton is deployed to Railway from the first story so it can be tested on a phone.
**FRs covered:** FR-4, FR-11 (seed), FR-12, FR-13, FR-14, FR-15, FR-18 (minimal), FR-21 (local), FR-25, FR-26, FR-28 (OS reduced motion)

### Epic 2: Meet Buddy and get a plan
A new User goes through the 6-step onboarding: creates Buddy, sets goals, ticks Equipment, answers Hverdagen din, and picks one of 2–3 rule-based Split options, then starts the first Workout. Works offline; only the email is kept locally until Epic 6.
**FRs covered:** FR-1 (local), FR-3, FR-5, FR-6 (rules), FR-7, FR-8 (rules)

### Epic 3: Shape your own plan
In Plan the User edits the Split (add, remove, reorder, planned Sets), builds their own Workouts from the Exercise library, and changes goals via Endre mål without losing history.
**FRs covered:** FR-2, FR-9, FR-10, FR-11 (full library)

### Epic 4: Buddy at home: Hjem, Mood, streak and progress
John comes back to a full Hjem (HUD, Mood, Ukemål pips, 4-Week streak calendar with milestones, "Bytt ▶" picker) and uses Fremgang to see charts with table views and fix past Sets.
**FRs covered:** FR-18, FR-19, FR-20

### Epic 5: Coach Buddy: effort, form and progression
Logging gets smarter: the User picks an Effort scale, opens How-To for the six launch Exercises, and Buddy suggests a step up when the weight has stalled for two Weeks.
**FRs covered:** FR-16, FR-17, FR-23

### Epic 6: Online: account, sync and AI
The User gets a real account (password, sign-in on another device), data syncs between devices, and with a connection Buddy personalizes the Reality Check and Split choice.
**FRs covered:** FR-1 (server), FR-6 (AI), FR-8 (AI), FR-21 (sync)

### Epic 7: Make it yours: room, settings, greeting and Premium
The User changes Buddy's look, recolors the room, adjusts sound, vibration, animations and joystick side, opts in to the Monday greeting, and sees Premium as a mock-up.
**FRs covered:** FR-3 (edit), FR-22, FR-24, FR-27, FR-28

### Epic 8: Launch readiness: limits, reset, export, deletion and operations
Before real Users arrive: the server limits how fast anyone can try, a User who forgot the password can get back in, can download and delete their data, the age limit and the privacy note are decided, and every deploy is checked and backed up.
**FRs covered:** FR-1 (password reset), NFR-5 (export, deletion, age limit, privacy note)

## Epic 1: First workout in the Gym Room

John opens RepRoute on his phone, taps START ØKT, walks Buddy through the Gym Room for the seeded example Workout (Helkropp A), logs Sets in one tap and finishes at the Garderobe with XP and a new Level, fully offline and saved locally. The skeleton is deployed to Railway from the first story so it can be tested on a phone.

### Story 1.1: Scaffold and deploy the RepRoute skeleton

As the developer (and the examiner testing the prototype),
I want the repo scaffolded per the architecture and a skeleton deployed behind one origin,
So that every later story lands in the right place and can be tested on a real phone from day one.

**Acceptance Criteria:**

**Given** a fresh clone of the repo
**When** I inspect the root
**Then** it contains `content/`, `frontend/` (Next.js 16.5.x App Router, React 19.3, TypeScript pinned to the Next 16.5-supported version, Tailwind 4.3), `backend/` (Python 3.14 via uv, FastAPI 0.165.x), `proxy/Caddyfile`, `docker-compose.yml` and `.github/workflows/` per AR-1
**And** `frontend/src` has the layer folders `app`, `features`, `rules`, `data`, `sync`, `api` and `backend/app/modules` has `identity`, `sync`, `ai`, `push` (empty modules allowed) per AR-2

**Given** no secrets or `.env` file exist
**When** I run `docker compose up`
**Then** proxy, frontend, backend and Postgres start, `http://localhost/` serves a page with `lang="nb"` and the document title "Hjem – RepRoute", and `http://localhost/api/health` returns `{"status":"ok"}` through Caddy (AR-3, AR-4)

**Given** a push to `main`
**When** GitHub Actions runs
**Then** lint, Vitest, pytest and a Playwright smoke test (page loads, health endpoint OK) all run, and the deploy job runs only if all pass (AR-5)

**Given** the CI is green on `main`
**When** the deploy completes
**Then** Railway serves proxy, frontend and backend, the public URL loads the page on a phone over HTTPS, `/api/health` answers through the same origin, Alembic runs as pre-deploy, and secrets exist only as Railway variables (AR-6)
**And** the backend refuses to start in production with a missing or default `JWT_SECRET` (AR-27) and logs structured JSON to stdout (AR-28)
**And** a short contributing note in the repo records the conventions every later story follows: English identifiers using PRD glossary names, weight in kg decimals, XP and counts as integers, UTC ISO timestamps (AR-29)

### Story 1.2: Pikselstua design system and app shell

As John,
I want the app to look and feel like a cozy pixel game with clear navigation,
So that RepRoute feels like a little place I visit, not a spreadsheet.

**Acceptance Criteria:**

**Given** the DESIGN.md frontmatter tokens
**When** the frontend builds
**Then** the Kanelhøst colors, spacing, typography and component tokens are available as CSS variables / Tailwind theme (UX-DR1), light mode only

**Given** the app is offline
**When** any screen renders text
**Then** Pixelify Sans is served self-hosted (fallback Verdana) and used only for `pixel-hero` (30 px) and `pixel-label` (20 px) letters-only labels, every numeral and sentence uses Verdana, inputs are 16 px, and source strings are sentence case with `text-transform: uppercase` for caps (UX-DR2, UX-DR17)
**And** a build check verifies æ ø å Æ Ø Å render in Pixelify Sans (UX-DR43)

**Given** the shared component kit
**When** I view the component test page / Storybook-equivalent route
**Then** RPG box, Speech box, Choice dialog, Button primary/secondary, Icon button, Text link, Header bar, Tab bar, Toast and Focus ring exist with the notched 3 px outline, bevel, hard drop and pressed state, no radii, blurred shadows or gradients (UX-DR3, UX-DR9, UX-DR10)
**And** the Choice dialog uses `role="dialog"` + `aria-modal`, puts initial focus on the first (safe) option, traps focus, closes on Esc/outside as cancel and returns focus to the invoker
**And** Button primary is never disabled for missing input and Text links are standalone ≥ 44 px targets

**Given** the tab views Hjem, Plan, Fremgang, Buddy
**When** I switch tabs
**Then** the active tab has the mustard top indicator bar and `aria-current="page"`, focus moves to the view's single `<h1>`, the document title changes ("Plan – RepRoute"), and tabs other than Hjem show a friendly placeholder
**And** from 1024 px the Tab bar renders as a left rail (UX-DR11, UX-DR42)

**Given** keyboard use on any screen
**When** an element receives `:focus-visible`
**Then** the two-tone focus ring shows on cards and wall, the single `focus-ring-on-bar` inside bars, and nothing on touch (UX-DR5)

**Given** each screen
**Then** it has one polite `role="status"` region (UX-DR15), every interactive element has a ≥ 44 × 44 px hit area including outlines (UX-DR7), and no text sits directly on the wall (UX-DR4)
**And** at 320 CSS px width and 200 % text size there is no horizontal page scroll, clipped text or lost control; controls use min-heights and tab labels wrap (UX-DR8)
**And** when the OS requests reduced motion, every loop stops on a readable frame and blinking cues stop after 5 s, ≤ 2 Hz (UX-DR18, FR-28 default)
**And** every User-facing string comes from bokmål content, not hard-coded in components (NFR-7), and an automated axe check runs in Playwright on each screen so every later story is held to WCAG 2.2 AA by keyboard and screen reader (NFR-8)

### Story 1.3: Installable offline app with a local data store

As John,
I want RepRoute to open and work even with no signal in the gym,
So that I never depend on the network to train.

**Acceptance Criteria:**

**Given** I have opened the app once online
**When** I reopen it in airplane mode
**Then** the app shell, fonts and `content/` JSON load from the Serwist precache and Hjem renders from local data without a spinner (AR-25, UX-DR41 cold load)
**And** the app is installable as a PWA (web manifest, icons, standalone display) (NFR-2)

**Given** the Dexie database
**When** the app starts the first time
**Then** a repository in `frontend/src/data` creates only the stores needed now (`userSettings` singleton with id `user-settings`, `outbox`, device-local settings) with `schemaVersion` on every record (AR-8, AR-9)
**And** `UserSettings` stores the device's IANA time zone (AR-12)
**And** every local write sets `updatedAt = max(now, previous + 1 ms)` and `deviceId` and appends to the outbox in the same Dexie transaction (AR-10)
**And** no component outside `frontend/src/data` imports Dexie (lint rule or test enforces it)

**Given** the app starts
**Then** it calls `navigator.storage.persist()`, and on iPhone Safari (not installed) shows a one-time, dismissible invitation to add RepRoute to the Home Screen (AR-11)

**Given** the connection drops or returns
**When** the `offline`/`online` event fires
**Then** the Offline indicator (named "Frakoblet – alt lagres lokalt") appears/disappears in the header, one Toast and one status message ("Frakoblet. Alt lagres lokalt." / "Tilkoblet igjen.") are shown per change, tapping the indicator shows the full explanation in the Speech box, and no blocking banner appears (FR-21, UX-DR13, UX-DR41)

### Story 1.4: Seed content and a Hjem with Buddy and START ØKT

As John,
I want to see Buddy in his room and a big START ØKT naming my next Workout,
So that I can start training straight away.

**Acceptance Criteria:**

**Given** `content/`
**Then** it holds reviewed bokmål JSON with permanent kebab-case ids for: the six seed Exercises (Benkpress stang, Knebøy stang, Skulderpress stang, Bicepscurl manualer, Nedtrekk maskin, Triceps pushdown kabel), their Equipment types and sprite mapping (Benk med stang, Knebøystativ, Manualstativ, Nedtrekksapparat, Kabelapparat, generic Apparat), a seed Split "Helkropp A/B" with planned Set counts, and the first Buddy lines (greeting happy, Set logged, rest, zero-Set) (AR-22, FR-11)
**And** records will reference content only by id
**And** every Buddy line that uses the User's name also has a variant without it, used until the name is set in Story 2.2 (e.g. "Helt greit. Noen dager blir det sånn – vi tar det neste gang!")

**Given** a first launch with no plan
**When** the app starts
**Then** the repository writes a `SplitChosen` event, the seed `Split` and its `Workout` records, and sets `UserSettings.activeSplitId` (a temporary seed, replaced by onboarding in Epic 2)

**Given** the seeded plan
**When** Hjem renders at 375 × 812
**Then** it shows the HUD (Level badge "Nivå 1", empty XP bar), the 6× room scene with Buddy idle (breathe, blink ~4 s, default look) and the window sky by local time (day 07–18, evening 18–21, night 21–07), a Speech box with a happy greeting from `content/`, and START ØKT fully visible without scrolling with a caption strip "Neste: Helkropp A" (FR-18 minimal, UX-DR19, UX-DR23)
**And** Buddy is an image named "Buddy, glad"
**And** the next Workout comes from a pure `rules/` function (AD-17) with Vitest tests: no finishes → first Workout; after one finish with `loggedSetCount ≥ 1` → second; `source: "switch"` finishes never advance

### Story 1.5: Start a Session and generate the Gym Room

As John,
I want START ØKT to open a room with my machines in Workout order,
So that my workout becomes a short level I can walk through.

**Acceptance Criteria:**

**Given** Hjem with no open Session
**When** I tap START ØKT
**Then** within 100 ms the repository writes a `SessionStarted` event (UUIDv7 id, `localStartDate`, IANA zone, `source: "rotation"`) with an immutable snapshot of the Workout's Exercise ids, order, planned Set counts and Equipment types (AR-12, AR-16)
**And** Treningsrommet opens full-screen with no Tab bar, the document title "Treningsrommet: Helkropp A – RepRoute" and the room header showing the Workout name and "Øvelse 1 av 6"

**Given** the Helkropp A snapshot (6 Exercises, Knebøy and Skulderpress on the Knebøystativ)
**When** the room is generated
**Then** a pure `rules/` station-grouping function returns 5 stations in the Workout order of each Equipment type's first Exercise, verified by Vitest (FR-12)
**And** the DOM room (no canvas, AR-24) shows the entrance door at the start end, the 5 station sprites at 3× with ≥ 44 px cream name tags showing their current/next Exercise and number, a shared-edge on the shared station, and the Garderobe with the "GARDEROBE · FERDIG" sign at the far end (UX-DR25)
**And** Equipment without a sprite renders the generic "Apparat" sprite with the same tag

**Given** the room is generated
**Then** Buddy stands at the door, the NESTE marker (`aria-hidden`) points at the station of Exercise 1, and the room is wider than the screen when the stations don't fit, with edge fade and an Edge chip "N til ▶"

**Given** an open Session exists
**When** I return to Hjem and tap START ØKT
**Then** the existing Session reopens instead of a new one (only one open Session, AR-18)

**Given** I tap Back in the room before logging anything
**Then** a Choice dialog "Avslutte uten å logge noe?" [Fortsett økta] [Avslutt] appears with Fortsett first; Fortsett closes it, and Avslutt writes `SessionFinished` with `loggedSetCount: 0` and returns to Hjem so I am never stuck in the room (Story 1.11 adds Buddy's kind line and stale Sessions)

### Story 1.6: Walk Buddy between stations

As John,
I want to move Buddy to any machine in any order,
So that I can work around taken machines without fighting the app.

**Acceptance Criteria:**

**Given** the Gym Room on a touch device
**When** I tap a station, its tag or the Garderobe
**Then** Buddy walks there along a drawn walk path (cream footsteps, ink outline) in at most 1.2 s regardless of distance, with the stepped walk pose mirrored when walking left, and the camera follows Buddy (UX-DR26)
**And** a tap during the walk is acted on within 100 ms (NFR-1)

**Given** a touch device
**When** I press and drag the Joystick
**Then** Buddy moves in 8 directions and stops on release; touching the Joystick cancels a tap-to-walk; the Joystick is hidden on mouse-only devices and from assistive tech (FR-13)

**Given** a desktop with a mouse
**Then** click-to-walk works and no Joystick shows

**Given** keyboard only
**When** I press Tab in the room
**Then** focus moves Back → visible station tags in Workout order (each station once) → Garderobe ("Garderobe – avslutt økta"), each tag named by its Exercise, number and state ("Knebøy, øvelse 2 av 6, neste"), and a shared station also announces its other Exercises (UX-DR27)
**And** the camera scrolls to the focused element with scroll padding so the room header and Joystick never cover it
**And** Enter on a focused station walks Buddy there
**And** Edge chip, Next marker and walk path are `aria-hidden` and out of the tab order

**Given** reduced motion is on
**Then** walks are instant moves and the camera cuts instead of panning (UX-DR18)

**Given** I tap the Edge chip "3 til ▶"
**Then** Buddy walks to the nearest station with an unlogged Exercise in that direction

### Story 1.7: Log a Set in one tap

As John,
I want the logging sheet to open on arrival, prefilled, so one tap logs my Set,
So that tracking never interrupts my workout.

**Acceptance Criteria:**

**Given** Buddy arrives at a station (never at the door)
**When** he steps into it
**Then** the Logging sheet slides up for the Exercise the tag shows, focus moves to its title, and it shows the Exercise name, meta line ("Sett 1 av 3 · fylt inn fra sist"), Set pips, kg and reps steppers and a sticky LOGG SETT (FR-15, UX-DR29)

**Given** an Exercise logged before
**Then** kg and reps prefill from the last Set in this Session, else from the last Session of that Exercise; **given** the first time ever, reps 10 and kg 0 with Buddy's line "Første gang! Velg en vekt som føles grei."

**Given** the steppers
**When** I tap − / +
**Then** kg changes by 2.5 on barbell, machine and cable and by 1 on dumbbell, reps by 1; tapping the value opens the numeric keyboard; holding repeats; each stepper is a spinbutton with value and unit (UX-DR12)
**And** an invalid value (reps 0/empty, kg empty/negative/> 500) shows "Sjekk tallet" with "!" and `aria-invalid`, and LOGG SETT moves focus there and logs nothing

**Given** valid prefilled values
**When** I tap LOGG SETT once
**Then** the `Set` record and its outbox entry are committed in one Dexie transaction before any acknowledgement (AR-10, AD-19), and then: the Toast "Sett 1 logget · 60 kg × 8" shows ≥ 5 s, the next Set is prefilled and the rest state shows "Pust ut litt. Klar når du er." with an optional count-up "Pause 0:45" and no countdown (UX-DR30; Buddy's lift, cheer and sip moved to Story 7.6)
**And** exactly one status message is announced: "Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP." (the XP value is shown in Story 1.9)
**And** I can tap LOGG SETT again immediately; animations never delay it beyond 100 ms (NFR-1, SM-9)

**Given** the local write fails
**Then** it retries silently, the Set is never dropped, and if it still fails Buddy asks "Jeg fikk ikke lagret settet. Prøv igjen?"

**Given** I walk Buddy away
**Then** the sheet collapses and focus moves to the destination station

**Given** a desktop ≥ 1024 px or a viewport shorter than `bp-short`
**Then** the sheet docks as a 360 px right panel with kg and reps side by side and shows "Gå til apparatet for å logge" between stations; LOGG SETT is never hidden at 320 px, 200 % text or 812 × 375 (UX-DR42, UX-DR43)

**Given** I close the app and reopen it within 4 hours
**Then** I return to the same station with all logged Sets intact (FR-14, FR-21)

### Story 1.8: Fix a Set and use shared stations

As John,
I want to correct a mistyped Set and log the second Exercise at a shared machine,
So that my log stays right and the room stays simple.

**Acceptance Criteria:**

**Given** a done Set pip on the Logging sheet
**When** I tap it
**Then** a Choice dialog "Avbryt · Endre sett · Slett sett" opens with Avbryt first; Endre lets me change kg/reps and saves via the repository (LWW `updatedAt`); Slett replaces the dialog content in place with "Slette settet?" [Behold] [Slett] and Slett writes a tombstone (`deletedAt`) (FR-15, AR-9)
**And** each pip is named ("Sett 2, 60 kilo, 8 reps, logget" / "Sett 3, nå" / "Sett 4") and state never rides on fill alone (✓ / ▶ / empty)

**Given** Buddy at the Knebøystativ with Knebøy done and Skulderpress unlogged
**Then** the sheet offers "Bytt til Skulderpress" under the title as one tap, and after Knebøy's Sets the tag switches to "3 Skulderpress" (UX-DR29)

**Given** Sets are logged
**Then** each station tag shows its state — later, next (`notice-light` badge), active, done (mint + ✓ when all its Exercises are done) — and the NESTE marker moves to the station of the next unlogged Exercise in Workout order (possibly one already visited), and after the last Exercise it sits over the Garderobe (UX-DR25)

**Given** I logged more Sets than planned
**Then** the extra Sets are saved and shown as additional pips

### Story 1.9: XP bar and Mini-map

As John,
I want to see XP fill up with every Set and a map of what's done and next,
So that progress feels like a game and I always know where to go.

**Acceptance Criteria:**

**Given** the pure XP rules in `rules/`
**Then** Vitest tests pass for FR-26 / SM-8 with a 6 Exercises × 3 planned Sets snapshot: bar total = 18 × 15 + 50 = 320; Session XP = logged Sets × 15 + 50; 18 Sets → 320, 20 Sets → 350, 5 Sets → 125; before the Garderobe the fill caps at 270 (AR-13)

**Given** the room header
**When** a Set is logged
**Then** the XP bar steps up by 15 in a hard step (never draining), capped at total − bonus; it is a `role="progressbar"` named "XP for denne økta" with `aria-valuetext` "120 av 320 XP"; an XP pop "+15 XP" rises in 8 steps (`aria-hidden`, static under reduced motion) (UX-DR13)
**And** extra Sets still pop "+15 XP" but the bar does not overflow

**Given** the Mini-map row under the room header
**Then** it shows one square per Exercise in Workout order: done mint + ✓, next `notice-light` + ▼, later `stepper-button`, with a bracket around the Exercises in view, wrapping to a second row when needed (FR-25, UX-DR28)
**And** each square has a ≥ 44 px target; tapping it walks Buddy to that Exercise's station and opens the sheet for that Exercise
**And** the Mini-map is `aria-hidden` and out of the tab order

### Story 1.10: Finish at the Garderobe with one celebration

As John,
I want walking into the Garderobe to finish my Session with XP and a new Level,
So that every workout ends with a reward that feels good.

**Acceptance Criteria:**

**Given** ≥ 1 Set logged and all Exercises done
**When** Buddy walks into (or I tap) the Garderobe
**Then** the repository writes `SessionFinished` with id = Session id and the frozen `loggedSetCount`, and a second `SessionFinished` for the same Session is rejected (AR-14)
**And** Buddy cheers on the mint rug with the 1 px golden strength glow and walks out (≤ 2 s, any tap skips) (FR-4, UX-DR20, UX-DR31)

**Given** the Finish screen
**Then** one combined Level-up card shows "ØKT FULLFØRT!" / "NIVÅ n!", a summary with the actual logged Set count including extras ("Helkropp A · 6 øvelser · 20 sett · 47 min"), a full XP bar and the XP total ("+350 XP"), with one twinkle burst (≤ 2 Hz, then static)
**And** focus moves to the "Økt fullført!" heading and one status message is announced: "Økt fullført. Nivå n! Pluss 350 XP."
**And** Level = 1 + finishes with `loggedSetCount ≥ 1`, computed in `rules/` and never stored (AR-7, AR-14)

**Given** stations still unlogged and ≥ 1 Set logged
**When** I reach the Garderobe or tap Back
**Then** a Choice dialog "Avslutte økta nå? Det du har logget blir lagret og teller på ukemålet." [Fortsett økta] [Avslutt og lagre] appears with Fortsett first; Avslutt og lagre gives the same full celebration and +1 Level, and unlogged Exercises are recorded as skipped, never as failures (FR-14)

**Given** the Finish questions card
**Then** "Hvordan føltes økta?" (Lett · Passe · Tung) and "Hvordan var energien?" (Lav · Grei · Høy) are Segmented controls, "Hopp over" skips both, answers write a `SessionFeedback` event, and Buddy gives a kind feedback line from `content/` matching the answers

**Given** I tap FERDIG
**Then** Hjem shows the new Level ("Nivå 2"), an empty XP bar, Buddy without the glow, and START ØKT naming the next rotation Workout (Helkropp B)
**And** later Set edits or deletes never change the Level (AR-14)

### Story 1.11: Zero-Set finishes and stale Sessions

As John,
I want the app to be kind when I log nothing and to remember a Session I forgot to finish,
So that real-life interruptions never cost me progress or make me feel bad.

**Acceptance Criteria:**

**Given** an open Session with 0 logged Sets
**When** Buddy reaches the Garderobe or I tap Back
**Then** the Choice dialog "Avslutte uten å logge noe?" [Fortsett økta] [Avslutt] appears; Avslutt writes `SessionFinished` with `loggedSetCount: 0` and returns to Hjem, where Buddy's zero-Set line ("Helt greit, John. Noen dager blir det sånn – vi tar det neste gang!") appears in the Speech box as the one status message and focus moves to the Hjem `<h1>` (FR-14, UX-DR31)
**And** no XP, no Level, no Level-up card, no heart; Nivå, XP bar and the rotation are unchanged, so START ØKT offers the same Workout again

**Given** the Session state rule in `rules/`
**Then** Vitest tests cover AD-18: finished when `SessionFinished` exists; stale when unfinished with no activity for 4 h; otherwise open; at most one open Session (the newest unfinished; older ones are stale); stale writes nothing; a stale Session with ≥ 1 Set counts in its start Week (AR-18)

**Given** an unfinished Session with ≥ 1 Set and no activity for more than 4 h
**When** I next open the app
**Then** START ØKT is free again and a Choice dialog asks "Hei John! Økta di fra i går står fortsatt åpen. Fortsett eller avslutt og lagre?" [Fortsett økta] [Avslutt og lagre]; Fortsett returns to the same station; Avslutt og lagre runs the normal Finish with the combined celebration (FR-14)

**Given** a stale Session with 0 Sets
**When** I next open the app
**Then** it is closed silently as a zero-Set finish with no dialog

**Given** I reopen within 4 h
**Then** no dialog appears and I return to the same station

## Epic 2: Meet Buddy and get a plan

A new User goes through the 6-step onboarding: creates Buddy, sets goals, ticks Equipment, answers Hverdagen din, and picks one of 2–3 rule-based Split options, then starts the first Workout. Works offline; only the email is kept locally until Epic 6.

### Story 2.1: Onboarding frame and account step

As John on first launch,
I want to be led into a short step-by-step setup that remembers where I stopped,
So that I can get started even with no signal and never have to redo answers.

**Acceptance Criteria:**

**Given** a first launch with no completed onboarding
**When** the app opens
**Then** it shows onboarding full-screen (no Tab bar or rail) instead of Hjem, and the seed plan from Story 1.4 is no longer written for new installs

**Given** any onboarding step
**Then** the header shows the step indicator "Steg n av 6" (read-only) and a Back icon that returns one step keeping all answers; on each step change focus moves to the step's `<h1>` and the document title changes (UX-DR22, UX-DR16)
**And** each question is a `fieldset` with a visible `legend`

**Given** I leave onboarding midway (close the app or reload)
**When** I open the app again
**Then** I resume at the same step with my earlier answers (FR-1)

**Given** Step 1 Konto
**When** I enter my email (`autocomplete="email"`, paste and password managers allowed) and tap NESTE
**Then** the email is validated on blur (ink error line with "!", `aria-invalid`, `aria-describedby`), stored device-locally as a pending account, never synced in this epic, and no password is ever written to device storage (AR-20)
**And** Buddy says "Jeg lager kontoen din så fort vi har nett." and a caption reads "Kontoen lages når du er på nett igjen." (account creation itself arrives in Epic 6)
**And** NESTE is never disabled; with the email missing it moves focus to the field and shows the inline line

### Story 2.2: Meet Buddy and make him mine

As John,
I want to pick Buddy's look and tell him my name,
So that Buddy feels like my own companion.

**Acceptance Criteria:**

**Given** Step 2 Møt Buddy
**Then** Buddy waves at 6× and I can choose gender, body color (5 skins: Fersken, Dyp brun, Lys, Gyllen, Lavendel), hair (+ headband on/off), face (eyes, cheeks, moustache, glasses) and legs + shoes using Swatches named by option and state ("Hud: Fersken, valgt") (FR-3, UX-DR19)
**And** each tap applies and previews live

**Given** the gender choice
**Then** it only changes which hair presets are offered first; body shape and the name "Buddy" stay the same for every choice (FR-3)

**Given** "Hva skal Buddy kalle deg?"
**When** I type my name (`autocomplete="given-name"`)
**Then** it is saved in `UserSettings` and Buddy's lines use it (e.g. "Hei John!")

**Given** I finish the step
**Then** the look is saved as the `BuddyLook` singleton (id `buddy-look`, LWW) and Buddy appears identically on Hjem and in the Gym Room, replacing the default look from Epic 1 (AR-9)
**And** the art stays at whole-number scale and Buddy's own outline and accent colors never change

### Story 2.3: Set my goals

As John,
I want to say how much I've trained, what I want and how often I can go,
So that the plan Buddy suggests fits me.

**Acceptance Criteria:**

**Given** Step 3 Dine mål
**Then** it shows Erfaring (Segmented), Mål (Segmented: sterkere, gå ned i vekt, bygge muskler), Fokus (multi-select Chips with `aria-pressed`) and Økter i uka (stepper, step 1) with a 7-day pip strip preview, plus "Du kan endre alt senere." (FR-5, UX-DR12, UX-DR22)

**Given** any of the four answers is missing
**When** I tap NESTE
**Then** focus moves to the first unanswered group and an inline ink line explains what is missing (e.g. "Velg hvor mye du har trent før", "Velg minst ett fokus"); nothing is skipped

**Given** all four answers are set
**When** I tap NESTE
**Then** the repository writes a `GoalChange` event with the answers and `effectiveFromWeek` = the current ISO Week (AR-15) and onboarding moves to Step 4

### Story 2.4: Tick the equipment my gym has

As John,
I want to tick the machines my gym has, or skip it,
So that Buddy never suggests Exercises I can't do.

**Acceptance Criteria:**

**Given** Step 4 Utstyr
**Then** the Equipment types from `content/` are shown as Chips I can tick, with a "Hopp over" secondary button (FR-7)

**Given** I tick some Equipment and tap NESTE
**Then** the selection is stored with my goals (a new `GoalChange` carrying the Equipment list) and only Exercises doable with it are eligible for Split options

**Given** I tap "Hopp over"
**Then** no Equipment filter is stored and the full Exercise library is eligible

### Story 2.5: Hverdagen din (Reality Check)

As John,
I want Buddy to check my weekly goal against my real life,
So that I get a plan I can actually keep.

**Acceptance Criteria:**

**Given** Step 5 Hverdagen din
**Then** Buddy asks the fixed questions from `content/` about jobb, travle helger, barn and skole, one Speech box message at a time, with answers as Segmented controls (FR-6)

**Given** the answers
**When** I tap NESTE
**Then** a pure `rules/` conflict function decides whether they conflict with my Weekly Goal and returns a suggested lower number, covered by Vitest tests (AR-13)
**And** the rule is (confirmed by user 2026-12-06): each "yes" (full-time job, busy weekends, kids, school) counts 1 point; realistic max = 6 − points, never below 2; a conflict exists when the Weekly Goal is above the realistic max, and the suggestion is that max (tests: busy weekends + kids → max 4, goal 5 → suggest 4, goal 3 → no conflict; all four yes → max 2)

**Given** a conflict
**Then** Buddy suggests the lower number with a reviewed, non-blaming line (e.g. "Travle helger? Hva med 2 økter i uka til å begynne med?") and two choices; accepting writes a new `GoalChange` with the lower Weekly Goal; keeping mine changes nothing (FR-6, NFR-6)

**Given** no conflict
**Then** Buddy confirms warmly and onboarding moves on

**Given** I am offline
**Then** the step works fully with the fixed questions and the rule-based check

### Story 2.6: Pick a Split and start my first Workout

As John,
I want Buddy to offer a few plans that fit my goals and let me tweak the one I pick,
So that I walk into the gym knowing what to do.

**Acceptance Criteria:**

**Given** `content/` Split templates (at least: Helkropp A/B, Overkropp/Underkropp, Push/Pull/Bein), each with planned Set counts per Exercise (FR-8)
**And** a pure `rules/` selector with Vitest tests that picks 2–3 templates matching Objective, focus, Weekly Goal and Equipment, and adapts them only by swapping in eligible Exercises
**When** I reach Step 6 Velg plan
**Then** the Thinking indicator (Buddy with a 3-step thought bubble) shows for at least 1.2 s and is announced once ("Buddy tenker …"), then 2–3 Split option cards show name, Workouts per week and Workout list, each with a Velg button (UX-DR13, UX-DR22)
**And** options are always produced, offline included

**Given** I tap Velg on an option
**Then** the repository writes a `SplitChosen` event, the `Split` and its `Workout` records, and sets `UserSettings.activeSplitId` (AR-17)
**And** I can add or remove Exercises in the chosen Split's Workouts before finishing (remove asks in place; a Workout keeps ≥ 1 Exercise)

**Given** the choice is made
**Then** the step ends with START ØKT (starts the first Workout of the chosen Split, Story 1.5) or "Til Hjem"
**And** onboarding is marked complete and never shown again on this device

**Given** Exercises available in this epic
**Then** templates use the seed Exercises plus placeholder library Exercises (each with an Equipment type and permanent id); the full library arrives in Story 3.5

## Epic 3: Shape your own plan

In Plan the User edits the Split (add, remove, reorder, planned Sets), builds their own Workouts from the Exercise library, and changes goals via Endre mål without losing history.

### Story 3.1: See my plan

As John,
I want a Plan tab that shows my current Split and its Workouts,
So that I know what's coming and where to change it.

**Acceptance Criteria:**

**Given** a chosen Split
**When** I open the Plan tab
**Then** it shows the Split name, an "Endre mål" entry, each Workout with its Exercise rows (name, machine/variation, planned Set count), the next rotation Workout tagged "Neste" (from the `rules/` rotation function), and a "Dine økter" section for my own Workouts (UX-DR32)
**And** there is no START or other start action anywhere in Plan (FR-9)

**Given** no Split chosen
**Then** Buddy says "Skal vi lage en plan?" with an "Endre mål" button

**Given** Hjem with no Workout at all
**When** I tap START ØKT
**Then** Plan opens (UX-DR23 "no Workout yet")

### Story 3.2: Edit the Workouts in my Split

As John,
I want to reorder, remove and change planned Sets for Exercises,
So that the plan fits what I actually do.

**Acceptance Criteria:**

**Given** an Exercise row in Plan
**Then** it always shows ↑ / ↓ buttons named "Flytt Benkpress opp" / "Flytt Benkpress ned" (a drag handle is optional extra, never the only way) and a ≥ 44 px "Fjern Benkpress" button (UX-DR32, UX-DR17)
**And** pressing ↑ / ↓ moves the Exercise and keeps focus on the moved row's button

**Given** I tap Fjern
**Then** the row's content is replaced in place by "Fjerne Benkpress fra Helkropp A?" [Behold] [Fjern] with Behold first (▶, initial focus); Behold or Esc restores the row and returns focus to its Fjern; Fjern removes the Exercise and moves focus to the next row (or "Legg til øvelse" after the last) (FR-9)

**Given** the last remaining Exercise in a Workout
**When** I tap Fjern
**Then** the row answers in place with "En økt trenger minst én øvelse. Legg til en ny før du fjerner Benkpress." with a "!" icon and OK; focus returns to Fjern when it closes; it is never silently disabled

**Given** an Exercise row
**When** I change its planned Set count with the stepper
**Then** the `Workout` record is updated through the repository (LWW, outbox) and the XP bar size of the next Session reflects it

**Given** an open Session started before the edit
**Then** its room, Mini-map and XP bar are unchanged because they read the Session snapshot (AR-16)

### Story 3.3: Add Exercises from the library

As John,
I want to search the Exercise library and add an Exercise to a Workout,
So that I can include the moves I want.

**Acceptance Criteria:**

**Given** "Legg til øvelse" under a Workout
**When** I tap it
**Then** the full-height Exercise library sheet opens with focus on its title, a "Søk" text field, body-part Chips and a result list of Exercise rows with "Legg til" (UX-DR14)

**Given** I type in Søk or toggle body-part Chips
**Then** the list filters as I type, and after typing pauses the result count is announced once ("12 øvelser"); with no results it shows "Fant ingen øvelser. Prøv et annet ord eller fjern filteret."

**Given** an Exercise with several machines or variations
**When** I tap Legg til
**Then** the list is replaced in place by a "Velg variant" Segmented and "Legg til" (FR-10)

**Given** I add an Exercise
**Then** it is appended to the Workout with a planned Set count of 3 (changeable) and the sheet closes with focus back on "Legg til øvelse"
**And** if my goals have an Equipment list, the library still shows all Exercises but marks those outside my Equipment (not hidden)

### Story 3.4: Build my own Workout

As John,
I want to build a Workout from scratch,
So that I can train my own way without AI help.

**Acceptance Criteria:**

**Given** "Lag egen økt" in Plan → Dine økter
**When** I name the Workout and add Exercises from the library sheet (Story 3.3)
**Then** a new `Workout` record (UUIDv7, LWW) is saved under "Dine økter", each Exercise with planned Set count 3 (FR-10)
**And** a Workout cannot be saved with zero Exercises; pressing save then moves focus to "Legg til øvelse" with an inline line

**Given** my own Workout
**Then** I can edit it with the same row controls as Story 3.2 and it is never part of the Split rotation
**And** it will appear in the Hjem "Bytt ▶" picker (Story 4.2)

### Story 3.5: Full Exercise library content

As John,
I want a library of about 30–40 well-described Exercises mapped to gym machines,
So that my plans and my own Workouts have enough variety.

**Acceptance Criteria:**

**Given** the user's content decision on PRD Q1 (library size, source, Exercise → Equipment mapping) — this story is blocked until it is made
**When** the content is added
**Then** `content/` holds ~30–40 Exercises in bokmål, each with a permanent kebab-case id, body parts, Equipment type, weight type (barbell, dumbbell, machine, cable, bodyweight) and variations where relevant (FR-11, AR-22)
**And** placeholder ids from Epic 2 are kept or retired, never reused (AD-10)
**And** every Equipment type maps to a sprite or explicitly to the generic "Apparat" sprite, and any new station sprites are added at 3× in Pikselstua style (UX-DR25)
**And** a Vitest content test checks that every Exercise id is unique, every Equipment type resolves to a sprite, and every template Exercise exists

### Story 3.6: Endre mål

As John,
I want to change my goals when life changes and get new plan options,
So that the app keeps up with me without losing my history.

**Acceptance Criteria:**

**Given** "Endre mål" in Plan
**When** I open it
**Then** onboarding steps 3–6 run as "Endre mål · Steg 1 av 4" … "4 av 4" with every answer prefilled from my current goals (Ukemål, focus, Equipment, Hverdagen din); Back from step 1 returns to Plan with no changes (FR-2, UX-DR33)

**Given** I change the Weekly Goal
**Then** a new `GoalChange` with `effectiveFromWeek` = the current Week is written, and past Weeks keep the goal that applied then (AR-15; verified by a `rules/` test)

**Given** I reach the Split options
**Then** new options are offered; the current Split stays active until I pick one; logged history is never touched

**Given** I leave before picking a new Split
**Then** my goals are updated and the current Split stays active

## Epic 4: Buddy at home: Hjem, Mood, streak and progress

John comes back to a full Hjem (HUD, Mood, Ukemål pips, 4-Week streak calendar with milestones, "Bytt ▶" picker) and uses Fremgang to see charts with table views and fix past Sets.

### Story 4.1: Ukemål card with this Week's progress

As John,
I want to see how many Sessions I've done this Week against my goal,
So that I know how close I am without feeling judged.

**Acceptance Criteria:**

**Given** a pure `rules/` Weekly Goal function
**Then** Vitest tests verify: a Week is keyed by the ISO week of each Session's `localStartDate` (AR-12); only finishes with `loggedSetCount ≥ 1` count, plus stale Sessions with ≥ 1 Set in their start Week (AR-14, AR-18); the goal for a Week is the latest `GoalChange` effective on or before it (AR-15); extra Sessions count ("4/3")

**Given** Hjem
**Then** the Ukemål card shows one Weekly-goal pip per planned Session, filled (mint + ✓) for each counting Session this Week, and the line "2 av 3 økter denne uka" (FR-18, UX-DR23)
**And** when the goal is met the pips are full, the Week gets ★ and START ØKT stays available

**Given** the HUD
**Then** it shows the Level badge, the empty XP bar and "til nivå n"; the XP bar's accessible description reads "XP får du for hvert sett. Full bar = nytt nivå."

**Given** a zero-Set Session this Week
**Then** it fills no pip and changes nothing on the card

**Given** tablet width (600–1023 px)
**Then** Hjem puts the scene left and the Ukemål card + START ØKT right (UX-DR42)
**And** at 375 × 812 with the longest Speech text, START ØKT stays fully visible without scrolling (UX-DR43)

### Story 4.2: Pick another Workout with "Bytt ▶"

As John,
I want to swap today's Workout for another one from my plan or my own,
So that I can adapt to the day without messing up my rotation.

**Acceptance Criteria:**

**Given** Hjem
**Then** the caption strip under START ØKT reads "Neste: Helkropp A" with a standalone ≥ 44 px "Bytt ▶" text link inside the cream strip (UX-DR4, UX-DR23)

**Given** I tap "Bytt ▶"
**Then** the Picker sheet "Velg økt" opens with focus on the current choice, Menu rows grouped under "Fra planen" (next marked "Neste") and "Dine økter"; tapping a row picks it and closes; the close icon or Esc changes nothing; focus returns to "Bytt ▶" (FR-18, UX-DR14)

**Given** I picked another Workout
**When** I tap START ØKT
**Then** the Session starts with that Workout's snapshot and `source: "switch"`, and after finishing, the rotation's next Workout is unchanged (AR-17; rules test exists from Story 1.4)

### Story 4.3: Streak calendar and milestones

As John,
I want a calendar of my last four Weeks and my streak,
So that I can see my habit grow, with rest Weeks shown kindly.

**Acceptance Criteria:**

**Given** a pure `rules/` Streak function
**Then** Vitest tests verify current Streak (Weeks in a row with the goal met, the current Week counting once met), best Streak, rest Weeks (no counting Session, including Weeks with only zero-Set Sessions), and milestones at 4, 8, 12, 16 … (FR-18, SM-4)

**Given** the Ukemål card
**Then** the streak calendar shows the last 4 Weeks Mon–Sun as a real `<table>`: day headers `<abbr title="tirsdag">T</abbr>`, cells named with date and state ("Tirsdag 17. nov, trent" / "…, hvile" / "…, i dag" / "…, kommer"), row header "Uke 46: 4 av 3, ukemål nådd ★" (UX-DR24)
**And** cells render trained (mint + ✓), rest day, today (mustard + ▶), future (hatched) and a rest Week as a lavender row with moon and "Hvile"; goal Weeks get ★; never red or ✗

**Given** the streak line
**Then** it shows "n uker på rad", "Beste rekke: n uker" and "Fremgang ▶"; after a Streak ends it shows "Neste økt starter en ny rekke" and never a "streak broken" message

**Given** a pure `rules/` sign-up Week function
**Then** Vitest tests verify the sign-up Week is the ISO Week of the first `GoalChange` (written by onboarding Step 3) or, for a profile without one, of the first `SplitChosen`; it is derived, never stored (AR-7)

**Given** my first Week after sign-up
**Then** the calendar shows only the current Week and Buddy says "Første uke! Vi tar det i ditt tempo."

**Given** a finish that reaches a milestone
**When** I return to Hjem
**Then** Buddy cheers with hearts and a milestone line from `content/` ("Fire uker på rad, John! Nå er det en vane."); no push and no other reward (UX-DR21)

### Story 4.4: Buddy's Mood

As John,
I want Buddy to be happy when I train and to gently miss me after an empty Week,
So that I have a warm reason to come back, never a guilty one.

**Acceptance Criteria:**

**Given** a pure `rules/` Mood function
**Then** Vitest tests verify (FR-19, SM-4): happy by default; sad only when the whole previous calendar Week had no Session with `loggedSetCount ≥ 1`; never sad before the first full Week after sign-up has ended (sign-up Week from Story 4.3); happy again as soon as a counting Session is saved; a zero-Set Session never changes Mood; missing one or two planned Sessions never makes Buddy sad

**Given** Mood happy
**Then** on Hjem Buddy waves, the heart Emote bubble shows, and the Speech box has an encouraging greeting from `content/` (e.g. "Hei John! Én økt til, så er ukemålet i boks.")

**Given** Mood sad
**Then** Buddy sits with half-closed eyes and the ":(" Emote bubble; the greeting is a warm welcome back ("Hei John, savnet deg! Klar for en rolig økt?"); the room, lamp and window never change; Buddy's body size never changes (UX-DR20)
**And** Buddy is named "Buddy, litt trist"

**Given** the Emote bubble
**Then** it is a button named by its message ("Buddy har savnet deg" / for the heart the greeting), with a 44 × 44 hit area at a fixed offset above Buddy; tapping it opens the message in the Speech box
**And** Buddy's lines never repeat the same line twice in a row (UX-DR21)

**Given** the Speech box has more pages
**Then** it is a `<button>` "Neste melding" while ▼ shows; Enter/Space/tap advance; the whole message is announced once with all pages joined (UX-DR9, UX-DR15)

### Story 4.5: Fremgang overview and history

As John,
I want a Progress view with my Level and a list of past Sessions,
So that I can see how far I've come.

**Acceptance Criteria:**

**Given** the Fremgang tab (or "Fremgang ▶" on Hjem)
**Then** it shows the Level badge with "n økter fullført" and a history list of Sessions, newest first, each a ≥ 44 px row with Workout name, "Ons 25. nov · 52 min · 6 øvelser" and "+320 XP" (FR-20, UX-DR34)
**And** a zero-Set Session shows "Ingen sett" instead of the count, in neutral ink, with no warning color or icon

**Given** no Sessions yet
**Then** Fremgang shows empty chart frames, Buddy's line "Etter første økt tegner jeg den første streken." and START ØKT, which starts the next Workout (FR-18, FR-20)

### Story 4.6: Progress charts with table views

As John,
I want to see my weight per Exercise and my Sessions per Week over time,
So that I can see myself getting stronger.

**Acceptance Criteria:**

**Given** Fremgang with history
**Then** a weight chart shows a stepped line (one step per Week, heaviest Set of the Week) for one Exercise with square markers, first and last values labeled in ink, and an always-visible text summary ("+10 kg på 6 uker"); "Bytt øvelse" opens a Picker sheet to choose the Exercise (UX-DR34)
**And** a Sessions chart shows outlined bars per Week with a dashed goal line, ★ on goal Weeks, the current Week hatched, and a text summary ("16 økter på 6 uker. Ukemålet nådd tre uker på rad.")

**Given** keyboard, touch or mouse
**Then** markers and bars are focusable; the value tooltip opens on focus, tap or hover, stays until dismissed (Esc or tap elsewhere) and never hides on its own

**Given** "Vis som tabell" under each chart
**When** I activate it
**Then** the chart is replaced by a table: Uke · Tyngste sett · Endring (weight) or Uke · Økter · Ukemål nådd (sessions, ★ + "ja") (FR-20)

**Given** one data point
**Then** a single square marker with no line shows; **given** an Exercise never logged, an empty frame with "Ingen sett for Benkpress ennå. Etter første sett tegner jeg streken."

**Given** 320 px width or 200 % text
**Then** charts and tables fit without horizontal page scroll (UX-DR8)

### Story 4.7: Fix a past Session in Økt-detalj

As John,
I want to open a past Session and correct or delete a mistyped Set,
So that my history and charts stay right.

**Acceptance Criteria:**

**Given** a history row
**When** I tap it
**Then** Økt-detalj opens with its `<h1>` focused and lists one Set row per logged Set (≥ 44 px, "Sett 2", "60 kg · 8 reps", Innsats as caption when logged, trailing ▶); a zero-Set Session lists no Set rows (UX-DR35)

**Given** a Set row
**When** I tap it
**Then** the Set Choice dialog "Avbryt · Endre sett · Slett sett" opens; Endre saves via the repository (LWW) and the row then shows "endret"; Slett asks in place "Slette settet?" [Behold] [Slett] and writes a tombstone (FR-15, FR-20)

**Given** an edit or delete
**Then** the history and charts update, and Level, Weekly Goal status, Streak and Mood do not change because they count the frozen `SessionFinished.loggedSetCount` (AR-14; rules test)
**And** XP is never taken back

## Epic 5: Coach Buddy: effort, form and progression

Logging gets smarter: the User picks an Effort scale, opens How-To for the six launch Exercises, and Buddy suggests a step up when the weight has stalled for two Weeks.

### Story 5.1: Choose my Effort scale

As John,
I want to pick how I rate effort, with a plain explanation of each option,
So that rating a Set makes sense to me.

**Acceptance Criteria:**

**Given** the Buddy tab
**Then** it has a Menu row "Innstillinger" that opens the Innstillinger screen with its own `<h1>` and document title (the rest of the Buddy tab arrives in Epic 7)

**Given** Innstillinger
**Then** "Innsats-skala" is a Segmented control RPE · Lett/middels/tung · 1–10 with Lett/middels/tung selected by default, and each option has a one-line bokmål explanation (e.g. "RPE: hvor mange reps du hadde igjen") (FR-16, UX-DR38)

**Given** I change the scale
**Then** `UserSettings` is updated through the repository (LWW, outbox) and the change applies to new Sets only

### Story 5.2: Rate effort when I log a Set

As John,
I want to optionally say how hard a Set felt,
So that Buddy can coach me better without slowing me down.

**Acceptance Criteria:**

**Given** the Logging sheet
**Then** an Innsats control follows the kg and reps steppers: a Stepper (step 1 on 1–10, 0.5 on RPE) or, for Lett/middels/tung, a Segmented Lett · Middels · Tung; it starts at "Ikke valgt" for every Set (FR-15, FR-16, UX-DR29)

**Given** Innsats is "Ikke valgt"
**When** I tap LOGG SETT
**Then** the Set is logged in one tap without an Effort rating

**Given** I rate a Set
**Then** the `Set` stores the value together with the scale it was logged with; after a later scale switch, earlier Sets keep and display their own scale (FR-16)
**And** Økt-detalj Set rows show the rating as a caption

**Given** the docked 360 px sheet or a 320 px screen
**Then** LOGG SETT stays visible and the sheet scrolls internally (UX-DR43)

### Story 5.3: How-To button and view

As John,
I want a small "?" that shows how to do an Exercise without leaving my Set,
So that I can check my form whenever I'm unsure.

**Acceptance Criteria:**

**Given** an Exercise with How-To metadata in `content/`
**Then** the Logging sheet shows a subtle lavender "?" next to the Exercise name, named "Slik gjør du det: Knebøy", with a 44 × 44 hit area; it never opens on its own (FR-17, UX-DR13)

**Given** an Exercise without How-To
**Then** no "?" is shown and nothing broken or empty appears

**Given** I tap "?"
**Then** the How-To view opens as a dialog over the room (same focus rules as the Choice dialog: focus on "Lukk", trap, Esc closes, focus returns to "?") with the Exercise name, the animation area and a form-safety disclaimer in caption
**And** "Lukk" returns to the sheet with the entered kg, reps and Innsats intact

**Given** reduced motion
**Then** the animation stops on a readable frame

### Story 5.4: How-To animations for the six launch Exercises

As John,
I want to see Buddy perform correct form for the Exercises in the example Workout,
So that I learn safe technique from a trusted source.

**Acceptance Criteria:**

**Given** the six launch Exercises (Benkpress stang, Knebøy stang, Skulderpress stang, Bicepscurl manualer, Nedtrekk maskin, Triceps pushdown kabel)
**Then** each has a Buddy How-To animation at 6× in Pikselstua style (stepped frames, looping) and How-To metadata in `content/` (FR-17)
**And** each animation's form is checked once against a named trusted source recorded in the content metadata, and none is generated at runtime (NFR-4)
**And** this story is blocked until the source for correct technique is chosen (open item in `.logs/…/issues.md`)

**Given** the app was installed online
**When** I open a How-To offline
**Then** the animation plays from the precache (AR-25)

### Story 5.5: Progression nudge

As John,
I want Buddy to suggest a small step up when I've lifted the same weight two Weeks in a row,
So that I keep getting stronger without guessing.

**Acceptance Criteria:**

**Given** a pure `rules/` nudge function
**Then** Vitest tests verify (FR-23): the heaviest Set of an Exercise per calendar Week decides; the same heaviest weight in two consecutive Weeks triggers; the step is +2.5 kg for barbell, machine and cable and +1 kg for dumbbell; bodyweight / no-weight Exercises never trigger; it is suppressed when the heaviest Set of the last Session was rated very hard (RPE ≥ 9.5; 9–10 on 1–10; "Tung"), and unrated Sets never suppress it; at most once per Exercise per Session
**And** "two consecutive Weeks" is read as the two calendar Weeks of the User's most recent earlier Sets for that Exercise: the Week of the newest earlier Set and the Week right before it, not the current Week and the one before. A User who held the same heaviest weight in those two Weeks and then took a break is still nudged on return; only Sets of earlier Sessions count, and a Set that is deleted never counts (as built in `frontend/src/rules/nudge.ts`, Story 5.5; recorded in the Epic 5 retrospective, A-5)

**Given** the nudge triggers for Knebøy
**When** Buddy arrives at the station for Set 1 of that Exercise
**Then** a "!" Emote bubble ("Buddy har et tips") pops, the Speech box says "Du har tatt 60 kg to uker på rad. Klar for 62,5 kg i dag?" (from the reviewed `content/` set, no medical advice), the kg stepper is prefilled at 62,5 with a "ny!" tag that is part of the accessible value ("62,5 kilo, ny") (UX-DR12, UX-DR20)
**And** a Segmented "62,5 kg · ny!" / "Behold 60 kg" shows with the caption "Du velger. Begge gir like mye XP."

**Given** either choice
**When** I log the Set
**Then** a `NudgeAnswer` event records it, XP is the same +15 and Buddy's reaction is equally warm; after "Behold" the nudge does not return this Session but may return next Session if the rule still holds
**And** changing the kg value removes the "ny!" tag

**Given** the nudge message
**Then** it is announced once as a Buddy message, and the "!" emote is not announced separately (UX-DR15)

## Epic 6: Online: account, sync and AI

The User gets a real account (password, sign-in on another device), data syncs between devices, and with a connection Buddy personalizes the Reality Check and Split choice.

### Story 6.1: Create my account

As John,
I want my email and a password to become a real account, now or as soon as I'm online,
So that my Buddy and history are safe and can follow me.

**Acceptance Criteria:**

**Given** the backend `identity` module
**Then** an Alembic migration creates only the `users` table (id, email unique, bcrypt password hash, created_at), and `POST /api/identity/register` creates a user and returns an app JWT valid 30 days; errors use `{ "error": { "code", "message" } }` (AR-20, AR-21)
**And** pytest covers success, duplicate email (`email_taken`) and invalid input, and logs never contain the password or token (AR-28)

**Given** onboarding Step 1 while online
**Then** it asks for e-post + passord (`new-password`, paste and password managers allowed) and creates the account immediately; the token is kept on the device in `deviceSettings` (IndexedDB, never in the outbox, never synced), the password never is (FR-1)

**Given** a pending account from offline onboarding (Story 2.1)
**When** the connection returns and I open the app
**Then** Buddy asks once for a password in the Speech box with a password field; submitting creates the account; until then everything keeps working locally (AR-20)

**Given** the email is already taken
**Then** an ink error line with "!" under the field says the email is in use and offers "Bruk en annen e-post"; no local data is lost (the "Logg inn på den kontoen" choice arrives in Story 6.3)

**Given** Innstillinger (Story 5.1)
**Then** it gains a "Konto" section showing the account email, or "Kontoen lages når du er på nett igjen." for a pending account; Stories 6.2–6.4 add sync status, "Logg inn" and "Logg ut" to this section

### Story 6.2: Sync my data in the background of normal use

As John,
I want everything I log to be backed up to my account without waiting,
So that nothing is lost if my phone breaks.

**Acceptance Criteria:**

**Given** the backend `sync` module
**Then** an Alembic migration creates only the generic `records` table (a surrogate integer `pk` as primary key, since an id alone is not unique, then id, user_id, type, schema_version, updated_at, device_id, deleted_at, data JSON, seq), unique on `(user_id, type, id)` and `POST /api/sync/push` / `GET /api/sync/pull?cursor=` exist behind `Authorization: Bearer` (AR-19, AR-21)
**And** `userId` is always taken from the JWT, never from the client
**And** push is idempotent on `(type, id, updatedAt, deviceId)`, keeps only the LWW winner per `(type, id)` (later `updatedAt`, ties by `deviceId`), assigns a server sequence number to every stored change, and rejects a second `SessionFinished` for the same Session id; events are never overwritten; a `SessionStarted` and a `SessionFinished` with the same id are both stored and pulled back (pytest)

**Given** the client `sync/` module
**When** the app opens, the `online` event fires, or a save completes
**Then** it pushes the outbox in batches and removes acknowledged entries, then pulls since its stored cursor and applies records via `applyRemote()` which never writes to the outbox (AR-10, AR-19)
**And** sync never runs in the background (no Background Sync) and logging never waits for it

**Given** sync fails or I'm offline
**Then** it retries silently on the next trigger, nothing is announced, and status shows only in Innstillinger → konto ("Synket kl. 14:02" / "Venter på nett") (UX-DR38, UX-DR15)

**Given** a Playwright test with the network cut mid-Session
**Then** Sets logged offline are pushed after reconnect with none lost (FR-21, NFR-3)

### Story 6.3: Sign in on another device and merge

As John,
I want to sign in on a new phone or my laptop and see the same Buddy and history,
So that RepRoute follows me.

**Acceptance Criteria:**

**Given** Step 1 or Innstillinger → konto
**When** I choose "Logg inn" and enter email and password (`current-password`) while online
**Then** `POST /api/identity/login` returns a JWT, the client pulls all records, and Buddy, history, Split, goals and settings match the other device (FR-1)
**And** wrong credentials show "Feil e-post eller passord." under the field with focus moved there

**Given** sign-in while offline
**Then** Buddy explains sign-in needs a connection and local use continues

**Given** a pending offline-created profile whose email is taken (Story 6.1)
**When** I choose "Logg inn på den kontoen" and sign in
**Then** all local events (Sessions, Sets, finishes, nudge answers, feedback) merge into the account; the account's existing Split and goal history are kept; singletons (`buddy-look`, `room-colors`, `user-settings`) resolve by LWW (AR-20)
**And** a Vitest/pytest scenario with two devices verifies LWW per whole record, tombstoned deletes propagate, and at most one open Session after merge (older ones treated as stale, AR-18)

### Story 6.4: Stay usable when my login expires

As John,
I want the app to keep working if my login runs out,
So that an expired token never blocks my workout.

**Acceptance Criteria:**

**Given** the JWT has expired or is rejected
**Then** every feature keeps working locally, sync pauses, and Buddy asks once on Hjem to sign in again (AR-20)
**When** I sign in again
**Then** sync resumes from the stored cursor and the outbox is pushed with nothing lost

**Given** Innstillinger → konto (Story 6.1)
**Then** it adds "Logg ut" next to the account email and sync status; logging out keeps local data on the device unless I confirm removing it in place

### Story 6.5: Buddy's personal touch with AI

As John,
I want Buddy to personalize the plan choice and his Reality Check wording when I'm online,
So that the plan feels made for me, without ever depending on AI.

**Acceptance Criteria:**

**Given** the backend `ai` module (pydantic-ai → OpenRouter)
**When** called with only goals and Reality Check answers (never name, email or history)
**Then** it returns structured choices only — Split template ids, allowed adaptations and message-line ids from `content/` — and the backend validates every id against `content/`, rejecting anything else (AR-23)
**And** the allowed adaptations are exactly `adaptation.fewer-sets` (3 → 2 planned Sets), `adaptation.shorter-workouts` (drop the last Exercise of each Workout, never below 4) and `adaptation.focus-first` (focus-area Exercises first, none removed): each a deterministic rule in `rules/`, at most two per option, shown on the option card as a reviewed label; the AI may also reorder the rule-based options (down to two, never adding a template the rules did not offer) and attach one reviewed `plan-why` line id per option (see `.docs/planning-artifacts/epic-6-5-ai-content-draft.md`)
**And** without `OPENROUTER_API_KEY` a deterministic mock answers; `FEATURE_AI` / `NEXT_PUBLIC_FEATURE_AI` can switch it off (AR-27); pytest covers valid, invalid and timeout cases

**Given** Step 6 Velg plan or Endre mål online
**Then** the rule-based options appear first; a valid AI result arriving within the timeout replaces them before I pick; invalid output, timeout, no connection or no key leaves the rule-based options (FR-8)
**And** an AI-adapted set of options carries the caption "Tilpasset av Buddy"

**Given** Hverdagen din online
**Then** Buddy's line is one AI-selected reviewed id: the general `reality-ok` / `reality-conflict` line, or one whose topic matches a question I answered "ja" to (`buddy.reality-ok-jobb`, `-barn`, `-skole`, `-helger`, `-ledig`; `buddy.reality-conflict-jobb`, `-barn`, `-skole`, `-helger`); offline, or on invalid output, the fixed lines are used (FR-6)

**Given** no connection
**Then** Buddy says "Buddy trenger nett for å finne på noe personlig. Planen din virker fortsatt." once, never failing silently (FR-21, UX-DR41)

## Epic 7: Make it yours: room, settings, greeting and Premium

The User changes Buddy's look, recolors the room, adjusts sound, vibration, animations and joystick side, opts in to the Monday greeting, and sees Premium as a mock-up.

### Story 7.1: Buddy tab and changing Buddy's look

As John,
I want a Buddy tab where I can change how Buddy looks,
So that I can keep making him mine.

**Acceptance Criteria:**

**Given** the Buddy tab
**Then** it shows Buddy at 6× in the home room above four Menu rows: Utseende, Rommet, Innstillinger, Premium (UX-DR36)

**Given** Utseende
**Then** the Buddy creator from Story 2.2 opens with my current choices selected; each Swatch tap applies, previews live and saves the `BuddyLook` singleton immediately (LWW, synced) (FR-3)
**And** the new look appears identically on Hjem and in the Gym Room
**And** no clothes are offered here (they are added as Premium items in Story 7.3)

### Story 7.2: Recolor my room

As John,
I want to pick wall and floor colors for Buddy's rooms,
So that the place feels cozy in my way.

**Acceptance Criteria:**

**Given** Buddy → Rommet
**Then** it shows a live preview of Buddy in the room, 5 free wall Swatches and 5 free floor Swatches (Kanelhøst, Pikselstua, Skogshytta, Bærkveld, Nattøkt) chosen independently, named "Vegg: Skogshytta, valgt" / "Gulv: Nattøkt" (FR-24, UX-DR37)

**Given** I tap a Swatch
**Then** it is saved immediately as the `RoomColors` singleton (id `room-colors`, LWW, synced) and applies to both the Hjem room and the Gym Room; bars, buttons and cards keep Kanelhøst; the window sky stays real-time

**Given** a dark wall or floor (Skogshytta, Bærkveld, Nattøkt)
**Then** Buddy and every Machine Station sprite get the 1 px cream rim automatically, also always over bars and wall tops (UX-DR6)
**And** the GARDEROBE sign, Edge chip and station tags stay cream boxes with ink outline on every option

**Given** a build check over all 25 wall × floor combinations
**Then** the two-tone focus ring is visible on station tags, the Garderobe and the Emote bubble, and Buddy's outline or rim reaches ≥ 3:1 (UX-DR5, UX-DR43)

### Story 7.3: Premium as a mock-up

As John,
I want to see what Premium will offer,
So that I know what's coming, without being asked to pay.

**Acceptance Criteria:**

**Given** Buddy → Premium or the Premium card
**Then** a non-functional Premium view shows AI-bygde økter, klær til Buddy, and møbler og mønstre til rommet (sofa, stol, TV) with PREMIUM tags (`notice-light`, ink) (FR-22, UX-DR39)

**Given** Rommet or Utseende
**Then** patterned wall and floor Swatches and furniture items (Sofa, Stol, TV) in Rommet, and clothes in Utseende, carry the PREMIUM tag and "– Premium" in their names; tapping one opens the Premium view and applies nothing

**Given** any action in the Premium view
**Then** a Speech box says "Premium kommer senere. Dette er bare en smakebit." and nothing can be bought

### Story 7.4: Sound, vibration, motion, controls and privacy settings

As John,
I want to control sounds, vibration, animations and which side the joystick is on,
So that the app fits how I use it at the gym.

**Acceptance Criteria:**

**Given** sound and vibration on (the defaults) (FR-28)
**Then** Set logged plays a short pip and one light vibration tap; the XP pop a soft coin blip; Finish + Level-up one cheer jingle and a double tap; the progression nudge "!" a soft chime; the zero-Set finish and button presses play nothing (UX-DR40)
**And** no sound plays before my first tap in a visit, and sound and vibration are never the only feedback

**Given** Innstillinger
**Then** Lyd, Vibrasjon and Animasjoner are Toggles (`role="switch"`, "På"/"Av" printed) that apply immediately; Vibrasjon is hidden where unsupported; Animasjoner defaults to the system's `prefers-reduced-motion` and can be overridden; all three are device-local, never synced (AR-8, UX-DR38)
**And** turning Animasjoner off stops all loops on a readable frame, makes walks instant and the camera cut (UX-DR18)

**Given** Styrespak
**Then** I can choose venstre (default) or høyre and the Joystick moves to that side in the Gym Room

**Given** Innstillinger → personvern
**Then** a short bokmål privacy note explains what is stored (goals, Sets, history), where, and that nothing is shared with the AI provider beyond goals and Reality Check answers (NFR-5)

### Story 7.5: Weekly greeting from Buddy

As John,
I want an optional, friendly Monday message from Buddy,
So that I start the week with a smile, never a guilt trip.

**Acceptance Criteria:**

**Given** my first finished Session with ≥ 1 Set
**When** I return to Hjem
**Then** Buddy asks once: "Vil du ha en hilsen fra meg hver mandag?" [Ja takk] [Nei takk]; Ja takk requests notification permission and stores the opt-in in `UserSettings` (FR-27, UX-DR41)

**Given** the backend `push` module
**Then** an Alembic migration creates only the push subscription and greeting-sent tables; the client registers a VAPID subscription with the backend when opted in and signed in (AR-26)
**And** without VAPID keys a deterministic mock records sends instead (AR-27)

**Given** a Railway cron job every 15 minutes (UTC)
**When** a User's local Monday 08:00 (from `UserSettings` time zone) has passed and they have not had this Week's greeting
**Then** one greeting from the reviewed rotating set in `content/` is sent ("Ny uke! Buddy har vannflaska klar.") and the send is recorded, so at most one per Week; pytest covers time zones and duplicates
**And** the message is the same whether last Week was full or empty, and no other notification type exists

**Given** Innstillinger → Varsler
**Then** the toggle turns the greeting on or off; when the browser has denied permission it shows off with the sub-line "Slått av i nettleseren."
**And** on iPhone the greeting works only when installed to the Home Screen; otherwise nothing else changes

### Story 7.6: Buddy's reaction to a logged Set

As John,
I want Buddy to react when I log a Set,
So that every Set feels like a small win.

**Acceptance Criteria:**

**Given** I tap LOGG SETT with valid values
**When** the Set is committed
**Then** Buddy lifts (1.2 s), then cheers (0.7 s) with a heart, and during the rest state sips from his mint bottle (UX-DR30)
**And** the reaction never delays or blocks logging: I can tap LOGG SETT again immediately and a tap is acted on within 100 ms (NFR-1, SM-9)
**And** under reduced motion the reaction is a static frame

**Given** the art
**Then** the lift and cheer frames and the heart exist in the Buddy mockup; the sip pose is a new 2-frame drawing from the idle frame plus the bottle (the origin of this story is Story 1.7b, split from Story 1.7 and moved here by Jens on 2026-12-12)

## Epic 8: Launch readiness: limits, reset, export, deletion and operations

Before real Users arrive: the server limits how fast anyone can try, a User who forgot the password can get back in, can download and delete their data, the age limit and the privacy note are decided, and every deploy is checked and backed up. Order: 8.1 first (the later endpoints are born protected); 8.6 can run at any time; 8.5 waits for a decision.

### Story 8.1: Limit how fast anyone can try

As John,
I want the app to slow down anyone who keeps guessing passwords or spamming the server,
So that my account and the AI bill are not at the mercy of a script.

**Acceptance Criteria:**

**Given** the backend
**Then** a small rate-limit helper keeps sliding windows in memory per key and answers `429` with `{ "error": { "code": "too_many_requests", "message" } }` and a `Retry-After` header in seconds when a limit is reached (AR-21, AR-30)
**And** the limits are: login 5 per 15 minutes per email and 20 per 15 minutes per client IP; register 10 per hour per IP; `POST /api/ai/advice` 30 per hour per User; the later reset, export and deletion endpoints (Stories 8.2–8.4) use the same helper; sync is not limited
**And** the client IP is the one the proxy forwards, the keys never appear in logs, and the counters live in one process (a restart resets them; Railway runs one instance, to revisit if that changes)
**And** pytest covers a limit reached, the window passing (an injected clock), independent keys, and that normal use never hits a limit

**Given** the sign-in, register and Buddy's password forms
**When** the server answers `429`
**Then** a calm bokmål line says "For mange forsøk. Prøv igjen om litt." under the form with focus on it; sync and the AI treat `429` as a quiet failure and retry on the next trigger
**And** a Playwright test shows the line after repeated wrong passwords

### Story 8.2: Forgot my password

As John,
I want to get back into my account when I have forgotten the password,
So that a lost password does not lose my history.

**Acceptance Criteria:**

**Given** the backend `identity` module
**Then** an Alembic migration creates only the `password_resets` table (id, user_id, token_hash, expires_at, used_at, created_at) and a `password_changed_at` column on `users`
**And** `POST /api/identity/forgot` with an email always answers `202` with the same body, whether the email exists or not, and for an existing account sends a mail with a link `…/glemt-passord?token=…` valid for 1 hour and for one use; only a hash of the token is stored, and earlier unused tokens of that User stop working
**And** mail goes out through Resend with `RESEND_API_KEY` and `MAIL_FROM`; without a key a deterministic in-memory mock records it, and a dev-only route returns the latest mail for the e2e (never mounted when `APP_ENV=production`, pytest)
**And** `POST /api/identity/reset` with the token and a new password (8–72 bytes) sets the new hash, marks the token used and sets `password_changed_at`; every app token issued before that time is refused with `401`, so other devices fall into the expired-login flow of Story 6.4
**And** the endpoints are rate limited (Story 8.1) and pytest covers success, unknown email (same answer), an expired token, a used token, a voided token, an old app token after a reset, no plaintext token in the database, and no email, token or password in the logs

**Given** the sign-in form
**Then** "Glemt passord?" under the password asks for the email (prefilled) and says "Hvis e-posten finnes, har vi sendt en lenke." whatever the answer; offline, Buddy says it needs a connection (the line from Story 6.3)

**Given** I open the link
**Then** `/glemt-passord` has its own `<h1>` and title, one new-password field (`new-password`, paste allowed) and, on success, a line and a link to sign in; an expired or used link says "Lenken er utløpt eller brukt. Be om en ny." with a button for a new one
**And** a Playwright test runs the whole way with the mock mail: ask, open the link, set a password, sign in with it

### Story 8.3: Download my data

As John,
I want to download everything RepRoute holds about me,
So that my data is mine to keep (NFR-5).

**Acceptance Criteria:**

**Given** the backend
**Then** `GET /api/identity/export` behind Bearer returns one JSON file, `reproute-data-<date>.json`, with the account (email, created) and every record of the User in the sync envelope, tombstones and events included, and never a password hash, token or another User's data (pytest); it is rate limited (Story 8.1)

**Given** Innstillinger → Konto with an account
**When** I choose "Last ned dataene mine"
**Then** the app first tries one sync so the file is complete, then downloads the file as a download (never shown inside the app)
**And** offline it says the download needs a connection, a failure shows a line and nothing is lost, and the file opens as valid JSON holding the Sets I logged (Playwright)

### Story 8.4: Delete my account

As John,
I want to delete my account and everything on the server,
So that I can leave and take my data with me (NFR-5).

**Acceptance Criteria:**

**Given** the backend
**Then** `DELETE /api/identity/account` behind Bearer with `{ "password" }` checks the password (a wrong one deletes nothing and answers as at sign-in) and, in one transaction, deletes the User and every record, immediately and permanently; app tokens of that User stop working (`401`); other Users are untouched; the endpoint is rate limited (Story 8.1) (pytest)

**Given** Innstillinger → Konto
**When** I choose "Slett kontoen"
**Then** a separate in-place step says what is deleted ("Dette sletter kontoen og alt som er synket. Det kan ikke angres."), offers "Last ned dataene mine" first (Story 8.3), asks for the password and needs a confirmation; it is never the default and nothing is deleted before the confirmation
**And** afterwards the phone has no account and no token but keeps its local data, and every local record is queued again in the outbox, so a new account made later backs up the whole history (Vitest)
**And** another device's next sync gets `401` and falls into the expired-login flow; signing in there fails with the usual line, and it can remove its data in place (Playwright with two contexts)

### Story 8.5: Age limit and privacy note

As John,
I want to know who may use RepRoute and what happens to my data,
So that I can trust the app with my training and health data (NFR-5).

**Acceptance Criteria:**

**Given** this story
**Then** it is blocked until the minimum age (and whether a guardian is needed for under-18 Users), the data region and the list of processors (Supabase, Railway, OpenRouter, Resend) are decided (open item in `.logs/…/issues.md`; PRD §8 Q5; PRD NFR-5)

**Given** the decision
**Then** Step 1 asks for a confirmation of the age limit before an account is made (wording decided with the age limit), and the confirmation is kept with the account
**And** Innstillinger → personvern (Story 7.4's short note) grows into the full reviewed bokmål note: what is stored and where, who handles it, that the AI provider gets only goals and Reality Check answers, how long it is kept, how to download (Story 8.3) and delete (Story 8.4), and a contact address; it is linked from Step 1

### Story 8.6: Know the deploy worked, and keep a copy

As John,
I want to know when the live app is down or broken, and to be able to get my data back after a disaster,
So that a bad deploy or a lost database does not go unnoticed.

**Acceptance Criteria:**

**Given** `GET /api/health`
**Then** it still answers fast with `{ "status": "ok" }` and also reports `db: "ok"` after a trivial query and the Alembic `revision` the database is at; if the database cannot be reached it answers `503` (pytest)

**Given** the CI deploy job
**Then** after the Railway deploys a step polls the live `/api/health` (the repository variable `APP_URL`, documented in `docs/deploy.md`) for up to 5 minutes and fails the job unless it sees `db: "ok"` and the revision of the repo's newest migration; the last response is printed

**Given** `docs/ops.md`
**Then** it records, with a date for each, that Supabase backups are on and a restore was tried once into a scratch database, and that an uptime monitor pings `/api/health` every 5 minutes and tells Jens by mail or push when it fails; both are checked off by Jens with the evidence named

