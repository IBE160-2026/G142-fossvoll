---
title: "PRD: RepRoute"
status: final
created: 2026-11-20
updated: 2026-12-15
---

# PRD: RepRoute
*Working title (formerly "Your Gym"). Name availability in the app stores and as a trademark has not been checked.*

## 0. Document Purpose

This PRD defines what RepRoute must do for the IBE160 school prototype, and is written so the product can be launched later without a rewrite. It builds on the product brief (`.docs/planning-artifacts/briefs/brief-Your Gym-2026-10-18/brief.md`) and the market research in `.docs/planning-artifacts/research/`; it does not repeat their reasoning. Where this PRD differs from the brief, this PRD wins (see Open Questions). Terms defined in §3 are used exactly as defined throughout. Requirements are grouped by feature with globally numbered FRs. FR IDs are stable: FR-23 to FR-28 were added on 2026-12-04 and sit in their feature sections out of numeric order, because the UX spines already reference every FR by number. Inferred details carry `[ASSUMPTION]` tags and are indexed in §9.

How the product looks and behaves screen by screen lives in the UX spines (`.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md` and `EXPERIENCE.md`). This PRD states the capabilities and rules; the spines own layout, copy, motion and accessibility detail.

## 1. Vision

RepRoute turns a gym workout into a short game level. Each Workout is a **Gym Room**: a cozy pixel-art room with the machines laid out in the order of the Workout, an entrance door at one end and the **Garderobe** (the finish line) at the other. The User's **Avatar**, called **Buddy** in the app, walks from machine to machine. At each machine the User logs Sets in a tap or two, then moves on. Walking into the Garderobe ends the Session with one celebration: XP, a new Level, a few questions about how it went, and a stronger-looking Buddy.

It is built for beginners and for people who have never used a workout tracker. The User creates Buddy, sets a goal, and RepRoute offers workout Splits that fit that goal and the User's real life. Between Workouts Buddy lives on the **Dashboard**, happy when the User is on track, gently sad after a missed Week. The point is a reason to come back that feels good, not like homework.

The game feel is what makes RepRoute different, and it must never get in the way of fast logging.

## 2. Target User

### 2.1 Jobs To Be Done
- When I'm new to the gym and don't know where to start, I want a plan that fits my goal and my life, so I can walk in knowing what to do.
- When I'm at a machine, I want to log my set in seconds, so tracking doesn't interrupt my workout.
- When I've never kept a training log, I want tracking to feel fun, so I actually keep doing it.
- When I've been lifting the same weight for a while, I want a gentle nudge to go up, so I keep getting stronger without guessing.
- When life gets busy, I want the app to be forgiving and help me restart, so one bad week doesn't end my progress.

### 2.2 Non-Users (v1)
Experienced lifters who are happy with Hevy or Strong. When needs conflict, beginners' needs win.

### 2.3 Key User Journeys

- **UJ-1. John's first Session.**
  - **Persona + context:** John, 18, new to the gym, no tracker experience.
  - **Entry state:** First launch, no account. Onboarding works with or without signal.
  - **Path:**
    1. John creates an account with email and password.
    2. He meets Buddy, picks gender (which sets the hair presets offered first), body color, hairstyle and face, and tells Buddy his name.
    3. He sets his Training experience, Objective, focus body parts and Weekly Goal, and checks off the Equipment his gym has.
    4. Buddy asks Reality Check questions (job, busy weekends, kids, school).
    5. Buddy "thinks" and presents several Split options. John picks one and can add or remove Exercises.
    6. He taps "Start a workout"; the Gym Room opens with Buddy at the door.
    7. He walks Buddy to the first Machine Station (joystick or tap).
    8. He logs a Set in one tap from prefilled values; Buddy lifts and cheers, and XP fills the bar.
    9. He walks on, in any order, skipping where needed, and returns to a shared station for a second Exercise on the same Equipment.
  - **Climax:** Buddy walks into the Garderobe. One combined celebration: Session finished, Level +1, XP total.
  - **Resolution:** Two quick questions about how the Workout felt, Buddy's kind feedback, then back to the Dashboard.
  - **Edge cases:**
    - A machine is taken: John walks to another station first and comes back later.
    - He walks into the Garderobe without logging anything: a kind line, no XP, no Level.
    - He closes the app at the gym: if he reopens it within 4 hours, he returns to the same station; after that the Session has auto-closed and Buddy asks whether to continue or save.

- **UJ-2. John comes back.**
  - **Persona + context:** John, Week 2 or 3, has used the app a few times.
  - **Entry state:** Logged in, opens the app.
  - **Path:** John lands on the Dashboard and sees Buddy with Level and XP bar, his Weekly Goal status, the Streak calendar for the last four Weeks, and "Start a workout" with the next Workout named.
  - **Climax:** If he has trained, Buddy is happy and says something encouraging. If he missed a whole Week, Buddy sits a little sad and says he missed John.
  - **Resolution:** John taps "Start a workout" (or picks another Workout first) and continues into UJ-1 from the Gym Room. Buddy is happy again as soon as the Session is saved.
  - **Edge case:** Life changes (new job, exams). John opens "Change goals", steps through his prefilled goal answers, and Buddy offers new Split options.

- **UJ-3. Streak milestone.**
  - **Persona + context:** John, Week 4, Thursday evening, finishing his third Session of the Week.
  - **Path:** The finish screen says his Weekly Goal is met; on the Dashboard the Week fills with a star and the streak line reads "4 weeks in a row".
  - **Climax:** Buddy cheers with a milestone line (every 4 Weeks). No push, no extra reward.
  - **Edge case:** The next Week ends empty. No "streak broken" message; the Dashboard shows his best Streak and that the next Session starts a new one.

- **UJ-4. First progression nudge.**
  - **Persona + context:** John, Week 3, at the gym. He has squatted 60 kg as his heaviest Set two Weeks in a row.
  - **Path:** Buddy arrives at the squat rack with a "!"; the logging sheet is prefilled at 62.5 kg and Buddy asks whether he's ready to try it. Keeping 60 kg is one tap away.
  - **Climax:** John logs 62.5 kg; Buddy cheers. Either choice gives the same XP and the same warm reaction.
  - **Resolution:** Days later the squat line in Progress steps up.

- **UJ-5. Progress check on the sofa.**
  - **Persona + context:** John, Sunday evening at home.
  - **Path:** From the Dashboard he opens Progress, sees his Level, Sessions per Week and the squat chart, switches to bench press, and fixes a mistyped Set in a past Session.
  - **Climax:** The chart shows "+10 kg in 6 weeks".

Building a Workout by hand (FR-10) and logging without signal in the gym (FR-21) are covered as requirements, not separate journeys.

## 3. Glossary

- **User** — A person with a RepRoute account.
- **Training experience** — How much the User has trained before (for example "brand new"). Set in onboarding; not related to Level.
- **Avatar** — The User's cozy, rounded character, called **Buddy** in the UI. Same body and name for every User; customized at sign-up. Walks the Gym Room, reacts to logged Sets, shows Mood on the Dashboard. One per User.
- **Objective** — What the User wants to achieve: stronger, lose weight, or build muscle.
- **Weekly Goal** — The number of Sessions per Week the User aims for.
- **Reality Check** — Buddy's questions about the User's real life (job, busy weekends, kids, school) used to judge whether the Weekly Goal is realistic.
- **Split** — A weekly plan of Workouts (for example push/pull/legs or full body) built from a fixed template and adapted to Objective, focus body parts, Weekly Goal and Equipment. Its Workouts run in a rotation.
- **Workout** — A named list of Exercises in order, each with a **planned Set count**, either from a Split or built by the User.
- **Plan** — Where the User sees and edits the current Split, its Workouts and the User's own Workouts (UI: "Plan").
- **Exercise** — One movement in the Exercise library. Each Exercise uses one Equipment type. In a Session an Exercise is **done** once it has at least one logged Set; otherwise it is **skipped**.
- **Equipment** — The machines and free-weight gear a gym has. The User may check off what their gym has; this limits which Exercises are offered.
- **Week** — Monday to Sunday.
- **Gym Room** — The room generated from a Workout when a Session starts: Machine Stations in Workout order between the entrance door and the Garderobe (layout rules in FR-12). UI: "treningsrommet".
- **Machine Station** — One Equipment type in the Gym Room. All Exercises of a Workout that use that Equipment type share one station (FR-12).
- **Garderobe** — The finish line at the far end of the Gym Room, opposite the door.
- **Set** — One logged round of an Exercise: reps, weight in kg and an optional Effort rating.
- **Effort** — How hard a Set felt, on the scale the User picks: RPE, Light/medium/heavy, or 1–10. Optional per Set.
- **How-To** — A short animation showing correct form for an Exercise, opened from a "?" while logging. Only some Exercises have one.
- **Session** — One played-through Workout, from start to the Garderobe (or auto-close). A Session with zero logged Sets is a **zero-Set Session**; it never counts toward the Weekly Goal, Streak or Mood.
- **XP / Level** — Points earned per logged Set plus a finish bonus, and the Level they lead to. Rules in FR-26.
- **Progression nudge** — Buddy's suggestion to step up the weight on an Exercise that has stalled.
- **Streak** — The number of Weeks in a row in which the Weekly Goal was met.
- **Dashboard** — The home screen (UI: "Hjem"); contents in FR-18.
- **Progress** — The User's Level, history and charts (UI: "Fremgang").
- **Settings** — Account, privacy, Effort scale, sound, vibration, animations and notifications (UI: "Innstillinger").
- **Mood** — Buddy's happy or sad state, driven by whether the User saved a Session with at least one logged Set in the previous calendar Week (FR-19).

## 4. Features

### 4.1 Account and Onboarding
**Description:** A new User signs up and is led straight into creating Buddy and setting goals. Realizes UJ-1.

#### FR-1: Create an account
A visitor can create an account with email and password and sign in.

**Consequences (testable):**
- A User can sign in again on another device and see the same Buddy and history.
- Onboarding resumes where it stopped if the User leaves midway.
- The whole onboarding works offline, including the Reality Check (FR-6) and Split options (FR-8). The details are kept on the device, except the password, which is never stored there. When the connection returns, Buddy asks the User to type the password once more, and the account is created on the server. Signing in to an existing account needs a connection.
- If creating the account fails when the connection returns (for example because the email is already taken), no local data is lost and the User is asked to fix it. `[ASSUMPTION; handling decided in architecture, see §8.]`
- Password managers and paste always work in the login fields.

**Out of Scope:** Magic link or one-time-code login (later). Google/Apple sign-in.

#### FR-2: Update goals later
A User can change Training experience, Objective, focus body parts, Weekly Goal and Equipment at any time from Plan, and ask Buddy for a new plan. Realizes UJ-2.

**Consequences (testable):**
- "Change goals" reuses the onboarding goal steps (goals, Equipment, Reality Check, Split choice), prefilled with the current answers.
- Changing goals does not delete logged history. A new Weekly Goal applies from the current Week; past Weeks keep the Weekly Goal that applied then.
- A new plan is offered as new Split options; the current Split stays until the User picks one.

### 4.2 Avatar
**Description:** The User builds a personal Buddy with a few tweaks. Buddy is the User's companion in the Gym Room and on the Dashboard.

#### FR-3: Create and customize the Avatar
A User can choose gender, body color, hairstyle and facial features for Buddy, and tell Buddy what to call them.

**Consequences (testable):**
- Buddy's body and name are the same for every User. The gender choice only changes which hair presets are offered first.
- The chosen look appears identically on the Dashboard and in the Gym Room.
- The User can change the look later.

The look must be original, cozy, rounded and lovable, and not copied from existing characters. Keep the launch set of cosmetic options small: art cost grows with options × views × poses.

**Out of Scope:** Clothes and other cosmetics (Premium, after launch).

#### FR-4: Avatar reacts to logged Sets
Buddy plays a short animation each time a Set is logged and a longer one at the Garderobe.

**Consequences (testable):**
- The animation never delays or blocks the next tap (see NFR-1).
- After a Session with at least one logged Set, Buddy shows a temporary strength effect from the Garderobe through the finish screen. On the Dashboard the base shape is unchanged, and no Mood or Session result ever changes the body shape as punishment.

### 4.3 Goals and Reality Check
**Description:** The User states what they want. Buddy then checks it against their real life, so the plan is something they can keep. Realizes UJ-1.

#### FR-5: Set goals
A User can set Training experience, Objective, focus body parts and Weekly Goal.

**Consequences (testable):**
- All four inputs are required before Split options are shown.

#### FR-6: Reality Check
Buddy asks the User about job, busy weekends, kids and school, and uses the answers to confirm or adjust the Weekly Goal.

**Consequences (testable):**
- If the answers conflict with the Weekly Goal, Buddy suggests a lower number and the User can accept or keep their own. Whether they conflict is decided by rules `[ASSUMPTION: rule details decided in architecture]`.
- The Reality Check works offline with fixed questions and the rule-based check. With a connection, AI may add personal wording (FR-8).
- Buddy's messages come from a reviewed set of supportive texts, and none blames the User.

### 4.4 Equipment
#### FR-7: Check off available Equipment
A User can optionally check off the Equipment their gym has.

**Consequences (testable):**
- If the User checks off Equipment, Split options only use Exercises that can be done with it.
- If the User skips this step, Split options use the full Exercise library.

### 4.5 Workout Builder and Split Options
**Description:** The User gets several Split options built from fixed templates and adapted to their goals, or builds a Workout from scratch. Workouts are managed in Plan. Realizes UJ-1, UJ-2.

#### FR-8: Offer several Split options
After onboarding, Buddy presents several Split options for the User to choose between. `[ASSUMPTION: 2–3 options.]`

**Consequences (testable):**
- Every option is built from a fixed template and respects Objective, focus body parts, Weekly Goal and Equipment.
- Each template sets a planned Set count for every Exercise.
- Onboarding ends with a choice: "Start a workout" (the first Workout of the chosen Split) or go to the Dashboard.
- Buddy shows a short "thinking" state before the options appear.
- Split options are always produced, with or without a connection: templates are chosen by rules `[ASSUMPTION]`.
- AI is an optional layer that needs a connection, used for the Reality Check and personalized wording. The exact AI role is decided in architecture.

#### FR-9: Edit a Split
A User can add, remove and reorder Exercises in any Workout of a chosen Split, and change each Exercise's planned Set count.

**Consequences (testable):**
- Removing an Exercise asks for confirmation in place.
- Plan has no way to start a Session (see FR-18 for where Sessions start).

#### FR-10: Build a Workout by hand
A User can build their own Workout from the Exercise library, without AI help.

**Consequences (testable):**
- The library is searchable and filterable by body part.
- For an Exercise the User can choose which machine or variation to use. `[ASSUMPTION: from a standard machine library, as in the brief.]`
- Each added Exercise gets a planned Set count of 3, which the User can change.
- A saved Workout can be started from the Dashboard by picking it instead of the next Split Workout (FR-18).

#### FR-11: Exercise library
The app includes an Exercise library larger than the How-To set. `[ASSUMPTION: about 30–40 Exercises for the prototype.]`

**Consequences (testable):**
- Every Exercise has an Equipment type, which decides its Machine Station in the Gym Room (FR-12).

**Notes:** Decided in Story 3.5 (2026-12-13, see §8 Q1): 38 Exercises, each with a weight type and one Equipment type; the full Exercise-to-Equipment mapping is in `content/`.

### 4.6 Gym Room
**Description:** A started Workout becomes a room. Buddy walks it, station by station, to the Garderobe. Realizes UJ-1.

#### FR-12: Generate the Gym Room
Starting a Session generates a Gym Room with one Machine Station per Equipment type the Workout uses. The stations stand between the entrance door and the Garderobe, ordered by where each type's first Exercise falls in the Workout.

**Consequences (testable):**
- Exercises on the same Equipment type share one Machine Station, so each Equipment type appears once, even when the gym has several such machines. Example: a six-Exercise full-body Workout where squat and shoulder press both use the squat rack has five stations.
- Each Machine Station shows its current or next Exercise name; Exercise counts ("Exercise 3 of 6") still count Exercises, not stations.
- Buddy starts at the door, with a marker pointing at the station of the first Exercise.
- Each Equipment type has one station drawing; Equipment without a drawing uses a generic one.
- When the stations don't fit on the screen, the room is wider than the screen and the view follows Buddy.

#### FR-13: Move the Avatar
A User can move Buddy to any Machine Station in any order, skip any station, and return to a station visited earlier.

**Consequences (testable):**
- On touch screens Buddy moves with an on-screen joystick or by tapping a station; on desktop by clicking. Dragging the sprite with a finger is not required.
- The whole room can also be operated by keyboard and screen reader (see the UX spine).
- Skipped Exercises are recorded as skipped, not as failures.

#### FR-25: Mini-map
The Gym Room shows a small progress strip with one square per Exercise, marking which are done and which is next.

**Consequences (testable):**
- Tapping a square sends Buddy toward that Exercise's station.
- Each square is at least 44 px and marks done and next with icons, not color alone.

#### FR-14: Finish a Session
The User finishes by walking Buddy into the Garderobe, after all Exercises or earlier when they choose to stop.

**Consequences (testable):**
- Stopping early with Exercises left asks for confirmation; the Session is saved, counts toward the Weekly Goal and still gives the Level-up (FR-26).
- Finishing with zero logged Sets asks for confirmation, then returns to the Dashboard with a kind line from Buddy. No XP, no Level, no celebration, no shaming. The Session stays in history marked "no Sets", does not count toward the Weekly Goal or Mood, and does not advance the Split rotation.
- Otherwise Buddy plays a finish animation (skippable with a tap) and the finish screen shows one combined celebration: Session finished, Level-up, XP total, logged Set count and Weekly Goal status.
- Buddy asks two short, skippable questions: how the Workout felt (light / about right / hard) and energy (low / OK / high), and gives a short piece of kind feedback based on the answers.
- Only one Session can be open at a time.
- **Stale Session:** a Session with no activity for 4 hours is closed and saved automatically, and counts toward the Week it started in.
  - Reopening within 4 hours returns to the same station without asking.
  - After 4 hours, the next time the app opens, Buddy asks whether to continue it (back to the same station) or finish and save (the normal finish above).
  - A stale zero-Set Session closes silently as a zero-Set finish.

### 4.7 XP and Level
#### FR-26: Earn XP and Levels
A User earns XP for each logged Set and a finish bonus at the Garderobe. One finished Session with at least one logged Set gives exactly one Level.

**Consequences (testable):**
- Each logged Set gives +15 XP and steps the XP bar up during the Session.
- The bar is sized per Workout: the sum of planned Set counts × 15, plus a finish bonus of 50. Before the Garderobe the fill stops at the total minus the bonus.
- Reaching the Garderobe adds the bonus and always fills the bar, so skipped Exercises or stopping early never block the Level-up.
- The Session's XP total is logged Sets × 15 + 50, extra Sets included. Examples for 6 Exercises × 3 planned Sets: all 18 Sets → 320 XP; 20 Sets → 350 XP; stop after 5 Sets → 125 XP. Each gives exactly one Level.
- XP and Level are never taken away: not for skips, edits, deletes, keeping the weight after a nudge, or a missed Week.
- A new User starts at Level 1. Between Sessions the bar is empty and the Dashboard shows the current Level.

### 4.8 Set Logging
**Description:** The core loop. It must be quicker than the spreadsheet-style trackers it competes with. Realizes UJ-1.

#### FR-15: Log a Set
A User can log a Set with reps, weight in kg and an optional Effort rating.

**Consequences (testable):**
- Weight and reps are prefilled from the last Set or the last Session of that Exercise, and easy to raise or lower.
- Accepting the prefilled values takes one tap; logging never requires an Effort rating.
- The logging sheet opens on its own when Buddy reaches a station.
- The User can edit or delete a logged Set, during the Session and later from history.

#### FR-16: Choose the Effort scale
A User can choose the Effort scale in Settings (RPE, Light/medium/heavy or 1–10) and switch it later.

**Consequences (testable):**
- Switching scale does not change Sets already logged; each keeps the scale it was logged with.

**Notes:**
- The default scale is open (§8).
- The list view (a plain, non-game way to log) is not in the prototype, but the design must not exclude adding it: the logging sheet is self-contained so a list can reuse it.

#### FR-23: Progression nudge
When a User has lifted the same heaviest weight on an Exercise in two consecutive calendar Weeks, Buddy suggests stepping up at the first Set of that Exercise in the next Session. Realizes UJ-4.

**Consequences (testable):**
- The heaviest Set of the Exercise in each Week decides.
- The step depends on Equipment: +2.5 kg for barbell, machine and cable; +1 kg for dumbbell. Exercises without a weight never get a nudge.
- The weight is prefilled with the stepped-up value, and keeping the old weight is one tap. Both choices give the same XP and the same warm reaction.
- The nudge is suppressed when the heaviest Set of the last Session was rated very hard on the User's Effort scale. Sets without an Effort rating never suppress it. `[ASSUMPTION: "very hard" thresholds as drafted in the UX spine; see §8.]`
- The nudge appears at most once per Exercise per Session. After "keep", the nudge may come back in the next Session if the rule still holds.
- Nudge messages come from a reviewed set and contain no medical advice.

### 4.9 How-To
#### FR-17: Open a How-To
A User can tap a small "?" while logging an Exercise to see its How-To animation.

**Consequences (testable):**
- The "?" is subtle and the How-To is never shown automatically.
- Opening it never blocks logging, and the values already entered are kept.
- Exercises without a How-To show no broken or empty animation `[ASSUMPTION: "?" hidden or shows "coming soon"]`.
- How-To content shows a short form-safety disclaimer.

**Notes:** The prototype has How-To animations for one example full-body Workout: barbell bench press, barbell squat, barbell shoulder press, dumbbell biceps curl, lat pulldown (machine) and cable triceps pushdown.

### 4.10 Dashboard, Mood and Progress
**Description:** The home screen, Buddy's Mood and the Progress view. Realizes UJ-2, UJ-3, UJ-5.

#### FR-18: Dashboard
A User sees Buddy with Level and XP bar, Weekly Goal status, a Streak calendar, "Start a workout" and a link to Progress.

**Consequences (testable):**
- "Start a workout" starts the next Workout in the Split rotation and names it. A "Switch" link lets the User pick another Workout from the Split or their own Workouts for this Session only; the rotation stays.
- A Session starts only through "Start a workout", which appears on the Dashboard, at the end of onboarding (FR-8) and in the empty Progress state (FR-20). Plan never starts a Session.
- The Streak calendar shows the last four Weeks. A Week counts as met when the Sessions with at least one logged Set reach that Week's Weekly Goal; extra Sessions count toward it (for example 4 of 3). A Week without such a Session (including a Week with only zero-Set Sessions) shows as a rest Week, never as a failure.
- The Dashboard shows the current Streak and best Streak. When a Streak ends there is no "streak broken" message.
- Every 4 Weeks of Streak (4, 8, 12 …) Buddy celebrates with a milestone line. No other reward.
- On a phone (375 × 812), "Start a workout" is visible without scrolling.

#### FR-19: Avatar Mood
Buddy is happy and encouraging when the User has trained, and a little sad with a supportive message only after a whole calendar Week (Monday to Sunday) without a Session with at least one logged Set.

**Consequences (testable):**
- Missing one or two planned Sessions does not make Buddy sad.
- Buddy is never sad before the User's first full Week after sign-up has ended.
- Buddy returns to happy as soon as the User saves a Session with at least one logged Set.
- Mood shows only in Buddy (pose, eyes, a small emote). The room never changes with Mood.
- Messages never shame. They encourage.

#### FR-20: Progress view
A User can see their Level, history, Sessions per Week and weights lifted over time per Exercise.

**Consequences (testable):**
- Opening a past Session shows its Sets, which the User can edit or delete. Edits never lower the Level (FR-26).
- Every chart has a text summary and a table view.
- Before the first Session, Progress shows an empty state with "Start a workout".

### 4.11 Offline
#### FR-21: Log without a connection
A User can complete onboarding, start a Workout, log, edit and delete Sets, and finish a Session with XP and Level offline. The data syncs when the connection returns.

**Consequences (testable):**
- No logged Set is lost when the connection drops or the app is closed.
- The Dashboard, Mood, Streak, Plan editing, Progress, How-To, Buddy's look and room colors all work from local data.
- Signing in to an existing account and syncing to other devices need a connection.
- AI features show a clear "needs connection" state instead of failing silently; Split options fall back to rule-based templates.
- Offline is shown by a small indicator, never by a blocking banner.

**Notes:** `[NOTE FOR PM]` How conflicting offline edits from two devices are merged is open (§8).

### 4.12 Room Customization
#### FR-24: Customize the room
A User can recolor the walls and floor of the rooms, and see Premium patterns and furniture as a mock-up.

**Consequences (testable):**
- The change applies to both the Dashboard room and the Gym Room. App menus and buttons keep their colors.
- Plain wall and floor colors are free and chosen independently.
- Patterned walls and floors and furniture (sofa, chair, TV) are marked Premium and open the Premium mock-up (FR-22).
- A live preview shows Buddy in the room, and a color is saved as soon as it is tapped.

### 4.13 Notifications and Settings
#### FR-27: Weekly greeting
A User can opt in to one positive message from Buddy at the start of each Week.

**Consequences (testable):**
- Buddy asks once, after the first finished Session. The greeting can be turned on or off in Settings.
- At most one message per Week, Monday 08:00 local time, from a reviewed rotating set.
- The message is the same whether the last Week was full or empty. There are no reminder, missed-workout, streak-at-risk or badge notifications.

#### FR-28: Sound, vibration and animation settings
A User can turn sound effects, vibration and animations on or off in Settings.

**Consequences (testable):**
- Sound and vibration are on by default, each with its own switch.
- Animations default to the device's reduced-motion setting.
- Sound never plays before the User's first tap in a visit.
- Vibration is offered only where the browser supports it. On iPhone (Safari has no Vibration API) the switch is hidden, and nothing else replaces it. Decided 2026-12-15 after a haptic fallback was tried and removed.

### 4.14 Premium (mock-up only)
#### FR-22: Show Premium as a mock-up
The app shows Premium (AI-built Workouts, Avatar clothes, patterned room designs and furniture) as a non-functional mock-up. No payment.

**Notes:** After launch, AI-built Workouts become Premium. Cosmetics are Premium. Logging, the Gym Room, Buddy, plain room colors, XP and Progress stay free.

## Cross-Cutting Requirements (NFRs)

- **NFR-1 Speed:** The game never slows logging. Animations are non-blocking, and a tap during an animation is accepted and acted on within 100 ms. `[ASSUMPTION: 100 ms.]`
- **NFR-2 Platform:** Responsive web app, mobile-first, usable on tablet and desktop. `[ASSUMPTION: installable PWA is a likely route, decided in architecture.]`
- **NFR-3 Offline:** See FR-21.
- **NFR-4 Content safety:** Form guidance is checked against a trusted source once, not generated fresh, and carries a disclaimer. Buddy's messages, including progression nudges, come from reviewed sets.
- **NFR-5 Privacy:** The app holds health-related data (weights, goals, history). The prototype needs only a short privacy note. Before launch, age limits (including under-18 Users) and GDPR need a decision.
- **NFR-6 Tone:** Cozy and encouraging. Buddy's text never judges.
- **NFR-7 Language:** The UI is Norwegian bokmål only. All copy, including the reviewed message sets, is written and reviewed in bokmål, and the chosen fonts must render æ, ø and å.
- **NFR-8 Accessibility:** Every screen, the Gym Room included, works by keyboard and screen reader, at 320 px width and at 200% text size. Details in the UX spine.

## 5. Non-Goals (Explicit)
- Not a tool for experienced lifters who want a spreadsheet-style tracker.
- Not a personal trainer or injury-rehab tool. No medical advice, including in progression nudges.
- Not a social network in v1. No leaderboards.
- Never shames the User: no guilt or pressure notifications, no red failure marks, and Buddy's body never changes as punishment.

## 6. MVP Scope

### 6.1 In Scope
- Account, Buddy creation, goals with Reality Check, Equipment check-off, offline onboarding.
- Split options from templates, editing, and building a Workout by hand.
- Exercise library, with How-To animations for one example Workout.
- Gym Room with shared stations, mini-map, Set logging, progression nudge, finish flow, XP and Level.
- Dashboard with Mood, Weekly Goal status, Streak calendar and Progress.
- Room colors, weekly greeting, sound/vibration/animation settings.
- Offline logging with sync.
- Responsive web app, mobile-first, working on tablet and desktop.
- Premium as a mock-up.

### 6.2 Out of Scope for MVP
- Real Premium payments, cosmetics and AI as a paid feature.
- Social features: friends and sharing Workouts (the project owner's main idea for after launch).
- Selling to gyms, camera-based form checking, native app-store apps, sensors.
- A plain list view for logging (kept possible, not built).
- Magic link, one-time code and Google/Apple login.
- Dark mode and other UI themes.
- Buddy raising the Weekly Goal as the User keeps it (from the brief). `[NOTE FOR PM]` Revisit after the prototype.

## 7. Success Metrics

**School prototype (primary)**
- **SM-1:** A first-time tester creates Buddy with at least four customized features without help. Validates FR-3.
- **SM-2:** A first-time tester ends up with a Workout, either by choosing a Split option or building one by hand, without help. Validates FR-8, FR-9, FR-10.
- **SM-3:** A first-time tester walks a Gym Room of at least three Exercises, logs a Set at each, and reaches the Garderobe, with no data lost. Validates FR-12, FR-13, FR-14, FR-15.
- **SM-4:** In a test with seeded data, the Dashboard shows the correct Mood, Weekly Goal status and Streak calendar for a Week with Sessions, a Week with only a zero-Set Session, and a Week without. Validates FR-18, FR-19.
- **SM-8:** In a test with seeded data (6 Exercises × 3 planned Sets), the XP total and Level match FR-26: all 18 Sets → 320 XP, 20 Sets → 350 XP, stop after 5 Sets → 125 XP, each +1 Level; a zero-Set Session → 0 XP, no Level. Validates FR-14, FR-26.
- **SM-9:** A first-time tester logs a prefilled Set with one tap and can log the next Set straight away, without waiting for an animation. Validates FR-15, NFR-1.

**Launch (secondary, `[ASSUMPTION]`: carried from the brief, not yet confirmed by the project owner)**
- **SM-5:** 30-day retention well above the category's 3–4%.
- **SM-6:** Most Users keep their Weekly Goal in most Weeks.
- **SM-7:** Logging a Set takes a few seconds and never waits for the game. Validates FR-15, NFR-1.

**Counter-metrics (do not optimize)**
- **SM-C1:** Returns driven by guilt. Do not push retention with sadness or notification pressure. Counterbalances SM-5.
- **SM-C2:** Session time. Do not make Sessions longer for the game's sake. Counterbalances SM-3.

## 8. Open Questions
1. **Resolved for the prototype (Story 3.5, 2026-12-13):** the library holds 38 Exercises, drafted by the assistant from standard gym knowledge and approved by the project owner in `spec-3-5-full-exercise-library-content.md`. Each has a weight type (barbell, dumbbell, machine, cable, bodyweight) and one of 11 Equipment types; the six new Equipment types use the generic "Apparat" station sprite. Still open: station drawings for those six, and checking Exercise form against a trusted source (the six How-To Exercises are decided, FR-17).
2. Name check: is RepRoute free in the app stores and as a trademark?
3. *Resolved 2026-12-04:* the Dashboard's options beyond "Start a workout" are "Switch" (pick another Workout) and the link to Progress (FR-18).
4. What does AI do, exactly, in the prototype, given that Splits come from templates? (Reality Check conversation, choosing and adapting templates.)
5. Under-18 Users and GDPR before launch.
6. Launch metrics and the social system are not defined yet.
7. The brief needs updating: Mood rule (now a whole Week missed), Split options, offline logging, Effort scales, and the UX changes carried into this PRD on 2026-12-04.
8. *Resolved 2026-12-04:* XP per Set, finish bonus and Level rule (FR-26).
9. Launch targets for SM-5 and SM-6 have no numbers yet.
10. "Very hard" thresholds that suppress the progression nudge on each Effort scale (FR-23). Drafted in the UX spine: RPE ≥ 9.5, 9–10 on the 1–10 scale, "heavy" on Light/medium/heavy.
11. Push notifications in a web app on iOS need the app installed to the home screen. Architecture decides how FR-27 is delivered.
12. Sync: how conflicting offline edits from two devices are merged, and what happens when an offline-created account's email is already taken (FR-1, FR-21). Architecture decides.
13. The default Effort scale (FR-16).

## 9. Assumptions Index
- §4.1 FR-1: handling of a failed deferred account creation.
- §4.3 FR-6: rule-based conflict check; details in architecture.
- §4.5 FR-8: 2–3 Split options; rules choose templates, AI optional.
- §4.5 FR-10: machine or variation chosen from a standard machine library.
- §4.5 FR-11: about 30–40 Exercises in the library.
- §4.8 FR-23: "very hard" thresholds as drafted in the UX spine.
- §4.9 FR-17: "?" hidden or "coming soon" when no How-To exists.
- Cross-Cutting NFR-1: 100 ms response to taps during animations.
- Cross-Cutting NFR-2: PWA route.
- §7: launch metrics SM-5 to SM-7 carried from the brief.
