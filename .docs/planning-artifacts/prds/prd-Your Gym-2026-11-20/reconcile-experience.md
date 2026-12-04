---
title: "Reconcile: PRD (updated 2026-12-04) vs EXPERIENCE.md"
created: 2026-12-04
prd: prd.md (status draft, updated 2026-12-04)
source: ../../ux-designs/ux-RepRoute-2026-11-21/EXPERIENCE.md (final, 2026-12-04); DESIGN.md skimmed for product rules only
---

# Reconcile: PRD vs EXPERIENCE.md

Scope agreed with the user: all 19 carry-back items; weekly Monday push = FR; Lyd/Vibrasjon/Animasjoner = one FR; UJ-3/4/5 as short journeys; pure UX details (rest state/sip, sad emote, Effort placement, layouts, copy strings) stay out by design and are **not** flagged. A zero-Set Session counts toward neither the Weekly Goal nor Mood. UI is bokmål only (NFR-7). English PRD names (Light/medium/heavy etc.) are intentional.

Severity: **high** = blocks a correct architecture or story / breaks a tested rule; **medium** = a story-writer or architect will have to guess; **low** = wording, stale tag, or small clarification.

## Tally

| Result | Count | Items |
|---|---|---|
| Correct | 17 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 19 |
| Partial | 2 | 13 (stale Session), 18 (room generation grouping key) |
| Wrong | 0 | — |
| Missing | 0 | — |

"Also not in the PRD" paragraph: sound/vibration with mutes → FR-28 ✓; weekly push → FR-27 ✓; Animasjoner → FR-28 ✓; UJ-3/4/5 → §2.3 ✓; "Bytt" link → FR-18 "Switch" + §8 Q3 resolved ✓. Rest state, Effort placement and ":(" emote are out by design ✓.

## 1. The 19 carry-back items

| # | Item | Verdict | PRD location | Note |
|---|---|---|---|---|
| 1 | FR-13 "drag" = Joystick + tap-to-walk | Correct | FR-13 consequence 1; UJ-1 path "(joystick or tap)" | PRD says free-dragging is "not required"; the spine says it was *rejected*. Fine as is. |
| 2 | Gym Map → Gym Room, wider than screen, camera follows | Correct | §3 Gym Room; FR-12 last consequence | No "Gym Map" left in the PRD. 3/4 Hjørnestua is visual, correctly left to the spine. |
| 3 | XP/Level model (closes Q8) | Correct | FR-26; FR-14 consequences 2–3; §3 XP / Level; §8 Q8 resolved | +15/Set, bonus 50, bar per Workout, start Level 1, never taken away, extras +15 / Level +1, one combined celebration. See F-01 for the undefined "planned Sets". |
| 4 | Streak calendar, last 4 Weeks on Hjem | Correct | FR-18 consequences 3–5; UJ-2; UJ-3 | Best streak, no "streak broken", milestone every 4 Weeks all carried. See F-05. |
| 5 | FR-3 gender wording | Correct | FR-3 consequence 1; §3 Avatar | |
| 6 | Plain colors free; patterns + furniture Premium mock-up | Correct | FR-24 consequences 2–3; FR-22 statement and Notes | |
| 7 | Start at the door; Garderobe opposite | Correct | FR-12 consequence 3; §3 Garderobe; UJ-1 | |
| 8 | Third Effort scale, optional per Set | Correct | §3 Effort; FR-15 consequence 2; FR-16 | Default scale and scale-per-Set storage missing: F-08. |
| 9 | Progression nudge (new FR) | Correct | FR-23; UJ-4; §8 Q10; §9 | Heaviest Set per Week, +2.5 / +1 kg by Equipment, keep = one tap, equal XP, suppression, once per Exercise per Session, reviewed messages. |
| 10 | How-To list (closes Q1 part) | Correct | FR-17 Notes; §8 Q1 | `[ASSUMPTION]` on "hidden or coming soon" is now confirmed by the spine: F-14. |
| 11 | Room customization (new feature) | Correct | FR-24 | "Before saving" wording: F-12. |
| 12 | "round" → "rounded"; small launch cosmetics | Correct | FR-3 paragraph after consequences; §3 Avatar | |
| 13 | Stale Session | **Partial** | FR-14 last consequence; UJ-1 edge cases | Core rule carried. Missing: zero-Set stale Session closes silently (no question), and what "finish and save" yields. See F-03. |
| 14 | Offline onboarding | Correct | FR-1 consequence 3; FR-21 statement; UJ-1 entry state | Failure path on reconnect missing: F-09. |
| 15 | E-post + passord only | Correct | FR-1 Out of Scope; §6.2 | |
| 16 | Finish line = Garderobe ("GARDEROBE · FERDIG") | Correct | §1 Vision; §3 Garderobe; FR-14 | Sign text is a copy string, left to the spine by design. |
| 17 | Mini-map | Correct | FR-25 | Spine adds that a tap also opens the sheet *for that Exercise* (matters at shared stations): low, F-16. |
| 18 | One station per equipment item; shared; revisit | **Partial** | FR-12 statement + consequences 1, 4; FR-13 statement | Sharing and revisits carried, but the grouping key is worded as "piece of Equipment" while the spine groups by Equipment *type* (two cable machines share one station) with a name-based exception for generic stations. See F-04. |
| 19 | Sessions start only from Hjem; Endre mål reuses steps | Correct | FR-18 consequences 1–2; FR-9 consequence 2; FR-2 consequence 1; §8 Q3 resolved | But two other places offer a start button: F-02. |

## 2. Findings

### F-01 · high · "Planned Sets" is used but never defined
- **PRD:** FR-26 consequence 2 ("planned Sets × 15 + 50"), consequence 3 ("Extra Sets beyond the plan"); SM-8. §3 Workout = "A named list of Exercises in order" (no Set count). FR-9 and FR-10 let the User add/remove/reorder Exercises but never set a number of Sets.
- **Source:** EXPERIENCE.md → Gym Room → XP & Level (bar size), Logging sheet state "All Sets of this Exercise done", Set pip "Sett 4"; DESIGN.md → Level-up card ("6 øvelser · 18 sett", "+320 XP").
- **Why it matters:** The XP bar, "extra Sets", Exercise "done" state and SM-8 all depend on a per-Exercise planned Set count that no requirement creates. For hand-built Workouts (FR-10) there is no source at all. The architect needs it in the Workout data model.
- **Fix:** Glossary Workout: "A named list of Exercises in order, each with a planned number of Sets." Add to FR-8 (templates supply planned Sets) and FR-9/FR-10 (default planned Sets for added Exercises, e.g. 3, and whether the User can change it). Note that neither spine lets the User edit the Set count today; ask the user whether that is wanted. Also say what marks an Exercise "done" (all planned Sets, or ≥ 1 Set) for the Mini-map and next marker.

### F-02 · medium · Start buttons outside the Dashboard contradict "the only place a Session starts"
- **PRD:** FR-18 consequence 2 and §3 Dashboard ("The only place a Session starts") vs FR-20 consequence 3 ("Before the first Session, Progress shows an empty state with 'Start a workout'"); UJ-5 "Empty" line.
- **Source:** EXPERIENCE.md → Navigation rules ("Sessions start only from Hjem") vs State Patterns → Fremgang / No Sessions yet ("+ START ØKT") and Information Architecture → Onboarding step 6 ("Ends on START ØKT or 'Til Hjem'"). The spine has the same tension internally.
- **Fix:** Decide one of: (a) the Progress empty-state button and the onboarding end button only *navigate to the Dashboard*; or (b) state explicit exceptions in FR-18. Then align FR-20 and, if needed, the spine. Also carry the spine's "No Workout yet → START ØKT opens Plan" (State Patterns → Hjem) into FR-18.

### F-03 · medium · Stale Session: zero-Set case and the outcome of "finish and save" (item 13)
- **PRD:** FR-14, Stale Session bullet: "On the next app open Buddy asks whether to continue it or finish and save." No exception, no outcome.
- **Source:** EXPERIENCE.md → State Patterns → Treningsrommet / Stale Session: "Avslutt og lagre → the normal Finish (combined celebration if ≥ 1 Set). Zero Sets logged → closed silently, as a zero-Set finish." Also "its duration ends at the last logged Set, and START ØKT is free again."
- **Fix:** Add to FR-14: "A stale Session with zero Sets closes silently as a zero-Set Session (no question). Choosing 'finish and save' runs the normal finish, with XP bonus and Level-up. Its duration ends at the last logged Set." Also state the implied rule that **only one Session can be open at a time** (Start is unavailable while one is open, free again after auto-close) — the architect needs it.

### F-04 · medium · Station grouping key: Equipment piece vs Equipment type (item 18)
- **PRD:** FR-12 statement "one Machine Station per piece of Equipment the Workout uses"; §3 Machine Station "One piece of Equipment in the Gym Room"; FR-12 consequence 4.
- **Source:** EXPERIENCE.md → Gym Room → Generation ("Two Exercises on the same equipment type but on different physical machines (e.g. two cable stations) still share one station"; stations placed "in the Workout order of each item's first Exercise"); Component Patterns → Machine Station ("Equipment without a sprite → generic 'Apparat' sprite … two such Exercises share it only if they name the same machine").
- **Fix:** FR-12: "one Machine Station per Equipment type the Workout uses, placed in the order of each type's first Exercise. Exercises whose Equipment has no drawing use the generic station and share it only when they name the same machine." Optionally say that choosing a machine/variation in FR-10 can change the Exercise's Equipment type and therefore its station.

### F-05 · medium · A Week with only zero-Set Sessions: rest Week or not?
- **PRD:** FR-18 consequence 3 ("A Week without Sessions shows as a rest Week"); SM-4 tests "a Week with only a zero-Set Session" but no rule says what it should show.
- **Source:** EXPERIENCE.md → Streak calendar / "Empty Week → rest week"; user decision (memlog): zero-Set counts toward neither Weekly Goal nor Mood.
- **Fix:** FR-18: "A Week without a Session with at least one Set shows as a rest Week." Same qualifier in FR-19 is already there.

### F-06 · medium · Reality Check offline fallback not stated
- **PRD:** FR-6 (no offline behavior); FR-8 consequence 3 says AI is optional for Reality Check; FR-21 consequence 3 only names Split options as falling back.
- **Source:** EXPERIENCE.md → State Patterns → "AI needs connection": "Reality Check uses fixed questions"; UJ-1 Failure: "fixed questions and rule-based Splits".
- **Fix:** FR-6 consequence: "Without a connection, Buddy asks a fixed set of questions and the lower-goal suggestion is rule-based." Add Reality Check to the FR-21 fallback bullet.

### F-07 · medium · Offline list in FR-21 is narrower than the spine's
- **PRD:** FR-21 statement + consequence 2 (Dashboard, Mood, streak, Plan editing, Progress, Buddy's look).
- **Source:** EXPERIENCE.md → Offline table: also edit/delete Sets, XP and Level, Rommet; State Patterns → How-To / Offline ("Plays; How-To animations ship with the app").
- **Fix:** Add to FR-21: editing/deleting Sets, XP and Level-up, room customization, and How-To playback (animations ship with the app) all work offline. This tells the architect that XP/Level are computed on the device.

### F-08 · medium · Effort scale default and per-Set scale storage
- **PRD:** FR-16 (no default, no rule for existing Sets).
- **Source:** EXPERIENCE.md → State Patterns → Innstillinger / Innsats scale: "Default Lett/middels/tung. A change applies to new Sets; logged Sets keep the scale they were logged with."
- **Fix:** FR-16 consequences: "Default is Light/medium/heavy." "Switching applies to new Sets; logged Sets keep their scale." (Affects the data model and the FR-23 suppression check, which must read each Set's own scale.)

### F-09 · medium · Deferred account creation can fail
- **PRD:** FR-1 consequence 3 (account created when the connection returns; no failure path).
- **Source:** EXPERIENCE.md → State Patterns → Onboarding / First launch offline: "if that fails (e.g. e-post in use), Buddy asks on next open with the field error below."
- **Fix:** FR-1 consequence: "If creating the account fails on reconnect (for example the e-mail is taken), the User is asked to fix it on next open; nothing entered or logged is lost."

### F-10 · medium · Mood "last Week" is ambiguous
- **PRD:** §3 Mood ("whether the User trained during the last Week"); FR-19 ("a whole Week without …").
- **Source:** EXPERIENCE.md → Buddy → Mood ("a whole Week (Mon–Sun)"); UJ-2 sad branch (Week 47 empty → sad on Monday of Week 48).
- **Fix:** FR-19: "Buddy is sad when the previous calendar Week (Mon–Sun) had no Session with at least one Set, until such a Session is saved." Consider also stating what happens in the sign-up Week (neither doc says whether an empty sign-up Week makes Buddy sad the following Monday) — ask the user.

### F-11 · low · Set value rules and first-time defaults
- **PRD:** FR-15 (prefill only from history).
- **Source:** EXPERIENCE.md → State Patterns → Logging sheet / First time ("Reps 10, kg 0 (bodyweight allowed)"); Component Patterns → Stepper (reps ≥ 1, kg 0–500).
- **Fix:** FR-15 consequences: "With no history, the prefill is 10 reps, 0 kg." "Valid values: reps ≥ 1, weight 0–500 kg." (Validation copy stays in the spine.)

### F-12 · low · Room preview "before saving" vs saved on tap
- **PRD:** FR-24 consequence 4 ("A live preview with Buddy is shown before saving").
- **Source:** EXPERIENCE.md → Room Customization → Preview ("saved on tap"); Swatch ("apply and preview live; saved immediately").
- **Fix:** "Each choice shows live with Buddy in the room and is saved immediately."

### F-13 · low · A Workout must keep at least one Exercise
- **PRD:** FR-9 (no minimum).
- **Source:** EXPERIENCE.md → Exercise row ("A Workout needs ≥ 1 Exercise").
- **Fix:** FR-9 consequence: "A Workout always keeps at least one Exercise."

### F-14 · low · `[ASSUMPTION]` tags the spine has since confirmed
- **PRD:** FR-8 "2–3 options"; FR-17 "'?' hidden or shows 'coming soon'"; NFR-1 "100 ms"; §9 entries.
- **Source:** EXPERIENCE.md intro ("All drafted details are confirmed by the user; no [ASSUMPTION] tags remain"); IA step 6 ("2–3 Split option cards"); State Patterns → How-To; Interaction Primitives ("within 100 ms").
- **Fix:** Drop the tags (and §9 lines) or mark "confirmed in UX spine 2026-12-04". Keep FR-23 thresholds open: the spine's own Open Question 2 still lists them.

### F-15 · low · FR-14 early-stop bullet lacks the ≥ 1 Set qualifier
- **PRD:** FR-14 consequence 1 ("the Session is saved, counts toward the Weekly Goal and still gives the Level-up").
- **Source:** EXPERIENCE.md → Garderobe ("With unlogged stations left and ≥ 1 Set logged → end-early Choice dialog").
- **Fix:** "Stopping early with at least one Set logged …". Consequence 2 already covers zero Sets; this removes the apparent overlap.

### F-16 · low · Smaller rules a story-writer may want
- Mini-map tap opens the sheet for *that* Exercise, not just the station (EXPERIENCE.md → Mini-map; Logging sheet bullet 1). Matters at shared stations. FR-25.
- Progress metric is the **heaviest Set per Week**; Sessions-per-Week chart includes "Weekly Goal met" (EXPERIENCE.md → Progress chart table columns). FR-20 says only "weights lifted over time".
- Split rotation advances per finished Session with ≥ 1 Set; a Workout picked via Switch does not move it (EXPERIENCE.md → Navigation rules; UJ-2 note). FR-18 says "the rotation stays" — clear enough, but say whether finishing the picked Workout advances anything.
- Joystick side setting (Styrespak venstre/høyre) and Vibration toggle hidden when unsupported (EXPERIENCE.md → Innstillinger). Optional for FR-28.
- Sync status shown only in Settings → account; sync is silent (EXPERIENCE.md → State Patterns → Sync). Optional for FR-21.
- Buddy message categories (greeting happy/sad, Set logged, rest, nudge, Reality Check, thinking, Finish feedback per answer, zero-Set, stale question, milestone, offline) and "never the same line twice in a row" (EXPERIENCE.md → Buddy → Messages). Useful as content scope under NFR-4.
- Room options: 5 wall + 5 floor colors (EXPERIENCE.md → Room Customization). Optional in FR-24.

### F-17 · medium · Gaps in both documents (architecture will ask)
Not contradictions; neither spine nor PRD answers them.
- **Weekly Goal history:** when the User changes the Weekly Goal (FR-2), do past Weeks in the streak calendar keep the goal they had? (Affects storage and streak math.)
- **Session duration:** the finish summary shows minutes (DESIGN.md → Level-up card, "47 min") and the stale rule ends duration at the last Set, but no FR records duration.
- **Finish answers:** are the two finish answers stored, and used for anything beyond Buddy's immediate line?
- **Nudge edge cases:** bodyweight Exercises at 0 kg; whether declining ("keep") re-triggers next Session (spine: "no repeat this Session" only).
- **Multi-device conflicts** when two devices log offline for the same account.

## 3. Things the PRD states that the spine does not (confirm with the user)

| # | PRD statement | Location | Status |
|---|---|---|---|
| I-1 | Zero-Set Session does not count toward **Mood** | FR-14 consequence 2; FR-19; §3 Mood | User decision (memlog 2026-12-04). The spine says only "fills no pip" and "a whole Week without a Session" — the **spine** needs a back-edit (Buddy → Mood, Emote bubble, Streak calendar). |
| I-2 | Streak/Week met counts only Sessions "with at least one Set" | FR-18 consequence 3 | Same user decision; spine's Streak calendar says "Sessions ≥ Ukemål". Spine back-edit. |
| I-3 | NFR-8 Accessibility (keyboard, screen reader, 320 px, 200 %) | NFR-8 | Facilitator-added (memlog). Supported by the spine's Accessibility Floor; confirm the user wants it as an NFR. Consider naming WCAG 2.2 AA, which the spine targets. |
| I-4 | SM-8 XP/Level test with seeded data | §7 SM-8 | Facilitator-added. Consistent with the spine; confirm. Depends on F-01. |
| I-5 | SM-4 extended with "a Week with only a zero-Set Session" | §7 SM-4 | Derived from the user decision; needs F-05 to be testable. |
| I-6 | Weekly greeting opt-in asked "once" | FR-27 consequence 1 | Spine says "after the first finished Session"; "once" is a reasonable reading. Also unstated: does a zero-Set Session count as "first finished"? |
| I-7 | Room preview "before saving" | FR-24 consequence 4 | Spine saves on tap (F-12). |

No other PRD rule was found without support in the spine.
