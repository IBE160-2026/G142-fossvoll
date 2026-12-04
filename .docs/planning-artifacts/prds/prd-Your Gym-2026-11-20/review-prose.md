# Prose Review: PRD RepRoute

- **Lens:** prose (bmad-review)
- **Content:** `prd.md` (docs, requirements document), 6,049 words before review (word_metrics.py; `wc -w` agrees)
- **Style guide:** Microsoft Writing Style Guide
- **Project conventions:** American spelling; decimal point in English text; glossary terms (§3) used exactly as defined
- **Reader type:** humans (PM, UX, architecture), with LLM agents downstream
- **Runs after:** structure pass (`review-structure.md`), already applied. Its reorganization is kept; no CUT or MERGE tags were left open.
- **Date:** 2026-12-04

**Purpose read:** This document exists to help the PM, UX designer and architect build the RepRoute IBE160 prototype the same way, by giving them one stable, testable list of capabilities and rules (FR/NFR/SM IDs) that the UX spines and architecture can cite.

**Style notes (preserved on purpose):**
- Short, plain, declarative sentences and testable bullets; terse fragments in glossary entries and NFR lists are the house style.
- Warm narrative voice in §1 Vision and §2 (user journeys, JTBD in first person). Lowercase "workout", "set" and "week" inside JTBD quotes are the user's voice and stay.
- "station" is the document's established short form of Machine Station (the glossary entry itself uses it). It is not a synonym swap.
- §1 Vision uses "machines" for the physical gym machines before the glossary is introduced; kept.
- Quoted UI strings ("Start a workout", "4 weeks in a row", "streak broken") are kept verbatim.
- No British spellings found; decimals already use points (62.5 kg, RPE ≥ 9.5).

## Findings

| # | Pass | Original Text | Revised Text | Changes |
| - | ---- | ------------- | ------------ | ------- |
| P-1 | prose | UJ-2: "says he missed him." · Glossary, Plan: "its Workouts and their own Workouts" · FR-27: "It can be turned on or off in Settings." | "says he missed John." · "its Workouts and the User's own Workouts" · "The greeting can be turned on or off in Settings." | Unclear antecedents: "he/him" are both Buddy and John; "their" could be the Split's; "It" could be Buddy or the question. |
| P-2 | prose | UJ-1: "the equipment his gym has", "on the same equipment" · UJ-2: "John, week 2 or 3" · FR-22: "AI-built workouts, avatar clothes" · FR-22 Notes: "AI-built workouts become Premium" · §6.2: "sharing workouts" · FR-19: "a Session with at least one Set" | "the Equipment …", "on the same Equipment" · "Week 2 or 3" · "AI-built Workouts, Avatar clothes" · "AI-built Workouts become Premium" · "sharing Workouts" · "at least one logged Set" | Glossary terms used exactly as defined in §3 (Equipment, Week, Workout, Avatar), and FR-19 aligned with the wording "at least one logged Set" used everywhere else. |
| P-3 | prose | FR-12: "Starting a Session generates a Gym Room with one Machine Station per Equipment type the Workout uses, placed in the Workout order of each type's first Exercise, between the entrance door and the Garderobe." | "Starting a Session generates a Gym Room with one Machine Station per Equipment type the Workout uses. The stations stand between the entrance door and the Garderobe, ordered by where each type's first Exercise falls in the Workout." | Split a dense 38-word rule into two sentences; the ordering rule is now readable on its own. Same rule. |
| P-4 | prose | FR-21: "… and finish a Session with XP and Level offline, and the data syncs when the connection returns." | "… and finish a Session with XP and Level offline. The data syncs when the connection returns." | Run-on with two "and" joins split into capability + sync rule. |
| P-5 | prose | UJ-1 edge case: "He closes the app at the gym: within 4 hours he returns to the same station;" | "He closes the app at the gym: if he reopens it within 4 hours, he returns to the same station;" | Missing condition made the timing read as an instruction to return within 4 hours. |
| P-6 | prose | FR-14 Stale Session: "After that, on the next app open Buddy asks whether …" | "After 4 hours, the next time the app opens, Buddy asks whether …" | "After that" had no clear referent; "app open" used as a noun. |
| P-7 | prose | FR-8: "Onboarding ends with "Start a workout" (…) or going to the Dashboard." | "Onboarding ends with a choice: "Start a workout" (…) or go to the Dashboard." | Unparallel options (UI label vs. gerund); states that these are two choices. |
| P-8 | prose | FR-8: "AI is an optional layer for the Reality Check and personalized wording that needs a connection." | "AI is an optional layer that needs a connection, used for the Reality Check and personalized wording." | Misplaced modifier: "that needs a connection" attached to "wording" instead of the AI layer. |
| P-9 | prose | FR-7: "If the User ticks Equipment, …" · "If skipped, Split options use …" | "If the User checks off Equipment, …" · "If the User skips this step, Split options use …" | Dangling "If skipped" (grammatically the Split options are skipped); verb aligned with the FR title (see P-17). |
| P-10 | prose | FR-13: "A User can move Buddy to any Machine Station, in any order, can skip any, and can return to a station visited earlier." | "A User can move Buddy to any Machine Station in any order, skip any station, and return to a station visited earlier." | Parallel verb series; "any" had no noun. |
| P-11 | prose | FR-15: "Effort never has to be set to log." | "logging never requires an Effort rating." | Ambiguous infinitive ("to log" reads as a purpose); clearer subject. |
| P-12 | prose | FR-16: "A User can choose between RPE, Light/medium/heavy and a 1–10 scale for Effort in Settings, and switch later." | "A User can choose the Effort scale in Settings (RPE, Light/medium/heavy or 1–10) and switch it later." | "between" with three items; the object of the choice came last. |
| P-13 | prose | FR-23: "At most once per Exercise per Session." | "The nudge appears at most once per Exercise per Session." | Fragment with no subject in a Consequences list of full sentences. |
| P-14 | prose | FR-27: "No reminders, missed-workout, streak-at-risk or badge notifications." | "There are no reminder, missed-workout, streak-at-risk or badge notifications." | Mixed noun and modifiers in one list; now all modify "notifications". |
| P-15 | prose | FR-24: "Plain wall and floor colors are free, chosen independently." | "Plain wall and floor colors are free and chosen independently." | Comma splice-like apposition read as a cause. |
| P-16 | prose | FR-1 (×2), UJ-1, §8 Q12: "e-mail" | "email" | Microsoft style uses "email"; matches the UX spines. |
| P-17 | prose | UJ-1, Glossary (Equipment), FR-7 title and statement, §6.1: "tick off" / "tick-off" | "check off" / "check-off" | "tick off" is British usage and means "annoy" in American English; project uses American English. |
| P-18 | prose | §0: "…school prototype, written so the product can …" · "Terms in §3 are used exactly throughout." | "…school prototype, and is written so the product can …" · "Terms defined in §3 are used exactly as defined throughout." | Dangling participle; "used exactly" lacked its comparison. |
| P-19 | prose | §2.2: "When needs conflict, beginners decide." | "When needs conflict, beginners' needs win." | Could be read as beginners literally making decisions. |
| P-20 | prose | §8 Q4: "given Splits come from templates?" · UJ-4: "asks if he's ready" | "given that Splits come from templates?" · "asks whether he's ready" | Microsoft style: "whether" for alternatives; "given that" avoids a garden-path read. |
| P-21 | prose | UJ-1 step 2: "picks gender (which sets the hair presets offered)" | Consider: "(which sets which hair presets are offered first)" to match FR-3? | FR-3 says gender only changes which presets are offered *first*. Aligning the wording changes what UJ-1 states. **skipped (meaning)** |
| P-22 | prose | FR-18: "…reach that Week's Weekly Goal; extra Sessions count." | Consider: state what extra Sessions count toward (the Week? the streak?) | Unclear; any fix would add a rule. **skipped (meaning)** |
| P-23 | prose | §6.2: "(the user's main idea for after launch)" · §7: "not yet confirmed by the user" | Consider: name the role (for example "the product owner") so it doesn't read as the glossary's User? | Lowercase "user" here is the project owner, not a RepRoute User. Needs the author to name the role. **skipped (needs author input)** |
| P-24 | prose | Glossary "**Streak**" vs. lowercase "streak" throughout the body (UJ-2, UJ-3, FR-18, FR-27, §6.1 …) | Consider: either treat Streak as a capitalized term everywhere, or lowercase the glossary head like "Progression nudge"? | The body is consistent with itself, and several uses are UI strings. Author's call. **not applied (author's call)** |

No further minor fixes held back.

## Applied

Applied to `prd.md` on 2026-12-04: **P-1 to P-20** (20 findings, 37 text replacements, including 4 × "e-mail"). Word count 6,049 → 6,078 (+29, from added subjects and clarifying words).

- Content unchanged: no requirement, rule, number, decision, assumption tag, Open Question or ID was added, dropped or changed. The FR-7 heading text changed ("Tick off" → "Check off"); its ID and position did not.
- Frontmatter unchanged. `[ASSUMPTION]` (12) and `[NOTE FOR PM]` (3) tags untouched; §9 still matches.
- Structure from the structure pass kept; nothing moved or renumbered.

Skipped:
- **P-21** skipped (meaning): UJ-1 gender/hair presets wording vs. FR-3.
- **P-22** skipped (meaning): "extra Sessions count" in FR-18.
- **P-23** skipped (needs author input): lowercase "the user" meaning the project owner.
- **P-24** not applied (author's call): Streak capitalization.

Follow-up for the author: P-21 and P-22 are small inconsistencies or gaps in content, not prose. They are worth a decision in the next PRD edit.
