---
review: adversarial
target: ARCHITECTURE-SPINE.md (RepRoute, 2026-12-04)
lens: two units, one level down, each obey every AD to the letter, yet build incompatibly
date: 2026-12-04
counts: { high: 7, medium: 7, low: 4 }
---

# Adversarial review: RepRoute architecture spine

For each hole: the two units, how they diverge while both follow every AD, and the AD text that would close it. Severity tells you what breaks. **High** means wrong Level, XP, Streak or Mood, or lost or duplicated data. **Medium** means a visible inconsistency or rework between stories. **Low** means a local wart.

---

## HIGH

### H1. Some entities are both a fact and a record. AD-1 and AD-3 never say which entity is which.
- **Units:** *Set logging* (FR-15) vs *Progress / history edit* (FR-20).
- **Divergence:** AD-1 calls Sets "facts". AD-3 says "new facts never conflict: they are appended", and that mutable records use LWW. FR-15 and FR-20 let the User edit and delete Sets. Logging treats `Set` as a mutable LWW record, updated in place with `deletedAt`. Progress reads "Sets are facts" and models an edit as an appended `SetEdited` / `SetDeleted` fact. Both obey AD-1 and AD-3. The result is two storage shapes for the same entity, and the rules see different Set lists. The same split happens to "Plan/Workout edits", which AD-1 lists as facts but which are clearly mutable.
- **Close with a new AD-15, Entity classes:** "Every persisted entity is exactly one of two classes. (a) **Immutable event**: written once, never updated or tombstoned, and merged by union. These are `SessionStarted`, `SessionFinished`, `GoalChange`, `SplitChosen` and `NudgeAnswer`. (b) **Mutable record**: LWW per AD-3, with tombstone delete. These are `Set`, `Workout`, `Split`, `BuddyLook`, `RoomColors` and `Settings`. A table in `frontend/src/data/schema.ts` is the single list. A new entity must be added there with its class before use."

### H2. A Session can be finished twice, so Level is counted twice.
- **Units:** *Gym Room finish* (FR-14, device A) vs *stale-Session auto-close* (AD-4, device B, or the same device on next open).
- **Divergence:** Suppose the User finishes on the phone while offline, and the tablet opens later and sees the Session as stale. AD-4 says the tablet finishes it "by the same path", so it writes a second `SessionFinished` with its own UUIDv7. AD-3 says new facts never conflict and are appended. AD-4 says Level = count of `SessionFinished` facts. Result: +2 Levels, and two different `xpTotal` values. The same thing happens if a double tap at the Garderobe fires twice.
- **Close by tightening AD-4:** "A Session has at most one `SessionFinished`. Its id is the Session id, using the same UUID in a separate table. Duplicate pushes are no-ops on the server and the client, and the first one stored wins (the earliest `finishedAt`, ties broken by `deviceId`). Level = 1 + count of **distinct Session ids** with a `SessionFinished` where `loggedSetCount ≥ 1`."

### H3. Pulling and pushing records: idempotency on the record id swallows edits, and pulled records echo back.
- **Units:** *Sync client* vs *backend `sync` module*.
- **Divergence:**
  1. AD-7 says push is "idempotent on record id". The backend team implements `INSERT … ON CONFLICT (id) DO NOTHING`. Every edit to a Set, Workout or Settings record after its first push is then silently dropped. Both teams obeyed the AD.
  2. The Writes convention says every write goes through the repository and appends to the outbox. So the sync client applies pulled records through the repository, which re-enqueues them, and they bounce back to the server forever.
  3. The pull cursor is undefined. One team uses `max(updatedAt)`, which is the client's clock and is not monotonic on the server, so records are skipped. The other uses a server sequence.
- **Close by tightening AD-7:** "Push is idempotent on (`id`, `updatedAt`, `deviceId`). The server keeps the LWW winner per id (AD-3) and ignores pushes that lose. The cursor is an opaque, server-assigned, strictly increasing sequence (`server_seq`) set whenever a stored row changes, never a client timestamp. Pull returns current winners with `server_seq > cursor`, tombstones included. The repository has one `applyRemote()` path used only by the sync client: it applies LWW locally and never writes to the outbox. Outbox entries are removed only after the server acknowledges them, by id and `updatedAt`."

### H4. The local profile merges into an existing account, and duplicates singletons and Splits.
- **Units:** *Onboarding offline* (FR-1, AD-8) vs *Buddy / Plan / Settings* on another device that already has the account.
- **Divergence:** AD-8: "sign in to that account (local facts are pushed into it)". The local profile created its own `BuddyLook`, `Settings`, `RoomColors`, `GoalChange` and Split with fresh UUIDv7s. The ER diagram says `USER ||--|| BUDDY_LOOK`, but LWW per id cannot merge two records with different ids. One unit reads "the latest BuddyLook". Another reads "the BuddyLook with the lowest id". The account ends up with two Splits, and two GoalChanges for the same Week. There is also no rule for whether records carry `userId`. If the client stamps the local profile id, the server must rewrite it, and a unit that filters by `userId` locally loses every pre-merge fact.
- **Close with a new AD-16, Ownership and merge:** "Records never carry a `userId`; the server assigns ownership from the JWT on push. Each per-User singleton (`BuddyLook`, `RoomColors`, `Settings`) has the fixed id `<kind>` for that User, so a merge goes through ordinary LWW. On 'sign in to existing account', the local profile's events are pushed. Its singletons, active Split and GoalChanges are pushed **only if** the account has none, otherwise they are discarded after the User confirms. Sessions and Sets are always kept."

### H5. Who owns Split rotation ("next Workout")?
- **Units:** *Dashboard* (FR-18, which shows and starts the next Workout) vs *Gym Room finish* (FR-14, where a zero-Set finish "does not advance the Split rotation") vs *Plan* (FR-9, reorder or remove Workouts).
- **Divergence:** The spine has no Split entity in the ER diagram and no AD on rotation. The Gym Room team stores `Split.nextIndex` and increments it on a finish with ≥1 Set. That is a persisted derived value, so it breaks AD-1, but nobody notices. It also LWW-conflicts across devices and breaks when Plan reorders. The Dashboard team derives it in `rules/` from the last finished Session. Then the question is whether a "Switch" Session (FR-18: "the rotation stays") advances it. One unit says yes, because it was a finished Session. The other says no. Removing a Workout from the Split makes "the next one after the last done" undefined.
- **Close with a new AD-17, Split and rotation:** "`Split` is a mutable record `{ templateId?, workoutIds[] }`, and `Settings.activeSplitId` points to it. A Split change is a `SplitChosen` event. 'Next Workout' is derived only by `rules/nextWorkout(facts)`. Take the latest `SessionFinished` with `loggedSetCount ≥ 1` whose `SessionStarted.startedVia = 'rotation'` and whose `splitId` is the active Split. The next Workout is the following id in the current `workoutIds`, wrapping around. If that Workout is no longer in the Split, or there is no such Session, it is the first Workout. Switch Sessions and zero-Set Sessions never move the rotation. No pointer is persisted."

### H6. Plan and Workout edits reach into an in-progress Session and its history.
- **Units:** *Plan editing* (FR-9, on another device, or on this device in another tab) vs *Gym Room + XP bar* (FR-12, FR-26) and *Progress* (FR-20).
- **Divergence:** Both units read through Dexie live queries, as the conventions require. The Gym Room derives its stations from the current `Workout` record. If the Workout is edited mid-Session, the stations reshuffle, the mini-map squares change, and the XP bar size (sum of planned Sets × 15) moves. Progress shows a past Session by joining Sets to today's Workout, which may have been reordered, deleted or tombstoned. A FR-10 machine or variation override on a WorkoutExercise changes the Equipment, which changes station grouping retroactively.
- **Close by tightening AD-4, or with a new AD-18, Session snapshot:** "`SessionStarted` is immutable and holds a snapshot: `workoutId`, `splitId`, `startedVia`, and an ordered `exercises[]` with `{ exerciseId, equipmentId, plannedSets }`, plus `localStartDate` and the time zone. The Gym Room, mini-map, XP bar, the station grouping rule and Progress read only the snapshot. Later Workout or Split edits never affect a started Session."

### H7. Stale Session, and whether "counted" means finished. The state machine is undefined.
- **Units:** *Gym Room / app-open prompt* (FR-14: after 4 h, "Buddy asks whether to continue or finish") vs *Dashboard Weekly Goal, Streak and Mood* (FR-18, FR-19).
- **Divergence:** AD-4 says a stale Session "is finished by the same path". Unit A writes `SessionFinished` at the 4 h mark, the moment it detects staleness. Then "continue" would have to reopen a frozen finish, which is impossible. Unit B waits for the User's answer before writing `SessionFinished`. Meanwhile the Dashboard counts only Sessions that have `SessionFinished`. On device B, which never opened the app on device A, the Week reads as not met, while A shows it as met. "Activity" is also undefined: a logged Set, moving Buddy, or opening the app. A zero-Set stale finish has no "last logged Set" to use as its finish time. And "one open Session" is not enforced across devices.
- **Close with a new AD-19, Session lifecycle:** "States are derived by `rules/sessionState`: `open` (no finish, last Set or start < 4 h ago), `stale` (no finish, ≥ 4 h since the last Set, or since the start if there are no Sets), and `finished`. Activity means only the `SessionStarted` time and Set `loggedAt`. A `stale` Session with ≥1 Set counts toward its Week, Streak and Mood exactly like a finished one, on every device, before anyone answers. `SessionFinished` is written only by the User's finish or answer, or silently for a stale zero-Set Session. `finishedAt` = last Set `loggedAt`, or `startedAt` for zero Sets. Starting a new Session while another one is `open` or `stale` first resolves the old one. Sessions open concurrently on two devices are allowed, and both count."

---

## MEDIUM

### M1. Freezing covers Level only. Weekly Goal, Mood and the XP shown still float.
- **Units:** *Dashboard* (FR-18, FR-19) vs *Progress / history edit* (FR-20).
- **Divergence:** AD-4 freezes `loggedSetCount` "for Level". If the User deletes every Set of a past Session, the Dashboard unit, which counts live Sets, drops that Week to a rest Week and can break a Streak. The Progress unit uses the frozen count. Adding Sets later to a zero-Set Session: does it now count? Does it give a Level?
- **Close by tightening AD-4:** "Every 'counts as trained' decision (Level, Weekly Goal, Streak, Mood, rotation) uses the frozen `SessionFinished.loggedSetCount ≥ 1`, or for a stale Session the live count (AD-19). The displayed Session XP is the frozen `xpTotal`. Set edits change only charts, prefill and the nudge."

### M2. LWW on device clocks, per whole record.
- **Units:** *Plan editing on a phone* vs *Plan editing on a laptop*. The same applies to `Settings`.
- **Divergence:** A device with its clock 1 day fast wins every conflict for a day. A device whose clock was reset loses every edit silently. "Per whole record" on a `Workout` that embeds its exercise list means that changing a planned Set count on one device and reordering on another loses one of the edits. One unit models `WORKOUT_EXERCISE` as separate records, as the ER diagram shows, with `position` integers. Another embeds an array. The two are incompatible for reorder.
- **Close by tightening AD-3:** "`updatedAt` = max(device now, the record's current `updatedAt` + 1 ms), a hybrid clock, so a later local edit always wins over an earlier one it has seen. `Workout` is one record with an embedded ordered `exercises[]`. `WORKOUT_EXERCISE` is not a separate table. `Settings` is split into independent singleton records per concern (effort, a11y/motion, notifications, `activeSplitId`) so unrelated edits don't collide."

### M3. Goal history: same-Week edits, what a "goal" contains, and the anchor for sign-up.
- **Units:** *Onboarding* (FR-5) vs *Change goals in Plan* (FR-2) vs *Mood* (FR-19: "never sad before the first full Week after sign-up").
- **Divergence:** Two GoalChanges with the same `effectiveFromWeek`, from two devices or from re-running onboarding, are both appended events. One unit picks the latest by `updatedAt`, another the one with the highest id. One unit puts only `weeklyGoal` in the fact. Another puts the whole goal bundle (experience, objective, focus, Equipment). Equipment then has no defined home. "Sign-up" means the local profile creation in one unit and server account creation in another. These can be weeks apart.
- **Close by tightening AD-6:** "`GoalChange` holds the full goal bundle `{ experience, objective, focusBodyParts[], weeklyGoal, equipmentIds[]|null }`. For a Week, the effective goal is the event with the greatest `effectiveFromWeek` ≤ that Week, then the greatest `createdAt`, ties broken by `deviceId`. The first GoalChange (onboarding) has `effectiveFromWeek` = its own Week. Its `localDate` is the sign-up anchor for FR-19."

### M4. Week keys and the "current Week" when time zones change.
- **Units:** *Dashboard current Week* vs *Streak calendar* vs *GoalChange.effectiveFromWeek*.
- **Divergence:** AD-5 fixes a Session's Week but not how "now", "the previous calendar Week" (Mood) or `effectiveFromWeek` are computed. One unit uses the device's current time zone, another the profile time zone. The format of `effectiveFromWeek` is also unstated: ISO week string or the date of Monday.
- **Close by tightening AD-5:** "Weeks are identified by ISO week `YYYY-Www`, computed only by `rules/weekOf(localDate)`. The current Week = `weekOf(today in the device's current time zone)`. Each event stores `localDate` + time zone at write time. All Week comparisons use these keys."

### M5. Who decides whether to show the progression nudge, and from which data?
- **Units:** *Logging sheet* (FR-23 prefill) vs *Gym Room station* (variation chosen per FR-10).
- **Divergence:** The nudge step depends on Equipment. One unit uses `content` Exercise→Equipment. The other uses the WorkoutExercise machine or variation override. Which Sets go into "the heaviest in each Week" is also open: deleted Sets, Sets from stale Sessions, Sets logged on another scale. "Once per Exercise per Session" can be enforced by in-memory UI state, which is lost when the app reloads, or by the presence of a `NudgeAnswer` event.
- **Close with an AD-2 addendum:** "`rules/nudge` takes the Session snapshot's `equipmentId`, non-tombstoned Sets grouped by `weekOf(Session.localStartDate)`, and `NudgeAnswer` events. A nudge counts as shown once a `NudgeAnswer` exists for (sessionId, exerciseId). The answer is written when the first Set of that Exercise is logged."

### M6. Concurrent results from AI and from the rules for Split options.
- **Units:** *Onboarding / Change goals* (FR-8) vs *backend `ai`* (AD-9).
- **Divergence:** The rule options are shown at once, and the AI options arrive a few seconds later. One unit replaces the list in place, and the User may already have tapped. Another persists whatever was tapped. What does `SplitChosen` store: the template id plus adaptation ids, or expanded Workouts? If it stores only ids, a device without the same content version expands them differently.
- **Close with an AD-9 addendum:** "Options are an immutable set, shown once. An AI response that arrives after the options are rendered is dropped. Choosing an option materialises concrete `Workout` records (exercise ids and Set counts). `SplitChosen` stores `templateId` + `adaptationIds` for provenance only, and nothing re-expands it."

### M7. The backend needs the User's time zone, but only the clients hold it.
- **Units:** *backend `push` cron* (AD-13, "Monday 08:00 in each User's time zone") vs *Settings*.
- **Divergence:** The server "never computes game state" and stores records as received. The push team reads the time zone from the latest synced Session. The settings team stores it on the push subscription. A User who never trains gets a greeting at 08:00 UTC.
- **Close with an AD-13 addendum:** "The push subscription record carries the IANA time zone, updated whenever the app opens. The cron reads only that."

---

## LOW

### L1. Effort scale per Set
FR-16 keeps each Set's scale, but the spine doesn't say the Set stores it. One unit stores a numeric value only and interprets it with the current Settings, so FR-23 suppression reads old Sets wrongly. **Fix (Conventions):** "Set stores `effort: { scale, value } | null`."

### L2. Retired content ids
AD-10 lets ids be retired, but not what happens to Workouts or snapshots that reference them. **Fix (AD-10):** "Retired ids stay resolvable in the bundle, marked `retired: true`. They are hidden from pickers, never removed."

### L3. Prefill source across variations
"Last Set of that Exercise" (FR-15) is keyed by `exerciseId` in one unit and by `(exerciseId, equipmentId)` in another. **Fix:** "Prefill and nudge key on `exerciseId` + `equipmentId` from the snapshot."

### L4. Finish-question answers (FR-14) are not listed as facts
"How it felt" and "energy" answers are missing from AD-1's fact list and the ER diagram. One unit puts them on `SessionFinished`, which is frozen, and another uses a separate mutable record. **Fix:** list `SessionFeedback` as an immutable event in AD-15.
