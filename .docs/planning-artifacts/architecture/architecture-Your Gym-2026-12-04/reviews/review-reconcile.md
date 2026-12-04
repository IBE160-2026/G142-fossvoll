---
type: review
lens: reconcile (spine vs load-bearing inputs)
target: ARCHITECTURE-SPINE.md (draft, 2026-12-04)
inputs:
  - prds/prd-Your Gym-2026-11-20/prd.md
  - ux-designs/ux-RepRoute-2026-11-21/EXPERIENCE.md
  - architecture/technology.md
  - .memlog.md
date: 2026-12-04
verdict: needs revision (2 high, 11 medium, 14 low)
---

# Reconcile review: RepRoute architecture spine

**Verdict:** Needs revision before epics. The paradigm and the 14 ADs hold up, and every PRD Open Question handed to architecture is answered or explicitly deferred. Two things are still open, though. The stale-Session rule in AD-4 contradicts the PRD and UX "continue" path. And the "no logged Set is ever lost" guarantee has no rule behind it beyond "write locally". Below those, a cluster of medium gaps sits in the data model: Session snapshots, the one-open-Session rule, Split rotation, singleton records and per-device versus per-user settings. Two separately built epics could implement any of these in incompatible ways.

Out of scope by design (not flagged): layout, copy, motion detail, per-story behavior owned by the UX spine and PRD.

Severity counts: **High 2 · Medium 11 · Low 14**

---

## Open Questions handed to architecture

| Item | Status | Where |
| --- | --- | --- |
| PRD Q4: AI role | Answered | AD-9 (selector over `content/` ids, validated, rule fallback) |
| PRD Q11: iOS push / FR-27 delivery | Answered | AD-13 (server Web Push, Home Screen only on iOS). Gap: the source of the time zone is unstated (see M6, L12) |
| PRD Q12a: multi-device offline conflicts | Answered | AD-3 (LWW per whole record, append-only new facts). Gap: singleton records (M7) |
| PRD Q12b / FR-1: email taken at deferred sign-up | Answered | AD-8. Gap: merge of singletons into the existing account (M7), and handling of the locally held password (M8) |
| FR-6 conflict rule ("decided in architecture") | Deferred to story | Deferred list. Acceptable, because one pure function in `rules/` has a single owner. The PRD expected architecture to decide it, so record the hand-off in PRD §9 (L2) |
| NFR-5 privacy | Partly answered, rest deferred | AD-9 data minimization to the AI provider. GDPR, under-18 Users, deletion and export are deferred. The prototype privacy note and hosting region are not mentioned (L11) |
| Q1, Q10, Q13 | Deferred as content/story | Q13 is already decided in UX (L1) |

No question was silently dropped.

---

## High

### H1. Stale Session: AD-4 "finished by the same path" contradicts the "Fortsett" choice

- **Input:** PRD FR-14 (Stale Session bullets, lines 262–265). EXPERIENCE State Patterns → Treningsrommet / Stale Session: the Session "auto-closes … START ØKT is free again", then on next open Buddy asks **[Fortsett økta] [Avslutt og lagre]**, and Fortsett goes "back in the room at the same station". UJ-1 edge case.
- **Spine:** AD-4 says a stale Session "is finished by the same path, with its finish time at the last logged Set". AD-2 lists "stale-Session detection" as a rule.
- **Problem:** If auto-close writes a `SessionFinished` fact, "Fortsett" reopens a frozen, already-counted Session. That means either a second `SessionFinished` (two Levels for one Session) or a mutated finish fact, which AD-4 forbids. Auto-close also happens while the app is closed, so no code runs at the 4 h mark to write anything. The two units involved (gym-room finish flow, `rules/` stale detection) can resolve this in incompatible ways, and Level counting breaks either way.
- **Fix (tighten AD-4):** "Stale" is a *derived* state (`rules/`: open Session, no activity for ≥ 4 h, evaluated on app open). It frees "Start a workout" but writes nothing. A `SessionFinished` fact is written only when the User picks *Avslutt og lagre* (finish time = last logged Set), or silently for a stale zero-Set Session. *Fortsett* writes no finish and resumes. A Session has at most one `SessionFinished`; the repository rejects a second one.

### H2. "No logged Set is ever lost, even if the app is closed" has no durability rule

- **Input:** PRD FR-21 ("No logged Set is lost when the connection drops or the app is closed"), SM-3 ("no data lost"). EXPERIENCE Offline treatment ("no logged Set is ever lost, even if the app is closed") and State Patterns → Logging sheet / Save fails locally ("Retry silently; the Set is never dropped"). Memlog line 21: Safari 7-day eviction applies to tabs, storage persistence is heuristic, "installed PWA is the supported offline path on iOS; unsynced local data is the only data at risk".
- **Spine:** AD-1 (local first), AD-7 (outbox), Writes convention. Nothing on commit ordering, persistence or eviction. The memlog line-21 constraint did not land.
- **Problem:** NFR-1 (act on a tap within 100 ms) pushes the logging unit toward optimistic UI. Without a rule, the toast, XP pop and "next Set prefilled" can be shown before the IndexedDB commit, and a closed tab or failed write then loses the Set. The Set record and its outbox entry can also be written in separate transactions, so a Set gets saved locally but never synced. On iOS Safari tabs, browser eviction can delete unsynced data.
- **Fix (new AD "Durable local writes"):** (1) Each write puts the record and its outbox entry in **one Dexie transaction**. (2) Logging feedback may be optimistic, but the Set is held in memory and retried until the commit resolves. A failure surfaces as the UX "Jeg fikk ikke lagret settet" line, never as a silent drop. (3) Call `navigator.storage.persist()` after onboarding. (4) The installed (Home Screen) PWA is the supported offline path on iOS, and unsynced data in a non-installed Safari tab is a known risk (record it as an accepted risk or a Deferred entry). (5) Add a Playwright test: log a Set offline, close the page, reopen it, and the Set is present.

---

## Medium

### M1. Sessions do not snapshot their Workout

- **Input:** PRD FR-26 (bar = planned Sets × 15 + 50), FR-12 (stations from Workout order), FR-25 (one Mini-map square per Exercise), FR-13 (skipped recorded as skipped), FR-20 (past Session shows its Sets), FR-9 (Workouts are editable at any time). EXPERIENCE Finish: "unlogged stations listed as skipped".
- **Spine:** AD-4 freezes only `loggedSetCount` and `xpTotal`. The ERD links SESSION to USER, not to WORKOUT, and has no planned-Exercise snapshot.
- **Problem:** Plan edits, including LWW-synced edits from another device during an open Session, would change the room, the bar size, "Øvelse n av N" and the skipped list of past Sessions. The gym-room and plan epics will disagree on whether to read the live Workout.
- **Fix (tighten AD-4 or new AD):** `SessionStarted` stores `workoutId`, `templateId?` and a snapshot of the ordered `[exerciseId, plannedSetCount]`. The room, bar, Mini-map, skipped list and history read the snapshot, never the live Workout.

### M2. Resume state and "activity" are undefined

- **Input:** PRD FR-14 ("Reopening within 4 hours returns to the same station without asking", "no activity for 4 hours"). UJ-1 edge case. EXPERIENCE State Patterns → Resume after app closed.
- **Spine:** AD-1's list of persisted facts has no current station or open-Session position. AD-2 owns stale detection but no definition of activity.
- **Problem:** The station Buddy stands at must survive an app close, and the rule needs one timestamp for "last activity". Is it the last logged Set (AD-4 uses that for finish time), or any walk or tap? Is position local-only or synced?
- **Fix (tighten AD-1/AD-2):** Name `lastActivityAt` (define it: last logged Set or Session start, whichever is later, for example) and `currentStationId` on the open Session. Mark position as device-local (not synced) or as an ordinary LWW field. Add a convention row: "Device-local state vs synced facts".

### M3. "Only one Session can be open at a time" is not enforced across devices or offline

- **Input:** PRD FR-14 ("Only one Session can be open at a time"). Memlog line 17.
- **Spine:** Not covered. AD-3 says new facts from all devices are appended and never conflict.
- **Problem:** Two devices, or a device that syncs after a stale Session, can each hold an open Session. Without a rule, the Dashboard on each device decides differently what "Start a workout" and the stale prompt show.
- **Fix (new rule under AD-3 or AD-4):** The rule is enforced per device at start. When sync brings in a second open Session, both are kept and each closes independently, or the older one is treated as stale. Pick one and state that `rules/` selects "the open Session" deterministically (for example, latest `startedAt`).

### M4. Which Sessions count toward Weekly Goal, Streak and Mood is not fixed

- **Input:** PRD glossary (zero-Set Session "never counts toward the Weekly Goal, Streak or Mood"), FR-18 (Week met when Sessions with ≥ 1 logged Set reach the Weekly Goal), FR-19, FR-20/FR-15 (Sets editable and deletable later), SM-4.
- **Spine:** AD-4 freezes `loggedSetCount` but only states the Level rule.
- **Problem:** If a User later deletes every Set of a past Session, does that Week still count? One unit will read `SessionFinished.loggedSetCount ≥ 1` and another will count live Sets. Streak and Mood then differ across screens.
- **Fix (tighten AD-4):** "Every count of 'Sessions with ≥ 1 logged Set' (Level, Weekly Goal, Streak, Mood, rotation) uses the frozen `SessionFinished.loggedSetCount`. Open (unfinished) Sessions count for nothing."

### M5. Split rotation has no owner

- **Input:** PRD glossary Split ("Its Workouts run in a rotation"), FR-18 ("starts the next Workout in the Split rotation … 'Switch' … for this Session only; the rotation stays"), FR-14 (a zero-Set Session "does not advance the Split rotation"). EXPERIENCE Hjem → After a zero-Set finish, Plan "Neste" tag.
- **Spine:** AD-2 lists XP, Level, Mood, Streak, Weekly Goal, nudge, stale and station grouping. Rotation is missing. No fact for it in AD-1.
- **Problem:** Hjem (START ØKT) and Plan ("Neste" tag) both show the next Workout. If one stores a pointer and the other derives it, they drift, especially after Split edits, a new Split, or sync from another device.
- **Fix (tighten AD-2):** Add "next Workout in rotation". Derive it from the current Split and the last `SessionFinished` with `loggedSetCount ≥ 1` whose `workoutId` belongs to that Split, ignoring Switched/own Workouts. Define the reset when a new Split is chosen.

### M6. Per-user versus per-device settings are not classified

- **Input:** PRD FR-28 (animations default to the *device* reduced-motion setting), FR-27 (asked once after the first finished Session, toggle in Settings, 08:00 *local*). EXPERIENCE Innstillinger: "Notification permission denied → 'Slått av i nettleseren'", "Vibration unsupported → toggle hidden".
- **Spine:** AD-1 lists "settings" as synced facts. The ERD has a single USER 1:1 SETTINGS and USER 1:n PUSH_SUBSCRIPTION. AD-13 uses "each User's time zone" without saying where it is stored.
- **Problem:** Syncing an animations override or a vibration switch from a desktop to a phone is wrong. The "asked once" flag for notifications must sync, or a second device asks again. The push permission is per browser. The scheduler needs a stored time zone, and AD-5 stores time zones only on Sessions.
- **Fix (convention row):** Classify each setting as **per user, synced** (Effort scale, sound, greeting opt-in plus `greetingPromptShownAt`) or **per device, local** (animations override, vibration, notification permission). Each `PUSH_SUBSCRIPTION` stores its IANA time zone, updated on app open, and AD-13 reads that time zone.

### M7. Singleton records conflict with device-made UUIDs and the AD-8 merge

- **Input:** PRD FR-1 (same Buddy on another device), Q12. EXPERIENCE Onboarding / First launch offline.
- **Spine:** AD-3 (every record gets a device-made UUIDv7, LWW per record). ERD `USER ||--|| BUDDY_LOOK`, `USER ||--|| SETTINGS`. AD-8 "sign in to that account (local facts are pushed into it)".
- **Problem:** An offline-created profile has its own Buddy look, settings, goal history and current Split, each with its own UUID. Pushing them into an existing account produces two "1:1" records, or, if keyed by user, LWW silently overwrites the existing account's Buddy and Split with the newer offline ones. Goal-history facts from both profiles interleave.
- **Fix (tighten AD-3/AD-8):** Singleton records (Buddy look, synced settings, current-Split pointer) use a deterministic id (`userId` plus kind), not a UUIDv7. Specify the merge: Sessions and Sets are appended. For singletons and goal history, the existing account wins (or the User picks), so local singletons are discarded on merge.

### M8. The password for an offline-created account is held on the device with no rule

- **Input:** PRD FR-1 (account created on the server when the connection returns). EXPERIENCE Onboarding / First launch offline: "Step 1 keeps e-post + passord locally".
- **Spine:** AD-8 (backend creates the account, bcrypt). Nothing on local storage of the plaintext password.
- **Problem:** An identity unit could put the password in IndexedDB, in the outbox, or in a synced record. None of these is acceptable without a rule.
- **Fix (tighten AD-8):** The pending password lives only in a local-only store (never in the outbox or synced tables). It is sent once over HTTPS to `POST /api/identity/register` and deleted on success. Plaintext is never logged.

### M9. Offline assets beyond the "app shell" are not pinned

- **Input:** EXPERIENCE State Patterns → How-To / Offline ("Plays; How-To animations ship with the app"). EXPERIENCE Offline (Rommet, Buddy look work offline). PRD FR-21 (How-To, Buddy's look and room colors work from local data).
- **Spine:** AD-12 ("precached app shell"). AD-10 bundles How-To *metadata* only.
- **Problem:** Sprites, How-To animations, sounds, fonts (Pixelify Sans) and `content/` JSON could be lazy-loaded by a feature. They would then be missing in the gym without signal.
- **Fix (tighten AD-12):** "Every static asset the app can show (sprites, How-To animations, sounds, fonts, `content/` JSON) is in the Serwist precache manifest. No feature fetches an asset at runtime." Add a size budget note, and add the offline Playwright run with a How-To open.

### M10. "Same origin /api/*" does not match the hosting topology

- **Input:** technology.md §2 (same origin is achieved by a **Caddy proxy** routing `/api/*` to the backend). Memlog line 29 (keep/drop list does not mention Caddy).
- **Spine:** API convention "JSON over `/api/*`, same origin". Structural Seed shows separate Railway `frontend` and `backend` services and no proxy.
- **Problem:** Without a proxy (or Next.js rewrites), the browser calls the backend cross-origin. That needs CORS and CSP `connect-src`, and it changes how the service worker treats `/api`. Units will pick different base URLs.
- **Fix (new AD or Stack row):** Decide on Caddy (kept from technology.md) or Next.js rewrites to the backend. Record it in the Structural Seed. State that the service worker never caches `/api/*`.

### M11. Content version skew between server, client bundle and devices

- **Input:** PRD NFR-4/FR-8. Memlog line 38 (the server reads the same `content/` files to validate AI choices). EXPERIENCE (the app is precached and can run stale for weeks).
- **Spine:** AD-9 (backend validates against `content/`), AD-10 (ids permanent, may be added or retired).
- **Problem:** After a content release, the server can validate and return a template or message id that an older cached client bundle does not have. Sync can bring an `exerciseId` from a newer device to an older one. Each unit will handle unknown ids differently.
- **Fix (tighten AD-9/AD-10):** The client sends its `contentVersion` with AI calls, and the server returns only ids present in that version. Any unknown content id on the client falls back (rule result for AI; a generic Exercise label or "Apparat" sprite for synced data), never a crash.

---

## Low

### L1. Q13 is listed as open, but UX already decided it
- **Input:** EXPERIENCE State Patterns → Innstillinger / Innsats scale: "Default Lett/middels/tung". Q10 thresholds are drafted in EXPERIENCE Buddy → Progression nudge.
- **Spine:** Deferred: "default Effort scale (Q13) and nudge thresholds (Q10)".
- **Fix:** Reword the Deferred entry as "use the UX values (Lett/middels/tung default; RPE ≥ 9.5, 9–10, 'Tung'). PRD §8 to be closed."

### L2. The persisted-facts list is incomplete
- **Input:** PRD FR-2 (prefill current answers, including Reality Check), FR-14 (two finish questions), FR-19 ("never sad before the first full Week after sign-up"), FR-6 conflict rule ("decided in architecture").
- **Spine:** AD-1 fact list. Deferred: FR-6 to story.
- **Fix:** Add Reality Check answers, Objective/focus/Equipment/experience (as goal facts), finish answers and `signedUpAt` (or first local date) to AD-1, or mark the list as non-exhaustive. Note in the PRD that FR-6 moved to a story-level `rules/` function.

### L3. No convention for identifying a Week
- **Input:** PRD FR-2 (new Weekly Goal applies from the current Week), FR-18/19.
- **Spine:** AD-5 and AD-6 (`effectiveFromWeek`) do not give a format, or say which time zone defines "current Week" when the User travels.
- **Fix:** Add a Time row: Week key = the local Monday date `YYYY-MM-DD`. The "current Week" and Mood use the device's current time zone, and Sessions use their stored `localStartDate`.

### L4. Effort scale is not stored on each Set
- **Input:** PRD FR-16 ("each [Set] keeps the scale it was logged with"), FR-23 (suppression by "very hard" on the User's scale).
- **Spine:** No Set shape.
- **Fix:** Add a convention: a Set stores `effort` together with `effortScale`. The nudge rule reads the scale from the Set, not from current settings.

### L5. No single source for connectivity state
- **Input:** PRD FR-21 (small offline indicator, clear "needs connection" for AI). EXPERIENCE State Patterns → Any / Offline, and status messages "Frakoblet … / Tilkoblet igjen" once per change.
- **Spine:** AD-7 uses the `online` event. Nothing for UI state.
- **Fix:** Add a convention row: one connectivity hook in `sync/` (online event plus the last request result) feeds the indicator, the AI "needs connection" state and the sync triggers.

### L6. Shared screen-reader announcer
- **Input:** EXPERIENCE Accessibility Floor → Status messages ("one polite `role="status"` region per screen; one announcement per event, never stacked").
- **Spine:** Not covered. Sync, offline, logging and Buddy features all emit events.
- **Fix:** Add a convention row: one shared announcer service. Features call it and never render their own live region.

### L7. Sound unlock and motion preference are cross-feature
- **Input:** PRD FR-28 ("Sound never plays before the User's first tap in a visit"; animations default to device reduced motion). EXPERIENCE Sound, Haptics & Motion.
- **Spine:** AD-11 mentions reduced motion only.
- **Fix:** Add a convention row: one audio/haptics service (unlocks on the first tap, respects settings) and one `useMotion()` source (OS setting or override) used by both rooms and the UI.

### L8. The memlog reading of "offline first launch" did not land
- **Input:** Memlog line 23 (first visit needs network; "offline first launch" means the first open after one online load).
- **Spine:** Not stated. AD-8 says "Onboarding offline".
- **Fix:** Add one sentence to AD-8 or AD-12.

### L9. The Serwist build caveat did not land
- **Input:** Memlog line 22 (the service worker is active only in production builds; webpack plugin versus `@serwist/turbopack` choice).
- **Spine:** Stack row "Serwist 9.x (≥ 9.4)". The Tests convention says "Playwright … including an offline run".
- **Fix:** Pick the build path at the Stack row. In the Tests convention, require the offline Playwright run to use a production build.

### L10. The examiner-facing rendering is not recorded
- **Input:** Memlog line 30 (an examiner-facing rendering is produced at Finalize).
- **Spine:** `companions: []`, no mention.
- **Fix:** Add it as a companion or Deferred entry so Finalize does not drop it.

### L11. The prototype privacy note and hosting region are not mentioned
- **Input:** PRD NFR-5 ("The prototype needs only a short privacy note"; health-related data).
- **Spine:** Deferred → Privacy covers GDPR for launch only.
- **Fix:** Add a Deferred or Stack note: pick EU regions for Supabase and Railway now (cheap now, costly to move later). The privacy note is content in `content/`.

### L12. Weekly greeting rotation and multi-device sends
- **Input:** PRD FR-27 ("at most one message per Week … from a reviewed rotating set"). EXPERIENCE Buddy → Messages ("Never the same line twice in a row").
- **Spine:** AD-13.
- **Fix:** In AD-13, the server stores the last greeting id per user and sends one message per subscription per Week, picking the line once per user.

### L13. Leftovers from the technology.md keep/drop list
- **Input:** technology.md §2 (per-IP rate limiting on auth and AI routes), §5 (Supabase Storage), §4 (Recharts, TanStack Query, shadcn/ui). Memlog line 29 (keep/drop list).
- **Spine:** Stack table does not mention these.
- **Fix:** Add a short "Dropped" line (Storage, Redis, TanStack Query, shadcn/ui) and a keep decision for rate limiting on `/api/identity/*` and `/api/ai/*`. Name a chart library or leave it to the progress story.

### L14. Sign-out and account switching on a device
- **Input:** PRD FR-1 (sign in on another device). AD-8 covers expiry only.
- **Spine:** Not covered.
- **Fix:** Add a Deferred entry or a sentence: sign-out with unsynced outbox entries warns first, and signing in as another user clears the local store after a successful push.

---

## Checked and found covered (no finding)

- Integer pixel scaling and DOM rooms: AD-11.
- Week = Monday–Sunday local, a Session counts in its start Week: AD-5 (format gap in L3).
- Goal history does not rewrite past Weeks: AD-6.
- Level never drops: AD-4.
- AI fallback and data minimization: AD-9, AD-14.
- Background Sync is not relied on: AD-7.
- Token expiry keeps the app working: AD-8.
- Weekly greeting only, no reminders: AD-13.
- Memlog decisions on repo layout, environments, the Dexie repository layer, content in git, deferred launch items and versions are all in the spine.
