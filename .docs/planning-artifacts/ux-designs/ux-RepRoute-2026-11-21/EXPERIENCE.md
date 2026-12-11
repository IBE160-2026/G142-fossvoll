---
name: RepRoute
status: final
sources:
  - '{planning_artifacts}/prds/prd-Your Gym-2026-11-20/prd.md'
  - '{planning_artifacts}/briefs/brief-Your Gym-2026-10-18/brief.md'
  - '{planning_artifacts}/briefs/brief-Your Gym-2026-10-18/addendum.md'
  - '{planning_artifacts}/research/market-gym-independent-workout-app-willingness-2026-11-19/research.md'
updated: 2026-12-04
---

# RepRoute — Experience Spine

Responsive web app, mobile-first, Norwegian UI, light mode only. Paired with `DESIGN.md` (visual identity, tokens). Product scope, FRs and NFRs live in the PRD and are referenced, not restated. Visual references sit in `mockups/` (key screens: [`key-hjem.html`](mockups/key-hjem.html), [`key-gym-room.html`](mockups/key-gym-room.html), [`key-finish.html`](mockups/key-finish.html), [`key-plan.html`](mockups/key-plan.html)) and are linked per section; rejected explorations stay in `.working/`. **Where any mock and this spine disagree, the spine wins.** All drafted details are confirmed by the user; no `[ASSUMPTION]` tags remain.

## Foundation

| Concern | Decision |
|---|---|
| Form factor | Responsive web app, mobile-first (NFR-2). Phone is the primary surface (reference 375 × 812). Tablet and desktop get a wider layout, not a centered phone column. An installable PWA is likely; the architecture decides. |
| UI system | None. Custom Pikselstua component set built from `DESIGN.md` tokens. |
| Language | Norwegian bokmål only in the UI. Spine docs in English. |
| Theme | Light mode only. One theme (Kanelhøst). |
| Input | Touch first. Mouse on desktop (click-to-walk; no keyboard joystick). Keyboard and screen reader via a complete focus model, the Gym Room included (Accessibility Floor). |
| Character | The PRD's **Avatar** is called **Buddy** in the UI. Same name and same body for every user and every gender choice. |

PRD term → UI string (use these exactly):

| PRD term | UI (nb) | | PRD term | UI (nb) |
|---|---|---|---|---|
| Avatar | Buddy | | Weekly Goal | Ukemål |
| Dashboard | Hjem | | Level / XP | Nivå / XP |
| Progress view | Fremgang | | Gym Room (PRD: Gym Map; rename carried back) | treningsrommet |
| Split | plan | | Machine Station | apparat |
| Workout | økt (named, e.g. "Helkropp A") | | finish line | Garderobe |
| Session | økt | | How-To | Slik gjør du det |
| Exercise | øvelse | | Objective | mål |
| Set | sett | | Equipment | utstyr |
| Effort | Innsats | | Reality Check | Hverdagen din |
| Mood | no label; Buddy shows it | | Week | uke (Mon–Sun) |

## Information Architecture

Bottom **Tab bar**: **Hjem · Plan · Fremgang · Buddy**.

| Surface | Reached from | Purpose | PRD |
|---|---|---|---|
| Onboarding (6 steps) | First launch; resumes where left | Account, Buddy, goals, equipment, Reality Check, Split choice | FR-1, 3, 5–9 |
| Hjem | Tab; app open | Buddy at 6× in the home room, Nivå + XP, Mood, Ukemål + 4-Week streak calendar, START ØKT (always above the fold at 375 × 812), "Fremgang ▶". The only place a Session starts. [`key-hjem.html`](mockups/key-hjem.html) | FR-18, FR-19 |
| Velg økt (Picker sheet) | "Bytt ▶" under START ØKT on Hjem | Pick another Workout from the Split or from the user's own Workouts for this Session | PRD Open Q3 |
| Treningsrommet (Gym Room) | START ØKT on Hjem (the next Workout, or the one picked via "Bytt ▶") — nowhere else | Buddy enters at the door, walks between Machine Stations, logs Sets, earns XP. [`key-gym-room.html`](mockups/key-gym-room.html) | FR-12–15 |
| Logging sheet | Buddy arrives at a Machine Station | Log reps, kg, optional Effort | FR-15, FR-16 |
| How-To | "?" on the Logging sheet | Form animation + disclaimer | FR-17 |
| Finish | Buddy walks out through the Garderobe | One combined celebration: Session XP total, Level-up (Sessions with ≥ 1 logged Set), Ukemål, two questions, kind feedback. [`key-finish.html`](mockups/key-finish.html) | FR-4, FR-14 |
| Plan | Tab | Current Split and its Workouts; switch, add, remove ("Fjern"), reorder Exercises; build own Workout. **No start action**: Sessions start only from Hjem. [`key-plan.html`](mockups/key-plan.html) | FR-9–11 |
| Legg til øvelse (Exercise library sheet) | "Legg til øvelse" in Plan / Workout editing | Search, body-part filter, machine/variation choice | FR-9, FR-10 |
| Endre mål | Plan | Reuses the onboarding goal steps 3–6 (Dine mål, Utstyr, Hverdagen din, Velg plan), prefilled with the current answers, as "Endre mål · Steg 1 av 4" … "4 av 4" → new Split options | FR-2, FR-5–8 |
| Fremgang | Tab; "Fremgang ▶" on Hjem | Level, weight over time, Sessions per Week, history | FR-20 |
| Økt-detalj | History row in Fremgang | Sets of one Session; edit or delete a Set | FR-15, FR-20 |
| Buddy | Tab | Buddy look, Rommet, Innstillinger, Premium | FR-3, FR-22 |
| Rommet | Buddy tab | Room customization: plain wall/floor colors (free); patterned walls/floors and furniture (Premium mock-up) | FR-22 |
| Innstillinger | Buddy tab | Innsats scale (RPE · Lett/middels/tung · 1–10), Lyd, Vibrasjon, Animasjoner (defaults to the system's reduced-motion setting), Varsler, konto, personvern | FR-16, NFR-5 |
| Premium (mock-up) | Buddy tab; Premium swatches in Rommet | Non-functional preview | FR-22 |

→ Composition reference: the key screens above; [`app-pikselstua-1.html`](mockups/app-pikselstua-1.html) screens 03 (Fremgang), 04 (onboarding goals) and the UI kit (its screens 01–02 and 05 are replaced by `key-hjem` and `key-finish`); [`color-themes-1.html`](mockups/color-themes-1.html) column 01 (palette and room crop in Kanelhøst). Superseded mock content (do not build from it): see `DESIGN.md` → Brand & Style → Superseded content in the mocks.

Navigation rules:

- Tab bar is hidden in Onboarding, Treningsrommet and Finish **at every breakpoint** (no bottom bar, no desktop rail); those are full-screen with a back or end affordance. On the tab views, from `{spacing.bp-desktop}` the Tab bar is a left rail.
- One dialog level at most (Choice dialog, How-To). Never a dialog on a dialog; a confirmation replaces the dialog's (or, for Fjern in Plan, the row's) content in place.
- **Sessions start only from Hjem.** Plan has no start action. START ØKT starts the next Workout in the current Split rotation. The caption strip under it reads "Neste: Helkropp A" with a standalone "Bytt ▶" text link that opens the **Picker sheet** "Velg økt" (Split Workouts, then the user's own Workouts; partly answers PRD Open Q3). Picking a Workout changes only this Session; the rotation stays.
- Every view has its own document title ("Hjem – RepRoute", "Treningsrommet: Helkropp A – RepRoute") and one `<h1>`.

Onboarding steps ("Steg n av 6", [`app-pikselstua-1.html`](mockups/app-pikselstua-1.html) screen 04 shows step 3). **Endre mål reuses steps 3–6** with the same forms, prefilled with the current answers, numbered "Endre mål · Steg 1 av 4" ([`key-plan.html`](mockups/key-plan.html) screen 03). Each question is a `fieldset` with a visible `legend`; NESTE with something missing: see Component Patterns → Button primary.

| Step | Content | Rule |
|---|---|---|
| 1 Konto | Create account or sign in with **e-post + passord** only (FR-1); magic link / one-time code is deferred (Open Items) | `autocomplete="email"`, `new-password` / `current-password`; paste and password managers always allowed. Offline: see State Patterns → Onboarding / First launch offline. |
| 2 Møt Buddy | Buddy creator: gender, body color, hair, face; "Hva skal Buddy kalle deg?" (`autocomplete="given-name"`) | Look appears identically everywhere (FR-3). Gender only changes the hair presets offered; body and name stay the same. |
| 3 Dine mål | Erfaring (segmented), mål (segmented), fokus (chips), økter i uka (stepper + 7-day strip) | All four are required (FR-5). Missing answer on NESTE → focus moves to that group, inline line e.g. "Velg hvor mye du har trent før". "Du kan endre alt senere." |
| 4 Utstyr | Tick machines | Optional; "Hopp over" = full library (FR-7) |
| 5 Hverdagen din | Buddy asks: jobb, travle helger, barn, skole | If answers conflict, Buddy suggests a lower Ukemål; John accepts or keeps his own (FR-6) |
| 6 Velg plan | Thinking indicator → 2–3 Split option cards → pick → add/remove Exercises | Ends on START ØKT or "Til Hjem" |

Step 3 is mocked; steps 1, 2 and 4–6 are accepted drafts (not mocked). On each step change, focus moves to the step's `<h1>`.

## Voice and Tone

Microcopy. Brand posture lives in `DESIGN.md` → Brand & Style. Buddy speaks in the first person, warm, short, uses "du" and John's first name. Every Buddy line comes from a reviewed set of supportive texts (FR-6, NFR-6); no medical advice.

| Do | Don't |
|---|---|
| "Hei John! Én økt til, så er ukemålet i boks." | "Du mangler 1 økt." |
| "Hei John, savnet deg! Klar for en rolig økt?" | "Du trente ikke forrige uke." |
| "Neste økt starter en ny rekke." · "Beste rekke: 3 uker" | "Rekka er brutt." |
| "Hvile" (rest week, with moon) | "Mislykket", red ✗ |
| "Du har tatt 60 kg to uker på rad. Klar for 62,5 kg i dag?" | "Du bør øke vekten." |
| "Du velger. Begge gir like mye XP." | Any reward that punishes the safer choice |
| "Sterkt sett! Du bestemmer tempoet." · "Pust ut litt. Klar når du er." | Countdown pressure: "Neste sett om 0:30!" |
| "Avslutte økta nå? Det du har logget blir lagret og teller på ukemålet." | "Er du sikker? Økta blir ikke fullført." |
| "Passe tungt er helt perfekt. Godt jobba, John – vi ses i garderoben!" | Feedback that grades or compares |
| "Du er frakoblet. Alt du logger lagres og synkes senere." | "Nettverksfeil" |
| "Buddy trenger nett for å finne på noe personlig. Planen din virker fortsatt." | Silent failure of AI features |
| Zero-Set finish: "Helt greit, John. Noen dager blir det sånn – vi tar det neste gang!" | "Du logget ingenting." |
| Stale Session: "Hei John! Økta di fra i går står fortsatt åpen. Fortsett eller avslutt og lagre?" | "Du glemte å avslutte økta." |
| Remove an Exercise: "Fjerne Benkpress fra Helkropp A?" [Behold] [Fjern] | "Slette øvelse? Dette kan ikke angres." |
| Last Exercise: "En økt trenger minst én øvelse. Legg til en ny før du fjerner Benkpress." | A grayed-out Fjern with no reason |

Rules: decimal comma (62,5 kg); use the terms "økt", "sett", "reps", "kg"; numbers in Verdana. At most one "!" per line, no emoji in UI strings. Sentence-case source strings, "×" and decorative glyphs: see Accessibility Floor → Live text only. Jargon gets one plain line where it first appears: each Innsats scale option in Innstillinger has a one-line explanation (e.g. "RPE: hvor mange reps du hadde igjen"), and the HUD's XP bar has the description "XP får du for hvert sett. Full bar = nytt nivå."

## Component Patterns

Behavioral. Visual specs live in `DESIGN.md` → Components; names match exactly.

| Component | Use | Behavioral rules |
|---|---|---|
| RPG box | Every card, sheet, dialog | Non-interactive container; interactive only via the controls inside it. |
| Speech box | Buddy's words on Hjem, onboarding, room, Finish | One message at a time. ▼ = more: tap anywhere on the box advances. While ▼ shows, the box is a `<button>` "Neste melding" (Enter / Space advance). Never covers the Logging sheet or a primary button. |
| Choice dialog | End Session early, zero-Set finish, stale Session, edit/delete Set | `role="dialog"` + `aria-modal`. The first option is always the cancel / safe one (never destructive) and carries the ▶ cursor and initial focus. Tap outside or Esc = cancel (that first option). Focus is trapped inside and returns to the invoker on close. A confirmation (e.g. delete) **replaces the dialog's content in place**; never a second dialog. |
| Button primary | One big action per screen | Never disabled for missing input: pressing it with input missing moves focus to the first missing field and shows the inline line there (FR-5). Disabled ("busy") only while an action saves. Acts within 100 ms even mid-animation (NFR-1). |
| Button secondary | Hopp over, Bytt øvelse, Lukk | Same timing rule as primary. |
| Icon button | Back, close, Offline indicator | Accessible name always set ("Tilbake", "Lukk"). Back returns one level; in Treningsrommet it opens the end-early Choice dialog (or the zero-Set dialog). |
| Text link | "Fremgang ▶", "Se alle", "Bytt ▶", "Vis som tabell" | Navigates or opens a picker; never performs a data action. Always a standalone 44 px target, never inline in a sentence. |
| Focus ring | Keyboard focus | Shown on `:focus-visible` only, never on touch. Two-tone on cards and all room art (`DESIGN.md`). A focused element is never covered by the room header, Joystick or Logging sheet (scroll padding). |
| Header bar | Inner screens, HUD on Hjem, room header | HUD is read-only. Room header shows Workout name, "Øvelse n av N" and the Session's XP bar, with the Mini-map on its own row below. |
| Tab bar | Main navigation | Tap switches tab and restores its last scroll position. Re-tapping the active tab scrolls to top. Active tab has `aria-current="page"`; on a tab switch focus moves to the view's `<h1>`. Desktop: left rail, same rules. Where it is hidden: see Information Architecture → Navigation rules. |
| XP bar | HUD, room header, Fremgang, Finish | One bar = one Workout. `role="progressbar"` named "XP for denne økta", `aria-valuetext` "120 av 320 XP"; steps are not announced. Fills in hard steps as Sets are logged; the last segment fills only at the Garderobe, leading into the combined Level-up card. Cap, extra Sets, empty between Workouts and never draining: see Gym Room → XP & Level. |
| Level badge | HUD, Fremgang | Read-only. |
| Weekly-goal pip | Hjem Ukemål card | One per planned Session in the Week; fills when a Session with ≥ 1 logged Set (including partial ones, FR-14) is saved. |
| Streak calendar | Hjem | Last 4 Weeks (Mon–Sun). A Week counts as met when Sessions ≥ Ukemål. Empty Week → rest week ("Hvile" + moon). Read-only; streak line + "Fremgang ▶" beside it. A real `<table>` (see Accessibility Floor). |
| Chip | Onboarding focus body parts, library filter | Multi-select; ☑ toggles; state from `aria-pressed`. |
| Segmented | Single choice (erfaring, mål, finish questions, Innsats on the Lett · Middels · Tung scale, the progression-nudge choice) | Radio group: exactly one selected (except Innsats, which may stay "Ikke valgt"); ▶ marks it; state from `aria-checked`; arrow keys move. |
| Stepper | kg, reps, Innsats (RPE and 1–10 scales), Ukemål | Spinbutton with value + unit; − / + change by one step. Details: see **Stepper** below this table. |
| Text field | Name, search, account | 16 px; visible label; validates on blur. Error: ink `caption` line under the field with a pixel "!" icon, `aria-invalid="true"` and `aria-describedby` pointing at the line. Identity fields carry `autocomplete` (`email`, `current-password`, `new-password`, `given-name`); paste and password managers are never blocked. |
| Toggle | Innstillinger | `role="switch"` with "På" / "Av" printed beside it. Applies immediately; no save button. |
| Logging sheet | At the active Machine Station | On a phone it slides up when an **Exercise box** is picked (never on arrival itself, so walking between stations is never interrupted); docked (desktop, short viewports) it opens on arrival. It collapses when Buddy walks away. Details: see **Logging sheet** below this table. |
| Exercise box | Under a station's tag (phone), under the Garderobe | On a phone, Buddy's arrival at a station shows one small box per Exercise there, in Workout order ("▶ Knebøy", "▶ Skulderpress"); a done one is mint with ✓. Tap = open the Logging sheet for that Exercise. Focus moves to the first box; each is named "Logg Knebøy" ("…, ferdig"). The Garderobe gets one box, "▶ Avslutt økta". Walking on removes them. |
| Set pip | Logging sheet | Tap a done pip → Choice dialog "Avbryt · Endre sett · Slett sett" (FR-15). Slett replaces the content in place with "Slette settet?" [Behold] [Slett]. Each pip is named "Sett 2, 60 kilo, 8 reps, logget" / "Sett 3, nå" / "Sett 4". |
| Toast | After a Set; offline notice | Visual only: the matching status message carries the announcement. Stays ≥ 5 s, pauses while focused or hovered; never blocks taps; one at a time. |
| Machine Station | Treningsrommet | Tap (or tap its tag) = walk there; any order (FR-13). Details: see **Machine Station** below this table. |
| Next marker | Above the next station | Moves to the station of the next unlogged Exercise in Workout order — which can be a station already visited; after the last, points at the Garderobe. Decorative (`aria-hidden`); the station's name carries "neste". |
| Mini-map | Room header | One square per Exercise (not per station), in Workout order; shows progress and the visible span; tapping a square (≥ 44 px target) walks Buddy to that Exercise's station and opens the sheet for that Exercise. States carry icons (✓ done, ▼ next), not color alone. Pointer shortcut only: `aria-hidden` and out of the tab order, because the station tags are the keyboard / screen-reader path. |
| Joystick | Treningsrommet, touch devices | **Floating**: hidden until a finger holds the room floor (≈ 0.2 s) or drags past the 12 px deadzone; it then appears centred under that finger (128 px, see-through) and steers from there, so either thumb works and it never covers the sheet. 8 directions; the further the drag, the faster (30 %–100 % of 400 px/s at 3×, slower than a tap-to-walk); release stops and hides it. A quick tap stays a tap; a press on a tag, a box or an Edge chip is never a Joystick. Hidden from assistive tech. Taking it cancels a tap-to-walk. Buddy may roam the whole visible floor; a release counts as arriving only near a station or the Garderobe. |
| Walk path | Tap-to-walk | Drawn from Buddy to the target; disappears on arrival or when the Joystick takes over. Decorative. |
| Emote bubble | Above Buddy | "!" = progression tip ready, heart = after a Set or the happy greeting on Hjem, ":(" = sad Mood (a whole Week without a Session with ≥ 1 logged Set). A button named by its message; hit area at a fixed offset above Buddy. Tapping it opens the message in the Speech box; the sad message is always a warm welcome back, never blame. |
| Buddy | Everywhere | See **Buddy** below. |
| Room scene | Hjem, Treningsrommet, Rommet preview | Sky follows local time. Customization applies to both rooms. |
| Garderobe | Far end of the room (Gym Room → Start) | Sign "GARDEROBE · FERDIG"; accessible name "Garderobe – avslutt økta"; focusable after the last station in the tab order. Walking into it (or tapping it) finishes. With unlogged stations left and ≥ 1 Set logged → end-early Choice dialog. With 0 Sets logged → zero-Set Choice dialog (see State Patterns → Finish). |
| Edge chip | Room edge where the room continues | "3 til ▶" / "◀ 2 til" (count of unlogged Exercises whose stations lie that way): tap walks Buddy to the nearest station with an unlogged Exercise that way. Pointer shortcut; out of the tab order (keyboard focus on a station already moves the camera). |
| XP pop | After a Set, on Finish | Rises and fades in 8 steps; decorative, `aria-hidden`. |
| Level-up card | Finish | The **one combined Finish + Level-up celebration** (one jingle): "Økt fullført! Nivå n!", the Session's real XP total (extra Sets included), Ukemål line. Shown on every Finish with ≥ 1 logged Set (even when ended early or with skipped stations): +1 Nivå, never more. Focus moves to its heading; one status message (Accessibility Floor → Status messages → Finish + Level-up). The strength glow plays on Buddy. |
| Finish questions card | Finish | Two questions, both skippable ("Hopp over" skips both). Buddy's feedback reacts to the answers (FR-14). |
| Progress chart | Fremgang | "Bytt øvelse" picks the Exercise (Picker sheet). Markers and bars are focusable; the value tooltip opens on tap, hover or focus, stays until dismissed (Esc, tap elsewhere) and never hides on its own. "Vis som tabell" under each chart swaps it for a table: Uke · Tyngste sett · Endring (weight), Uke · Økter · Ukemål nådd (sessions). The text summary ("+10 kg på 6 uker") always shows. |
| History row | Fremgang | Tap → Økt-detalj. A zero-Set Session shows "Ingen sett" in place of the Set count (neutral ink, no warning color or icon); its Økt-detalj lists no Set rows. |
| Set row | Økt-detalj | One per logged Set; tap → the Set pip Choice dialog ("Avbryt · Endre sett · Slett sett"); an edited Set shows "endret". |
| How-To button | Logging sheet, next to the Exercise name | Named "Slik gjør du det: Knebøy". Opens the How-To view. Hidden when the Exercise has no How-To (FR-17). Never auto-opens. Launch content: see **Gym Room → How-To content**. |
| How-To view | Dialog over the room | Same dialog rules as the Choice dialog (trap, Esc, focus returns to "?"). Buddy performs the movement on a loop (stops under reduced motion) + form-safety disclaimer. "Lukk" returns to the sheet with values intact; never blocks logging. |
| Step indicator | Onboarding header | Read-only ("Steg 3 av 6"). Back icon returns one step, keeping answers. |
| Swatch | Buddy look, Rommet | Tap = apply and preview live; saved immediately. Named by option and state ("Vegg: Skogshytta, valgt"; "Hud: Fersken"); Premium swatches add "– Premium" and open Premium (mock-up). |
| Premium card | Buddy tab | Opens the Premium mock-up; nothing is purchasable (FR-22). |
| Premium tag | Premium swatches, Premium card | Label only; the swatch's name carries "Premium". |
| Split option card | Onboarding step 6, Endre mål | Tap Velg = pick. Current Split stays until a new one is picked (FR-2). |
| Exercise row | Plan, Workout editing | Add (Exercise library sheet), remove, reorder, choose machine/variation (FR-9, FR-10). Details: see **Exercise row** below this table. |
| Exercise library sheet | "Legg til øvelse" in Plan | Search filters as you type; body-part Chips narrow it; "Legg til" adds; an Exercise with several machines or variations asks "Velg variant" in place. Result count is a status message (Accessibility Floor → Status messages → Library search). |
| Picker sheet | "Bytt ▶" on Hjem, "Bytt øvelse" in Fremgang | Sheet of Menu rows; tap a row = pick and close; close icon or Esc = no change. Focus starts on the current choice and returns to the invoker. |
| Menu row | Buddy tab entries (Utseende, Rommet, Innstillinger, Premium), Innstillinger rows, Picker sheet rows | Tap = open, toggle or pick; the whole row is the target. |
| Thinking indicator | Before Split options (FR-8) | Shown until the options are ready, and for at least 1.2 s. Status message once (Accessibility Floor → Status messages → Thinking indicator). |
| Offline indicator | Header bar | Visible while offline; named "Frakoblet – alt lagres lokalt". Tap → the full explanation in the Speech box (reachable any time, not only in the Toast). |

Multi-step rules for the rows above that point here:

**Stepper**

- − / + change by one step: kg 2.5 on barbell, machine and cable, 1 on dumbbell (matching the nudge step); reps 1; Innsats 1 on 1–10, 0.5 on RPE; Ukemål 1. With the Lett/middels/tung scale, Innsats is a Segmented control instead.
- A suggested value (progression nudge) carries the "ny!" tag (`DESIGN.md` → Components → Stepper; `{colors.new-tag}`); it is part of the value's accessible text ("62,5 kilo, ny") and disappears once the value is changed.
- Tapping the value opens the numeric keyboard. Hold repeats; single taps always work.
- Invalid value (reps 0 or empty, kg empty or negative, kg > 500): ink inline line "Sjekk tallet" + "!" icon, `aria-invalid`; LOGG SETT moves focus there and logs nothing. Never blocks a valid prefill.

**Logging sheet**

- On a phone it opens from the arrival's **Exercise box** (focus moves to its title); docked it opens on arrival for the Exercise Buddy walked to: via the Mini-map, that square's Exercise; via a station tag or the station, the Exercise its tag shows.
- At a shared station with another unlogged Exercise, the sheet offers it as a one-tap switch under the title (e.g. "Bytt til Skulderpress").
- Innsats uses the scale chosen in Innstillinger and is **optional**: it starts at "Ikke valgt", and LOGG SETT logs with or without it, so a prefilled Set stays one tap.
- Prefilled from the last Set, else the last Session of that Exercise (FR-15).
- After logging: one status message, Toast, next Set prefilled, rest state.
- When it collapses because Buddy walks away, focus moves to the destination station.
- **Fixed height, never scrolls** on a phone: title + pips, a Bytt til row (kept even when empty), "Sett n av N", the Steppers, LOGG SETT and a two-line caption strip. The room above shrinks instead, and moves down so the machine in use and its tag stay in view above the sheet. Docks beside the room on desktop and short viewports (`DESIGN.md` → Components → Logging sheet).
- Buddy's hints ("Første gang! …") take the caption strip's first line, never a Speech box inside the sheet (which would change its height).

**Machine Station**

- One station per equipment item; Exercises on the same equipment share it (Gym Room → Generation). Buddy may come back to a station later in the Session for its next Exercise.
- The tag shows the station's current or next Exercise: the active one while logging there; else the first unlogged one there in Workout order; when all are done, the last one with ✓.
- Keyboard: the visible station tag is the focus target; names and order: see Accessibility Floor → Gym Room focus model. Enter walks there.
- States: later, next, target, active, done, skipped.
- Equipment without a sprite → generic "Apparat" sprite, same tag and behavior; two such Exercises share it only if they name the same machine.

**Exercise row**

- Reorder always via the ↑ / ↓ buttons ("Flytt opp" / "Flytt ned"); a drag handle is optional extra, never the only way.
- **Fjern**: a ≥ 44 px button on every row, named "Fjern Benkpress". Tapping it replaces the row's content in place with "Fjerne Benkpress fra Helkropp A?" [Behold] [Fjern]: Behold first (safe, ▶, initial focus), never a stacked dialog. Behold or Esc restores the row and returns focus to its Fjern; Fjern removes the Exercise and focus moves to the next row (or "Legg til øvelse" after the last).
- A Workout needs ≥ 1 Exercise: Fjern on the last remaining Exercise is never silently disabled; it answers in place with the reason ("En økt trenger minst én øvelse …", Voice and Tone) and focus returns to Fjern when it closes.

## State Patterns

| Surface | State | Treatment |
|---|---|---|
| Any | Cold load | Render from local data immediately; if none, room shell + Buddy idle + empty cream boxes, no spinner. |
| Any | Offline | Offline indicator in header; everything in **Offline → Works offline** keeps working. |
| Hjem | Layout (375 × 812; short phones ~667 px) | START ØKT always fully visible at 375 × 812; only shorter phones scroll: see `DESIGN.md` → Layout & Spacing → Phone. Mock: [`key-hjem.html`](mockups/key-hjem.html). |
| Hjem | Happy | Buddy waves, heart emote (happy greeting), encouraging line. |
| Hjem | Sad (whole Week without a Session with ≥ 1 logged Set, FR-19) | Buddy sits, half-closed eyes, ":(" emote (the only sad signal: Buddy → Mood); last Week shown as "Hvile" + moon; "Neste økt starter en ny rekke". Returns to happy as soon as a Session with ≥ 1 logged Set is saved; a zero-Set Session never changes Mood. |
| Hjem | First Week, no history | Calendar shows only the current Week; Buddy: "Første uke! Vi tar det i ditt tempo." |
| Hjem | Ukemål met this Week | Pips full, ★ on the Week; START ØKT stays (extra Sessions count, e.g. "4/3"). |
| Hjem | After a zero-Set finish | Buddy's zero-Set line (Voice and Tone) appears in his Speech box on Hjem once the dialog has closed; no heart emote; Nivå, XP bar and pips unchanged; START ØKT offers the same Workout again (a zero-Set Session does not advance the rotation). |
| Hjem | No Workout yet | START ØKT opens Plan. |
| Treningsrommet | Enter | Buddy stands at the entrance door (Gym Room → Start); NESTE marker over the station of Exercise 1; walk path ready; Logging sheet down until he arrives at a station. XP bar empty. (PRD FR-12 update: start at door.) |
| Treningsrommet | Walking | Walk path visible; sheet collapsed. |
| Treningsrommet | Resume after app closed | Reopening within 4 h returns to the same station with logged Sets intact (FR-21). |
| Treningsrommet | Stale Session (no activity for 4 h) | The Session auto-closes: logged Sets are saved, its duration ends at the last logged Set, and START ØKT is free again. It counts toward the Week it **started** in. On the next app open, Buddy asks in a Choice dialog: "Økta di fra i går står fortsatt åpen. Fortsett eller avslutt og lagre?" [Fortsett økta] [Avslutt og lagre]. Fortsett → back in the room at the same station; Avslutt og lagre → the normal Finish (combined celebration if ≥ 1 Set). Zero Sets logged → closed silently, as a zero-Set finish. |
| Logging sheet | First time for this Exercise | Reps 10, kg 0 (bodyweight allowed); Buddy's hint "Første gang! Velg en vekt som føles grei." in the caption strip's first line. |
| Logging sheet | Progression nudge | See **Buddy** → Progression nudge. |
| Logging sheet | Just logged | One status message (Accessibility Floor → Status messages → Set logged); Toast "Sett 1 logget · 60 kg × 8" (visual), XP pop, XP bar steps up, next Set prefilled. |
| Logging sheet | Invalid value | See Component Patterns → Stepper (below the table). |
| Logging sheet | Rest | Buddy sips; caption "Pust ut litt. Klar når du er."; optional count-up "Pause 0:45"; no countdown, no alarm. |
| Logging sheet | All Sets of this Exercise done | Next marker moves on; sheet stays until Buddy walks away. |
| Logging sheet | Save fails locally | Retry silently; the Set is never dropped; if still failing, Speech box: "Jeg fikk ikke lagret settet. Prøv igjen?" |
| How-To | Exercise without How-To | "?" hidden, or a "kommer snart" note in place of the animation; nothing broken or empty shown (FR-17). |
| How-To | Offline | Plays; How-To animations ship with the app. |
| Finish | Level-up (≥ 1 logged Set) | See Component Patterns → Level-up card and Gym Room → XP & Level. |
| Finish | Extra Sets beyond the plan | See Gym Room → XP & Level → Extra Sets. |
| Finish | Zero-Set finish | Garderobe or Back with 0 logged Sets → Choice dialog "Avslutte uten å logge noe?" [Fortsett økta] [Avslutt]. Avslutt → the dialog closes and the app goes to Hjem, where Buddy's zero-Set line (Voice and Tone) appears in his Speech box ([`key-finish.html`](mockups/key-finish.html) 03a–b). No XP, no Level, no Level-up card, no shaming. The Session stays in history, marked "Ingen sett", but fills no pip. |
| Finish | Ukemål reached / not yet | "Ukemålet er nådd: 3 av 3 denne uka" or "2 av 3 denne uka". |
| Finish | Partly finished Session (≥ 1 Set) | Counts toward Ukemål (FR-14) and still gives the full bar and the Level-up; unlogged stations listed as skipped, never as failures. |
| Plan | At rest | Split name, "Endre mål", Workouts with Exercise rows (↑ / ↓ / Fjern) and "Legg til øvelse"; the next Workout is tagged "Neste"; no START anywhere in Plan ([`key-plan.html`](mockups/key-plan.html)). |
| Plan | Fjern confirm / last Exercise in a Workout | See Component Patterns → Exercise row (below the table). |
| Plan | No Split chosen | Buddy: "Skal vi lage en plan?" + Endre mål. |
| Onboarding / Endre mål | Split options loading | Thinking indicator. |
| Onboarding / Endre mål | AI needs connection (FR-21) | Rule-based Split options still appear; Reality Check uses fixed questions; a Buddy line about needing a connection for personal wording. |
| Plan | Library search, no results | "Fant ingen øvelser. Prøv et annet ord eller fjern filteret." |
| Fremgang | No Sessions yet | Empty chart frames; Buddy: "Etter første økt tegner jeg den første streken." + START ØKT |
| Fremgang | One data point | Single square marker, no line. |
| Fremgang | Picked Exercise never logged | Empty chart frame; "Ingen sett for Benkpress ennå. Etter første sett tegner jeg streken." |
| Økt-detalj | Set edited or deleted | Delete asks first, in place in the same dialog ("Slette settet?" [Behold] [Slett]); charts and history update; earned XP is never taken back. |
| Buddy tab | Default | Buddy at 6× in the home room above four entries: Utseende, Rommet, Innstillinger, Premium. |
| Premium (mock-up) | Any action | Nothing is bought; a Speech box says "Premium kommer senere. Dette er bare en smakebit." |
| Onboarding | Left midway | Resumes at the same step (FR-1). |
| Onboarding | First launch offline | Step 1 keeps e-post + passord locally (Buddy: "Jeg lager kontoen din så fort vi har nett."); steps 2–6 run normally (rule-based Split options); a caption says "Kontoen lages når du er på nett igjen." The account is created silently on reconnect; if that fails (e.g. e-post in use), Buddy asks on next open with the field error below. Signing in to an existing account waits for connection. |
| Onboarding | Account error | Ink error line with "!" icon under the field: "Feil e-post eller passord."; focus moves to the field. |
| Onboarding | Missing answer on NESTE | See Component Patterns → Button primary and Information Architecture → Onboarding steps → 3 Dine mål. |
| Endre mål | Open | Onboarding steps 3–6 as "Endre mål · Steg 1 av 4" …, every answer prefilled from the current goals (Ukemål stepper, focus chips, equipment, Reality Check); Back returns to Plan without changes. |
| Endre mål | Goals changed, no new Split picked yet | Current Split stays active; history untouched (FR-2). |
| Rommet | Dark wall or dark floor chosen | Preview updates live; the rim follows Buddy → Rim (S4). |
| Innstillinger | Animasjoner | Defaults to the system's `prefers-reduced-motion`: on (full motion) unless the system requests reduced motion, then off; the user can override it here. Not offered in onboarding. |
| Innstillinger | Notification permission denied | Varsler toggle off with sub-line "Slått av i nettleseren." |
| Innstillinger | Vibration unsupported | Vibrasjon toggle hidden. |
| Innstillinger | Innsats scale | Segmented: RPE · Lett/middels/tung · 1–10. Default Lett/middels/tung. A change applies to new Sets; logged Sets keep the scale they were logged with. |
| Sync | Pending / failed | Silent retry; status only in Innstillinger → konto. |
| Focus | Any control | Focus ring per `DESIGN.md`. |

## Interaction Primitives

- **Tap / click to act.** Every tap is acted on within 100 ms, even during animations (NFR-1).
- **Joystick** (touch): hold the floor, drag, release; it floats under the finger; 8 directions, speed by drag distance.
- **Tap-to-walk**: tap a Machine Station, its tag, a Mini-map square or the Garderobe → Buddy auto-walks. Any walk takes at most 1.2 s regardless of distance. Touching the Joystick takes over.
- **Mouse**: click-to-walk only; no keyboard joystick (user decision).
- **Keyboard**: Tab follows reading order; Esc closes the top dialog or sheet. In the room, the full order is in **Accessibility Floor → Gym Room focus model**; Enter on a station walks there.
- **Speech box**: tap, Enter or Space to advance (▼).
- **Vertical scroll** on Hjem (short phones), Plan, Fremgang, Buddy. **No free panning** in the room; the camera follows Buddy, and also follows keyboard focus to the focused station or Garderobe (a cut, not a pan, under reduced motion).
- **Banned:** animations that block taps; confirmation before logging; forced rest or countdowns; long-press-only or swipe-only actions; hover-only affordances; dialog stacks; auto-playing How-To; leaderboards; red failure states; badge counts.

## Accessibility Floor

Behavioral. Visual contrast lives in `DESIGN.md` (WCAG 2.2 AA, computed).

- Conformance target: WCAG 2.2 AA. Page language: `lang="nb"`.
- **Live text only.** Every label, pixel font included, is live HTML text (no SVG or bitmap text). Source strings are sentence case with `text-transform: uppercase` for the look; decorative glyphs (▶ ▼ ☑ ★ ✓ ·) are `aria-hidden`; "×" is rewritten ("60 kilo, 8 reps"); selected state comes from `aria-checked` / `aria-pressed`, not from ▶.
- **Buddy** is an image named by Mood ("Buddy, glad" / "Buddy, litt trist"). The Emote bubble is a button named by its message ("Buddy har et tips"; the ":(" bubble: "Buddy har savnet deg").

**Gym Room focus model.** The visible station tags are the focus targets (never a visually hidden list), so sighted keyboard users see what they focus. Tab order: Back → stations in the Workout order of their first Exercise, each station once even when it serves several Exercises; each is named by the Exercise its tag shows ("Knebøy, øvelse 2 av 6, neste" / "…, ferdig" / "…, hoppet over"), and a shared station adds its equipment and other Exercises with their state ("Skulderpress, øvelse 3 av 6. Knebøystativ, også Knebøy, ferdig"), so every Exercise stays reachable and announced even though the equipment appears once → Garderobe ("Garderobe – avslutt økta") → Emote bubble (when present) → Speech box "Neste melding" (while ▼ shows) → Logging sheet (when up). Enter on a station walks Buddy there; on arrival focus moves to the Logging sheet title; when the sheet collapses because Buddy walks away, focus moves to the destination station. The camera scrolls to the focused element (instant under reduced motion), with scroll padding equal to their size so the room header, Joystick and sheet never cover it. Joystick, Mini-map, Edge chip, Next marker and walk path are `aria-hidden` and out of the tab order; the station list plus click-to-walk is a complete alternative to the Joystick.

**Focus on change.**

| Event | Focus goes to |
|---|---|
| Dialog opens (Choice dialog, How-To) | The first (safe / cancel) option or "Lukk"; trapped; returns to the invoker on close |
| Sheet opens (Logging, Picker, Exercise library) | Its title; Picker starts on the current choice |
| Logging sheet collapses | The destination station |
| Finish | The Level-up card heading "Økt fullført!" (or Hjem `<h1>` after a zero-Set finish; the kind line in the Speech box is the one status message) |
| Fjern in Plan | Behold in the in-place confirmation; after Behold / Esc back to that row's "Fjern"; after Fjern the next row (or "Legg til øvelse") |
| Onboarding step change, tab switch, new screen | The view's `<h1>`; each view has its own document title |
| Invalid input on a primary action | The first invalid field or unanswered group |

**Status messages.** One polite `role="status"` region per screen; **one announcement per event**, never stacked:

| Event | Announcement |
|---|---|
| Set logged | "Sett 1 logget, 60 kilo, 8 reps. Pluss 15 XP." (Toast, XP pop, heart and Buddy's praise are not announced separately) |
| Finish + Level-up | "Økt fullført. Nivå 5! Pluss 350 XP." (one message for the combined card) |
| Zero-Set finish | Buddy's kind line only |
| New Buddy message (Hjem, nudge, Reality Check) | The message once, all ▼ pages joined |
| Offline / back online | "Frakoblet. Alt lagres lokalt." / "Tilkoblet igjen." (once per change) |
| Sync | Not announced (status in Innstillinger → konto) |
| Library search | Result count ("12 øvelser" / "Fant ingen øvelser …") after typing pauses |
| Thinking indicator | "Buddy tenker …" once |
| Rest count-up "Pause 0:45" | Never announced |

Anything a Toast says is also reachable elsewhere (the offline text behind the Offline indicator); timing: Component Patterns → Toast.

**Forms.** Each question is a `fieldset` with a visible `legend`; fields have visible labels. Errors are ink text with a "!" icon, wired with `aria-invalid` and `aria-describedby`; never color alone. Primary buttons are never disabled for missing input (focus moves to what is missing). Identity fields carry `autocomplete`; paste and password managers always work.

**Tables and charts.** Streak calendar is a `<table>`: day headers are abbreviations with full names (`<abbr title="tirsdag">T</abbr>`), cells are named with date and state ("Tirsdag 17. nov, trent"; "…, hvile"; "…, i dag"; "…, kommer"), and the row header reads "Uke 46: 4 av 3, ukemål nådd ★" (★ read as "ukemål nådd"). Each chart has a text summary and a "Vis som tabell" view (Component Patterns → Progress chart); tooltips open on focus, are dismissible with Esc and persist. Steppers are spinbuttons with value and unit; the XP bar has `aria-valuetext`.

**Motion.** OS reduced motion **or** the Animasjoner toggle (Innstillinger; defaults to the system setting) stops every loop on a readable frame; walks become instant moves; the camera cuts instead of panning; XP pops appear static. With motion on: blinking UI cues (▼, target brackets, block caret, NESTE arrow bob) stop after 5 s; every blink and twinkle is ≤ 2 Hz and nothing ever exceeds 3 flashes per second.

**Reflow and zoom.** Every screen works at 320 CSS px wide and at 200 % text size without horizontal page scroll, clipped text or lost controls (the room scene is a camera view, not a scrolling page). A speech page holds two lines at default text size on Hjem; at larger text the message re-paginates into more ▼ pages, never clipped. The Logging sheet never hides LOGG SETT. Orientation is never locked. Rules and tokens: see `DESIGN.md` → Layout & Spacing → Reflow and zoom.

- Hit areas ≥ `{spacing.hit-min}` including outlines (including How-To "?", Set pips, Emote bubble, Mini-map squares, station tags, "Bytt ▶", Offline indicator, Fjern on Exercise rows). Repeated buttons carry the item in their name ("Fjern Benkpress"; ↑ / ↓ as "Flytt Benkpress opp" / "Flytt Benkpress ned"). Meaning never rides on color alone (✓, ★, ▼, ▶, moon, "Hvile", "På"/"Av", the active-tab bar).
- Sound and vibration are never the only feedback.

## Buddy

Buddy sits between self and companion, leaning toward workout buddy or personal trainer (PT): encouragement, motivation and the occasional progression tip. Reference: [`buddy-1.html`](mockups/buddy-1.html) option A Kapsel + S1–S5 (superseded parts: `DESIGN.md` → Brand & Style).

| Aspect | Rule |
|---|---|
| Look | Option A Kapsel; visual spec in `DESIGN.md` → Components → Buddy. Same look on Hjem and in the room (FR-3). |
| Customization (FR-3) | Slots: hår (+ pannebånd on/off), ansikt (øyne, kinn, bart, briller), kroppsfarge (5 skins), bein + sko. Body and name are the same for all; the gender choice only adjusts which hair presets are offered first. Clothes = Premium mock-up. Facial details read mainly at 6×. |
| Poses | Idle (breathe, 1.6 s) · walk (0.5 s) · lift (1.2 s) · cheer (0.7 s) · sip (rest) · sit (sad). 2 frames each, stepped. Walking left mirrors the 3/4 view. |
| Idle life (S2) | Blink every ~4 s, rare glance. |
| Signature item (S1) | Mint water bottle; Buddy sips during rest between Sets; stands on the floor on Hjem. |
| Mood (FR-19) | Happy by default. Sad only after a whole Week (Mon–Sun) without a Session with ≥ 1 logged Set (a zero-Set Session does not count); never before the first full Week after sign-up. Eyes carry the Mood (S3): ^ ^ happy, half-lidded sad. Sad = sitting + ":(" emote bubble (S5). That is the only sad signal: the room, lamp and window never change with Mood, and the window sky stays real-time. Body size never changes. The sad greeting is a warm "jeg har savnet deg", never blame. |
| Strength effect (FR-4) | After a Session with ≥ 1 logged Set: 1 px golden glow (`{colors.xp}`) from the Garderobe rug through the Finish screen; never on Hjem. Base shape on Hjem unchanged. |
| Rim (S4) | 1 px `{colors.buddy-rim}` outside the outline whenever the wall **or** the floor of the room is a dark option, and always over bars and wall tops (`DESIGN.md` → Colors → Rim rule). Automatic; the same rule applies to Machine Station sprites. |
| Emotes (S5) | "!" progression tip · heart after a Set or as the happy greeting on Hjem · ":(" sad Mood. The room stays text-free; tap opens the message. |

**Messages.** Categories, each drawn from the reviewed set: greeting (happy), greeting (sad), Set logged, rest, progression nudge, Reality Check, thinking, Finish feedback (per answer), zero-Set finish, stale Session question, streak milestone (every 4 Weeks: 4, 8, 12, 16 …), offline / needs connection. Never the same line twice in a row.

**Progression nudge** (PRD update, see Open Items). Rule: the **heaviest Set** of an Exercise decides. If the heaviest weight logged for that Exercise is the same in two consecutive Weeks, the nudge triggers. **Step by equipment:** +2.5 kg on barbell, machine and cable; +1 kg on dumbbell. **Suppressed** when the heaviest Set of the last Session was rated very hard (RPE ≥ 9.5; 9–10 on the 1–10 scale; "Tung" on the Lett/middels/tung scale); Sets without an Innsats rating never suppress it. On the next Session, at Set 1 of that Exercise: "!" emote on arrival; Speech box "Du har tatt 60 kg to uker på rad. Klar for 62,5 kg i dag?"; kg stepper prefilled with the stepped-up weight and a "ny!" tag; the nudge Segmented "62,5 kg · ny!" / "Behold 60 kg" (one tap); caption "Du velger. Begge gir like mye XP." Same XP and the same warm reaction either way. At most once per Exercise per Session.

## Gym Room

Composition: **Hjørnestua**, a 3/4 Animal Crossing-style room in Pikselstua pixel art. Key screen: [`key-gym-room.html`](mockups/key-gym-room.html) (phone at a station in the nudge state; desktop with the docked 360 px sheet and no rail). Style references: [`gym-room-2-oldschool.html`](mockups/gym-room-2-oldschool.html) column 01 Pikselstua (frames a–d), [`gym-room-1.html`](.working/gym-room-1.html) V2 Hjørnestua (composition, exploration), and [`color-themes-1.html`](mockups/color-themes-1.html) column 01 panel b (superseded parts: `DESIGN.md` → Brand & Style).

| Aspect | Rule |
|---|---|
| Generation (FR-12) | **One Machine Station per equipment item** the Workout uses, placed in the Workout order of each item's first Exercise, between the entrance door (start end) and the Garderobe (far end). Exercises on the same equipment share that one station, so each piece of equipment appears once and the room stays clean (Helkropp A: 6 Exercises, 5 stations; Knebøy and Skulderpress share the Knebøystativ). The station art comes from the equipment type: one sprite per type (see Exercise → sprite below). The tag shows the station's current or next Exercise and its number; "Øvelse n av N", the Mini-map (one square per Exercise) and XP still count Exercises. Two Exercises on the same equipment type but on different physical machines (e.g. two cable stations) still share one station. |
| Revisits | Buddy may return to a shared station later in the Session for its next Exercise; the NESTE marker and the tag then point there again. Order stays free (FR-13). |
| Camera | The room is wider than the screen when the Workout has more stations than fit. The camera follows Buddy and keyboard focus (it scrolls to the focused station or the Garderobe; instant under reduced motion); edge fade + Edge chip ("N til") + Mini-map signal more room. |
| Start | Buddy stands at the **door** (the room's entrance, in the back wall at the start end) with the Logging sheet down; the NESTE marker points at the station of Exercise 1. The Garderobe sits at the far end of the room, opposite the door. (PRD FR-12 update: start at door, not station 1.) |
| Movement | Joystick (primary on touch) + tap-to-walk shortcut (all devices). Together these are how the user "drags the Avatar" (FR-13). Any order; skip freely (FR-13). |
| Arrival | Buddy steps into the station. On a phone its Exercise boxes pop up under the tag (pick one to open the Logging sheet); docked, the sheet opens on its own. |
| Layout | **Zig-zag**: every second station stands on a front row 72 art px further down the floor; stations are 40 art px apart along the room (closer than whole slots), the door and the Garderobe stay on the back wall. Each tag sits under its own machine. |
| Floor props | Mats, plants, kettlebells, dumbbells and medicine balls at seeded-random spots on the floor (the same for a Workout every time), never on a machine, a tag, the door, the Garderobe or Buddy's walking lines. Decorative. |
| Logging loop | LOGG SETT → Buddy lifts/cheers + heart → XP pop → XP bar steps up → next Set prefilled → rest (sip). |
| Machine taken | Walk to any other station; come back later. |
| How-To | "?" on the sheet → How-To view; values kept. See How-To content below. |
| Finish (FR-14) | The **Garderobe**: an opening in the back wall with a mint rug and the sign "GARDEROBE · FERDIG". Walk in or tap it. All done → Buddy cheers on the rug with the strength glow, walks out → Finish. Stations left (≥ 1 Set logged) → Choice dialog "Avslutte økta nå? …" [Fortsett økta] [Avslutt og lagre]. No Set logged → zero-Set dialog (State Patterns → Finish). |
| Finish animation | ≤ 2 s; any tap skips to the Finish screen. |
| Skipped | Unlogged stations at finish are saved as skipped, not failed (FR-13). Skipping never blocks the Level-up, as long as ≥ 1 Set was logged. |
| Stale Session | See State Patterns → Treningsrommet / Stale Session. |
| List view | Not built (FR-16 note), but the Logging sheet is self-contained so a plain list can reuse it. |

Finish screen — **one combined celebration** with one jingle ([`key-finish.html`](mockups/key-finish.html)): Level-up card "ØKT FULLFØRT! NIVÅ 5!" · summary with the **actual logged Set count, extras included**, consistent with the XP total; skipped Sets are not counted (format and XP example: `DESIGN.md` → Components → Level-up card) · Ukemål line · "To raske spørsmål" (Hvordan føltes økta? Lett · Passe · Tung; Hvordan var energien? Lav · Grei · Høy) · Buddy's feedback · FERDIG → Hjem (XP bar empty again, "Nivå 5"). Shown only when ≥ 1 Set was logged.

**XP & Level** (PRD update, see Open Items). One **Level = one finished planned Workout with ≥ 1 logged Set**.

| Rule | Value |
|---|---|
| Earn | XP per logged Set (+15 XP) fills the XP bar across the Session; reaching the Garderobe adds the finish bonus and completes the bar → Level-up (+1 Nivå). |
| Bar size | Sized per Workout so finishing always completes it: planned Sets × 15 + a finish bonus of 50. Before the Garderobe the fill caps at total − bonus. |
| Skips | The finish bonus always fills whatever is left, so skipped Exercises or an early "Avslutt og lagre" never block the Level-up. |
| Level-up needs ≥ 1 Set | A zero-Set finish gives a kind Buddy line, no XP, no Level, no Level-up card and no shaming. |
| Never punish | XP is never taken away (not for skips, edits, deletes or a missed Week); the bar never drains. Keeping the weight after a nudge gives the same XP. |
| Between Workouts | Bar empty; HUD shows the current Nivå ("Nivå 4", "til nivå 5"). Start level: Nivå 1. |
| Extra Sets | Sets beyond the plan earn +15 XP each and pop "+15 XP"; the bar does not overflow (it is already at its pre-Garderobe cap or fills toward it); the Finish total shows the real XP including extras. The Level still rises by exactly 1. |

**Exercise → sprite.** One sprite per equipment type (station rule: Generation above). The example full-body Workout needs five sprites and five stations for its six Exercises:

| Sprite | Exercises |
|---|---|
| Benk med stang | Benkpress |
| Knebøystativ | Knebøy, Skulderpress (stang) — one shared station |
| Manualstativ | Bicepscurl and other dumbbell Exercises |
| Nedtrekksapparat | Nedtrekk |
| Kabelapparat | Triceps pushdown and other cable Exercises |

Library Exercises map to a sprite via their equipment type; the full library mapping and any further sprites (e.g. leg press, other machines) follow the same one-sprite-per-equipment-type rule as needed. An Exercise whose equipment has no sprite yet uses the generic "Apparat" sprite at runtime (`DESIGN.md` → Machine Station).

**How-To content.** How-To exists at launch for one example full-body Workout: Benkpress (stang), Knebøy (stang), Skulderpress (stang), Bicepscurl (manualer), Nedtrekk (maskin), Triceps pushdown (kabel). Every other Exercise has no "?" (hidden) or a "kommer snart" note, per FR-17.

## Room Customization

Under **Buddy → Rommet**. Applies to both the Hjem room and the Gym Room. Changes only the room — wall, floor, furniture; UI chrome stays Kanelhøst. Plain color swaps are free; patterned walls/floors and furniture are Premium (mock-up). Values in `DESIGN.md` → Colors → Room options; the source walls and floors are the five columns of [`color-themes-1.html`](mockups/color-themes-1.html).

| Item | Rule |
|---|---|
| Wall color | Free. 5 plain color options (Kanelhøst default, Pikselstua, Skogshytta, Bærkveld, Nattøkt). |
| Floor color | Free. 5 plain color options, independent of the wall. |
| Wall / floor patterns | Premium (mock-up): patterned wall and floor designs (e.g. tapet, fliser, parkett-mønster). Shown with a PREMIUM tag; tap opens Premium. |
| Furniture | Premium (mock-up). Catalog: Sofa, Stol, TV. Shown with a PREMIUM tag; tap opens Premium. |
| Preview | Live preview with Buddy in the room; saved on tap. |
| Window | Sky follows real local time (`{colors.sky-day}` · `{colors.sky-evening}` · `{colors.sky-night}`); not customizable; never signals Mood (Buddy → Mood). Switch times: day 07–18, evening 18–21, night 21–07. |
| Buddy and machines | Rim: see Buddy → Rim (S4). |
| Swatch names | "Vegg: Skogshytta, valgt"; "Gulv: Nattøkt"; Premium items add "– Premium". |

## Sound, Haptics & Motion

Sound effects and vibration are both **on by default**, each with its own mute in Innstillinger (Lyd, Vibrasjon). Animasjoner: see State Patterns → Innstillinger / Animasjoner.

| Event | Sound | Vibration |
|---|---|---|
| Set logged | Short pip | One light tap |
| XP pop | Soft coin blip | — |
| Finish + Level-up (one combined celebration) | One cheer jingle | Double tap |
| Zero-Set finish | — | — |
| Progression nudge ("!") | Soft chime | — |
| Button press | — | — |

Motion rules: stepped 2–6-frame loops, no smooth tweening of pixel art, never blocks a tap (NFR-1). Blink limits and reduced motion: see Accessibility Floor → Motion. Sound never plays before the first user tap in a session (browser rule).

## Notifications

Only positive pushes, and only one kind (user decision):

| Rule | Value |
|---|---|
| Allowed | One positive start-of-week message, at most one per Week. Nothing else: no reminders, no missed-workout, no streak-at-risk, no badges. |
| Timing | Monday 08:00 local |
| Opt-in | Buddy asks after the first finished Session: "Vil du ha en hilsen fra meg hver mandag?" [Ja takk] [Nei takk]. Varsler toggle in Innstillinger. |
| Copy (rotating, reviewed set) | "Ny uke! Buddy har vannflaska klar." · "God mandag, John! Klar for en ny uke sammen?" |
| Tone check | Same message whether last Week was full or empty. |

PWA push on iOS needs a home-screen install; the architecture decides.

## Offline

FR-21. The gym often has no signal; logging never depends on the network.

| Works offline | Needs connection |
|---|---|
| Hjem, Mood, streak (local data) | Creating the account on the server (queued until the connection returns) |
| The whole onboarding, steps 1–6 (account details kept locally, except the password) | Signing in to an existing account |
| Start a Workout, walk, log, edit/delete Sets, finish, XP, Level | AI personalized wording in Reality Check and Split options |
| Split options from templates (rule-based, FR-8) | Sync to other devices |
| Plan editing, Fremgang, Buddy look, Rommet | — |

Treatment: Offline indicator (its explanation always reachable by tapping it) + one Toast and one status message per offline period; no blocking banners; queued data is synced silently on reconnect; a pending account needs one step: Buddy asks for the password once more (it is never stored on the device), then the account is created; no logged Set is ever lost, even if the app is closed.

## Responsive & Platform

| Width | Layout unless noted |
|---|---|
| < 600 px (phone) | Single column, bottom Tab bar, room scene full width. Short phones scroll (decided). |
| 600–1023 px (tablet) | Wider layout: Hjem puts the scene left and the Ukemål card + START ØKT right; room shows more stations; bottom Tab bar stays. |
| ≥ 1024 px (desktop) | On the tab views the Tab bar becomes a left rail (hidden views: Information Architecture → Navigation rules). The Logging sheet docks as a right panel beside the room and stays up between stations; click-to-walk, Joystick hidden. Visual spec: `DESIGN.md` → Components → Tab bar, Logging sheet. |
| Viewport height < `{spacing.bp-short}` (landscape phone, 200 % zoom) | Logging sheet docks beside the room, full height, LOGG SETT sticky. |

Pixel art scales by whole numbers only; text and its boxes follow the user's text size and zoom. Orientation is never locked. Not a native app (PRD §6.2).

## Inspiration & Anti-patterns

- **Lifted from Animal Crossing:** rounded, lovable bodies and the 3/4 living-room composition (Hjørnestua).
- **Lifted from SNES cozy farm-sims:** Pikselstua — chunky pixels, warm outlines, notched RPG text boxes with ▼ and ▶ cursor. See [`gym-room-2-oldschool.html`](mockups/gym-room-2-oldschool.html).
- **Lifted from Mii / Club Penguin (PRD):** a simple, customizable character that is clearly yours.
- **Lifted from Duolingo's owl (brief):** a reason to come back that feels good.
- **Lifted from Hevy and Strong (research):** streak calendar; "as few presses as possible" — a prefilled Set is one tap.
- **Kept as register, rejected as look — Kosekrok** (soft vector pastel): its warmth stays, its visuals were superseded by Pikselstua. See [`directions-1.html`](.working/directions-1.html).
- **Rejected:** Arkadepuls (loud arcade), Eventyrbok (storybook trail), Ren Lek (clean tiles); the trail-style map; Kosegulvet (top-down) and Dukkehuset (side cutaway) rooms; Lommespillet 8-bit with D-pad tile steps (slow); Polygonstua low-poly; Buddy B Chibi and C Plysjegg; Pikselstua baseline, Skogshytta, Bærkveld and Nattøkt as the UI palette ([`color-themes-1.html`](mockups/color-themes-1.html)); free-dragging the Avatar sprite with a finger (FR-13's "drag" is met by Joystick + tap-to-walk); a room, lamp or window cue for sad Mood; dark mode.
- **Rejected always:** guilt or pressure notifications, red failure marks, leaderboards, punishing body changes, the game slowing logging.

## Key Flows

### UJ-1. John's first Session (John, 18, new to the gym, first launch)

1. John opens RepRoute and creates an account (Steg 1).
2. Buddy waves at 6×; John picks gender, body color, hairstyle and face, and types "John" (Steg 2).
3. Dine mål: Helt ny · Bygge muskler · Bein + Rygg · 3 økter. He taps NESTE before picking a focus; keyboard focus jumps to the fokus chips, which show "Velg minst ett fokus". He picks one and continues (Steg 3).
4. He ticks the machines his gym has (Steg 4).
5. Buddy asks about job, weekends, kids, school. Weekends are busy; Buddy suggests 2 økter, John keeps 3 (Steg 5).
6. Buddy thinks, then shows Split options. John picks Helkropp A/B and removes one Exercise (Steg 6).
7. He taps START ØKT. The Gym Room opens with Buddy at the door and the NESTE marker over Benkpress (station 1). He taps it; Buddy walks there and the sheet slides up, prefilled.
8. He taps LOGG SETT. Buddy lifts and cheers, a heart and "+15 XP" rise, the XP bar steps up, Set 2 is prefilled, Buddy sips while John rests.
9. The Knebøystativ is taken: John taps Nedtrekk; Buddy walks there; later John sends Buddy back to Knebøy. Knebøy and Skulderpress share the one Knebøystativ, so after Knebøy its tag switches to "3 Skulderpress" and he logs it at the same station.
10. After the last Exercise the NESTE marker points at the Garderobe at the far end of the room, opposite the door he came in by; John taps it.
11. **Climax:** Buddy steps onto the mint rug, the last segment of the XP bar fills, he cheers with a golden glow and walks out through the Garderobe — one combined celebration with one jingle: ØKT FULLFØRT! NIVÅ 2! "+320 XP".
12. Two quick questions (Passe · Høy), Buddy's kind feedback; FERDIG → Hjem: happy Buddy, "Nivå 2" with an empty bar, first pip filled.

Failure: no signal at first launch → onboarding runs anyway; when the connection returns, Buddy asks John to type his password once more and the account is created. Signal drops mid-session → nothing changes, Sets save locally (FR-21). App closed at the gym → reopening within 4 h resumes at the same station; later, the Session has auto-closed and Buddy asks "Fortsett eller avslutt og lagre?". AI unavailable at steps 5–6 → fixed questions and rule-based Splits, Buddy notes he needs a connection for the personal touch. John walks into the Garderobe without logging anything → "Avslutte uten å logge noe?"; Avslutt → Hjem, where Buddy's kind line appears in his Speech box; no XP, no Level.

### UJ-2. John comes back (John in Week 48, his fourth Week since signing up in Week 45; Ukemål 3)

Numbers follow [`key-hjem.html`](mockups/key-hjem.html): Nivå = 1 + finished Sessions with ≥ 1 Set, and the A/B rotation alternates per finished Session.

1. John opens the app on Thursday of Week 48; Hjem renders instantly from local data, with START ØKT visible without scrolling.
2. He sees Buddy with Nivå 9 and an empty XP bar ("til nivå 10"), the Ukemål card, the 4-Week streak calendar (Week 45 "Hvile": he signed up but started training in Week 46; Weeks 46 and 47 "3/3 ★"; Week 48 "2/3") with "2 uker på rad" and START ØKT ("Neste: Helkropp A", after 8 Sessions).
3. **Climax:** Because John has trained this Week ("2 av 3 økter denne uka"), Buddy waves with a heart: "Hei John! Én økt til, så er ukemålet i boks." **Sad branch:** Weeks 45 "3/3" and 46 "4/3", all of Week 47 missed, and nothing yet on Monday of Week 48 ("0 av 3 denne uka"). John sees Nivå 8 ("til nivå 9", 7 Sessions), "Neste: Helkropp B", and Buddy sits with half-closed eyes and a ":(" emote: "Hei John, savnet deg! Klar for en rolig økt?" — Week 47 shows "Hvile" with a moon, the streak line reads "Neste økt starter en ny rekke" and "Beste rekke: 2 uker".
4. He taps START ØKT and continues from UJ-1 step 7. Buddy is happy again as soon as the Session is saved; in the happy branch this third Session reaches the Ukemål and gives Nivå 10 ([`key-finish.html`](mockups/key-finish.html)).

Edge case: a new job → Plan → Endre mål (the onboarding goal steps, prefilled with his current answers) → he steps Ukemål down to 2 → Utstyr and Hverdagen din (prefilled) → Buddy thinks → new Split options; the current Split stays until he picks; history is untouched (FR-2).

### UJ-3. Streak milestone (John, Week 4, Thursday evening)

1. John finishes his third Session of the Week (UJ-1 steps 7–11).
2. Finish shows "Ukemålet er nådd: 3 av 3 denne uka".
3. FERDIG → Hjem: the Week row fills with ★; the streak line reads "4 uker på rad".
4. **Climax:** Buddy cheers twice with hearts: "Fire uker på rad, John! Nå er det en vane." Milestones every 4 Weeks (4, 8, 12, 16 …), each with its own reviewed line.
5. No push, no extra reward beyond Buddy's cheer.

Failure: the next Week ends empty → no "streak broken" message; "Beste rekke: 4 uker" and "Neste økt starter en ny rekke".

### UJ-4. First progression nudge (John, Week 3, at the gym)

1. John starts Helkropp A and taps Knebøy (barbell, so the step is +2.5 kg); Buddy walks there.
2. On arrival a "!" pops above Buddy; the sheet slides up with 62.5 kg prefilled ("ny!").
3. Buddy: "Du har tatt 60 kg to uker på rad. Klar for 62,5 kg i dag?" — nudge Segmented "62,5 kg · ny!" / "Behold 60 kg"; "Du velger. Begge gir like mye XP."
4. **Climax:** John taps LOGG SETT at 62.5 kg; Buddy lifts, cheers, "+15 XP" and hearts: "Sterkt sett! Du bestemmer tempoet." Set 2 is prefilled at 62.5 kg.
5. Days later in Fremgang, the Knebøy line steps up.

Alternative: he taps "Behold 60 kg" → same XP, same warm line, no repeat this Session.

### UJ-5. Sofa progress check (John, Sunday evening on the sofa)

1. John opens the app; the Hjem window shows an evening sky.
2. He taps "Fremgang ▶".
3. Fremgang shows Nivå 17 (16 økter fullført) and the Knebøy chart.
4. He taps "Bytt øvelse" and picks Benkpress.
5. **Climax:** the stepped line climbs "+10 kg på 6 uker"; under the bars: "16 økter på 6 uker. Ukemålet nådd tre uker på rad."
6. He taps a history row and fixes a mistyped Set in Økt-detalj (FR-15).
7. He goes back to Hjem; Buddy blinks at him.

Empty: before the first Session, Fremgang shows the empty state with START ØKT.

## Requirement Trace

| FR / NFR | Where |
|---|---|
| FR-1 | Onboarding step 1; Offline |
| FR-2 | Plan → Endre mål; UJ-2 edge case |
| FR-3 | Onboarding step 2; Buddy; Buddy tab |
| FR-4 | Buddy → Strength effect; Finish; Gym Room → XP & Level |
| FR-5, FR-6, FR-7 | Onboarding steps 3–5 |
| FR-8, FR-9, FR-10, FR-11 | Onboarding step 6; Plan; Exercise row |
| FR-12, FR-13, FR-14 | Gym Room; UJ-1 |
| FR-15, FR-16 | Logging sheet; Set pip; Innstillinger |
| FR-17 | How-To button / view; Gym Room → How-To content |
| FR-18, FR-19 | Hjem; Buddy → Mood; UJ-2 |
| FR-20 | Fremgang; UJ-5 |
| FR-21 / NFR-3 | Offline |
| FR-22 | Premium card; Rommet patterns and furniture |
| NFR-1 | Interaction Primitives; Sound, Haptics & Motion |
| NFR-2 | Foundation; Responsive & Platform |
| NFR-4, NFR-6 | How-To view; Voice and Tone |
| NFR-5 | Innstillinger (privacy note) |

## Open Items

### PRD updates to carry back (via bmad-prd Update) — done 2026-12-04

All accepted by the user (2026-11-24; items 13–19 and the additions to 2, 3, 7 and 9 on 2026-11-26). **Carried into the PRD on 2026-12-04** (FR-1–22 updated; new FR-23 progression nudge, FR-24 room customization, FR-25 Mini-map, FR-26 XP & Level, FR-27 weekly greeting, FR-28 sound/vibration/animations; UJ-3–5; NFR-7 language). Kept here as a record.

1. **FR-13 / UJ-1 "drag the Avatar"**: the virtual Joystick + tap-to-walk (click-to-walk on desktop) counts as dragging the Avatar.
2. **Glossary "Gym Map — top-down room"**: rename the term **Gym Map → Gym Room** (UI "treningsrommet"); Hjørnestua 3/4 room replaces top-down; wider than the screen, camera follows Buddy.
3. **XP/Level model** (closes PRD §8 Q8): one Level = one finished planned Workout with **≥ 1 logged Set**; XP per logged Set fills the bar across the Session; the finish bonus completes it → +1 Nivå. Bar sized per Workout; skips never block the Level-up; XP is never taken away. Zero-Set finish: kind Buddy line, no XP, no Level. Extra Sets earn XP shown in the Finish total; the Level stays +1. Finish and Level-up are one combined celebration.
4. **FR-18 streak calendar**: add the Weekly-Goal-based streak calendar (last 4 Weeks) to Hjem.
5. **FR-3 gender wording**: Buddy's body and name are the same for all; the gender choice only adjusts hair presets.
6. **FR-22 / §6.2 room designs**: plain wall/floor colors are free; patterned wall/floor designs and furniture (Sofa, Stol, TV) are Premium mock-up.
7. **FR-12 start position**: Buddy starts at the door (entrance) of the Gym Room, not at Machine Station 1; the Garderobe sits at the far end, opposite the door.
8. **FR-16 Effort**: a third scale; the user chooses RPE, Lett/middels/tung or 1–10 in Innstillinger. Effort is **optional per Set** (logging stays one tap).
9. **Progression nudge** (new FR): the heaviest Set of an Exercise decides; same heaviest weight in two consecutive Weeks → Buddy suggests a step up at Set 1 (+2.5 kg barbell, machine, cable; +1 kg dumbbell), with "Behold" and equal XP; suppressed when that heaviest Set was rated very hard. Needs a reviewed message set (no medical advice).
10. **How-To list** (closes PRD §8 Q1): Benkpress (stang), Knebøy (stang), Skulderpress (stang), Bicepscurl (manualer), Nedtrekk (maskin), Triceps pushdown (kabel); others hidden or "kommer snart" (FR-17).
11. **Room customization** (new feature): Buddy → Rommet; recolors the room only, both rooms, UI chrome stays Kanelhøst.
12. **Avatar "round" → "rounded"** in FR-3 and the glossary (oblong Kapsel Buddy). Facial details read only at 6×; keep the launch cosmetics set small (art cost = hair × view × pose).
13. **Stale Session** (FR-14 / FR-21): a Session with no activity for 4 h auto-closes and saves; it counts toward the Week it started in; on next open Buddy asks "Fortsett eller avslutt og lagre?".
14. **FR-1 offline onboarding**: onboarding can run fully offline; the account is created when the connection returns.
15. **FR-1 login**: e-post + passord only in the prototype; magic link / one-time code later.
16. **Finish sign**: the finish line is the Garderobe, signed "GARDEROBE · FERDIG".
17. **Mini-map** (new): kept as a tappable progress strip with ≥ 44 px targets and icons for done / next; one square per Exercise.
18. **FR-12 room generation**: one Machine Station per equipment item, not per Exercise; Exercises on the same equipment share it (one sprite per equipment type, equipment appears once), and Buddy may revisit a station in the same Session.
19. **Starting a Session**: only from Hjem (START ØKT, or another Workout via "Bytt ▶"); Plan has no start action. Endre mål (FR-2) reuses the onboarding goal steps, prefilled.

Also not in the PRD (carry back as notes): sound and vibration with mutes, the single weekly push, the rest state (S1), Effort placement on the Logging sheet, the ":(" sad emote, the Animasjoner toggle (Innstillinger, defaults to system reduced motion), the new journeys UJ-3, UJ-4 and UJ-5, and the "Bytt" link (partly answers PRD Open Q3).

### Changes after the first phone test (2026-12-11)

Made in the build after Jens tested Story 1.8b on a real phone; the rows above carry the rules.

- **Zig-zag room** with floor props, so the room no longer feels empty when the sheet is down.
- **Fixed-height phone sheet** that never scrolls and never covers the machine in use; Buddy's first-time hint moved into the caption strip.
- **Exercise boxes** on arrival (and "Avslutt økta" under the Garderobe): the sheet no longer pops up on its own on a phone, so walking is never interrupted.
- **Floating Joystick**: appears under a held finger, see-through, 128 px, speed by drag distance (max 400 px/s); Buddy roams the whole visible floor. The Innstillinger → Styrespak side setting is no longer needed (removed here; Story 7.4 in `epics.md` and the architecture's device-local list still name it).
- After a Joystick stop the camera stays on Buddy (it no longer pans to the tag he left).

### Open Questions

1. Full Exercise → sprite mapping for the ~30–40 library Exercises, and which extra equipment sprites that needs beyond the five.
2. "Very hard" thresholds that suppress the nudge on each Innsats scale (drafted in **Buddy → Progression nudge**).

### Later (deferred by the user)

- Magic-link or one-time-code login as an alternative to e-post + passord.

### Build checks

- Pixelify Sans: verify glyph coverage for æ ø å Æ Ø Å at build, and that Ø and Å read clearly at `pixel-label` (14 px cap); numerals never use the pixel font (see `DESIGN.md` → Typography).
- Every screen at 320 CSS px wide, at 200 % text size and on a landscape phone (e.g. 812 × 375): no horizontal page scroll, no clipped text, LOGG SETT always visible.
- Focus ring visible on every room wall and floor option; keyboard-only and screen-reader pass through a full Session (station → log → Garderobe → Finish), including a shared station visited twice.
- Hjem at 375 × 812 with the longest streak line and Speech text: START ØKT fully visible without scrolling (Pixelify Sans and real text metrics may differ from the Verdana-fallback mock).
