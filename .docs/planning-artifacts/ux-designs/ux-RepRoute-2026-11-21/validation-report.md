# Validation Report — RepRoute

- **DESIGN.md:** `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md`
- **EXPERIENCE.md:** `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/EXPERIENCE.md`
- **Run at:** 2026-11-24

## Overall verdict

The pair is a usable downstream contract. Every `{token}` reference in both spines resolves, the 45 components match one to one across DESIGN.md.Components, the frontmatter and EXPERIENCE.md.Component Patterns, all five journeys have a protagonist, numbered steps, a climax and a failure path, and nothing contradicts the canonical memlog decisions. The weak spots are rule edges in the new XP/Level model (zero-Set finish, extra Sets, abandoned Sessions), a few behaviours that no component spec covers (Workout picker, Exercise library, Set rows in Økt-detalj, desktop rail and docked sheet), and the main mock (`app-pikselstua-1`) still showing the superseded sad cue and XP model without a warning at the link. None of this blocks architecture, but story-dev will hit these questions.

The accessibility reviewer shifts the picture. The rubric finds one high; the accessibility pass adds eight, all where the game layer meets the Accessibility Floor: the focus ring vanishes on three of the five free room colours, the room has no complete keyboard and screen-reader path, ink fails AA on the wall stripe (4.01) and on coral `notice` (4.37), the Mini-map is a 9 px colour-only target, zoom and reflow were never designed against the fixed-pixel system, the weight chart has no table equivalent, and Buddy and machine contrast is checked against the wall while they stand on independently chosen floors. Both reviewers independently caught the coral name tag and the colour-only Mini-map / Set pip; the accessibility pass rates them higher. Structurally the spines hold, but the Gym Room, Logging sheet and Fremgang are not yet buildable to WCAG 2.2 AA. Most of the fixes are mechanical spec additions; only a handful need a product decision.

## Category verdicts

- Flow coverage — strong
- Token completeness — adequate
- Component coverage — adequate
- State coverage — adequate
- Visual reference coverage — adequate
- Bloat & overspecification — adequate
- Inheritance discipline — adequate
- Shape fit — strong
- Accessibility (extra reviewer) — no verdict; 8 high, 12 medium, 9 low

## Findings by severity

### Critical (0)

None.

### High (9)

**[State coverage]** — Zero-Set finish undefined; XP rules contradict each other (§ EXPERIENCE → Gym Room → XP & Level → Skips; Level-up card; State Patterns → Finish)  
"A Session needs at least one logged Set to count [ASSUMPTION]" sits beside "Level-up card shown on every Finish … also when ended early" and "the finish bonus always fills whatever is left". As written, entering and immediately leaving through the Garderobe yields +1 Nivå. This is the load-bearing reward rule that closes PRD Q8.  
Fix: Add a state: with 0 logged Sets, the Garderobe or end-early action shows a Choice dialog ("Avslutte uten å logge?") that discards the Session with no XP, Level or pip; state that Level-up requires ≥ 1 logged Set.

**[Accessibility]** — Focus is invisible or hidden in the gym room (§ 2.4.7, 2.4.11, 1.4.11 · DESIGN → Focus ring, Room options; EXPERIENCE → Interaction Primitives)  
`focus-ring` `#11302F` is 3.96 on the default wall and 4.83 on the default floor, but drops to 1.45 (Skogshytta wall), 1.35 (Bærkveld), 1.04 (Nattøkt wall), and 2.37 / 2.08 / 1.48 on those floors. Stations are focusable, so their ring sits on room art. The camera follows Buddy, not focus, so tabbing to station 5 can leave it off-screen, and the Logging sheet, Joystick and room header can cover a focused station.  
Fix: Two-tone ring (3 px cream `#FFF4E4` outside + 3 px `#11302F` inside) wherever focus sits on room art — `color-themes-1.html` already proposes this. Scroll the camera to the focused station (instant under reduced motion) and reserve scroll padding so nothing overlaps a focused element.

**[Accessibility]** — The keyboard and screen-reader path through the room is incomplete (§ 2.1.1, 2.4.3, 2.4.7 · EXPERIENCE → Accessibility Floor, Keyboard, Gym Room → Finish)  
Only the stations are in the focusable list. The Garderobe (finish!), Emote bubble, Speech box advance (▼), "N til" chip and Mini-map are not in the focus model. The spine never says whether the "focusable list of buttons" is the visible stations or a visually hidden list — a hidden list would give sighted keyboard users focus they cannot see.  
Fix: Tab order: Back → stations in Workout order → Garderobe ("Garderobe – avslutt økta") → Emote bubble (when present) → Logging sheet. Focusable items are the visible station tags. Speech box becomes a `<button>` ("Neste melding") while ▼ shows. Mini-map `aria-hidden`, out of tab order.

**[Accessibility]** — Ink text on the terracotta wall fails AA on the stripe (§ 1.4.3 · DESIGN → Colors (Wall), Contrast; EXPERIENCE → Navigation rules)  
The spine gives 4.60 for `ink` on `surface-wall`, but the wall is planked: on `surface-wall-stripe` `#B86942` the same text is 4.01. That text is the 12 px Verdana 400 caption under START ØKT — "Neste: Helkropp A" and the "Bytt" link. Even 4.60 is a bare pass over a busy pattern.  
Fix: Put the caption and "Bytt" inside a cream RPG box or label strip (15.07), or paint a solid stripe-free band behind it. Drop the "ink on wall allowed" exception entirely.

**[Accessibility]** — Ink on coral `notice` is 4.37, labelled "needs 3.0 (pixel 2×)" (§ 1.4.3 · DESIGN → Contrast, speech-box, machine-station-tag, premium-card)  
A 14 px cap height in Pixelify Sans is ≈ 20 px font-size at 400. WCAG large text is measured on font-size, not cap height, so these labels are normal text and need 4.5. Affected: BUDDY name tag, next-station number badge, PREMIUM tag (text colour unspecified; cream on coral would be 3.45).  
Fix: Ink on `notice-light` `#F59C84` (7.78), or cream on `notice-dark` `#B33B27` (5.41). Re-label pixel-2× as normal text throughout the contrast table.

**[Accessibility]** — The Mini-map is a colour-only, 9 px tap target (§ 2.5.8, 1.4.1, 1.4.11 · DESIGN/EXPERIENCE → Mini-map)  
Squares are tappable ("tapping a square walks Buddy there") at 9 px, failing the 24 px minimum with no spacing exception. State rides on hue only: done mint vs next coral is 1.43:1 — a classic red/green confusion pair. Coral next on the teal bar is 2.62.  
Fix: Make the Mini-map non-interactive and decorative (`aria-hidden`). Add shape to its states (✓ notch for done, ▼ or hollow square for next). Give off-screen stations a ≥ 44 px "Neste ▶" / "N til" chip so nobody needs a 9 px target or the Joystick.

**[Accessibility]** — Zoom, reflow and text spacing were not designed (§ 1.4.4, 1.4.10, 1.4.12 · DESIGN → Typography, Layout & Spacing; EXPERIENCE → Accessibility Floor, Responsive)  
Fixed heights everywhere (button 60, chip 38, tab bar 78, calendar 26 × 24, badge 56 × 46, a 234 px scene with the Speech box over it, "two lines maximum per speech page"), plus "pixel art only ever scales by whole numbers". At 320 CSS px or 200 %, "ØKT FULLFØRT!" (≈ 30 px, 3 px tracking) overruns ≈ 288 px of width, "Fremgang" overflows an 80 px tab, and the Logging sheet will not fit a 256 px-tall landscape viewport — the core action is hidden.  
Fix: Add a reflow spec: min-heights not heights; Speech box re-paginates on text size; Logging sheet scrolls internally with LOGG SETT sticky; pixel-hero wraps or falls back to pixel-label; tab labels wrap or go icon + `aria-label`. Art may stay integer-scaled; text must follow zoom. Add 320 px, 200 % and landscape-phone frames to build checks.

**[Accessibility]** — The weight chart has no real text or table equivalent (§ 1.1.1, 1.3.1, 2.1.1, 1.4.13 · EXPERIENCE → Progress chart, Accessibility Floor)  
"The history list is the table view" — but history rows hold workout name, date, duration and XP, not the heaviest-set-per-week values the line shows. The value tooltip is tap-only, with no keyboard or hover-persistence behaviour.  
Fix: Add a "Vis som tabell" toggle under each chart (Uke · Tyngste sett · Endring; Uke · Økter · Ukemål nådd). Focusable markers and bars with tooltip on focus, Esc-dismissible and persistent. Keep the text summary.

**[Accessibility]** — Buddy and station contrast is checked against the wall, but they stand on the floor (§ 1.4.11 · DESIGN → Colors (Buddy rim), Room options; EXPERIENCE → Room Customization)  
The S4 rim switches per wall, and floors are chosen independently. Kanelhøst wall + Nattøkt floor gives "rim off", yet Buddy's outline on that floor is 1.42. Machines keep the teal Kanelhøst ramp: 1.03 on Nattøkt floor, 1.45 on Bærkveld, 1.01 on Skogshytta wall — and stations are the interactive controls. GARDEROBE sign and "N til" chip have no colours across walls; ink on a dark wall is 1.12.  
Fix: Compute the rim against both floor and wall. Give every machine sprite a cream rim on dark floors and walls. Draw the GARDEROBE sign and "N til" chip as cream RPG boxes with an ink outline on every wall.

### Medium (24)

**[Token completeness]** — BUDDY name tag justified against the wrong WCAG threshold (§ DESIGN → Colors → Contrast (ink on notice); machine-station-tag.badge-next)  
ink on `notice` is 4.37:1, and the table applies 3.0 because of "pixel 2×". But `pixel-label` is a 14 px cap height with no fontWeight (≈ 20 px regular font-size), so it needs 4.5:1 and fails. The same pair carries the next-station number badge. (Also raised by the accessibility reviewer as high.)  
Fix: Darken `notice` slightly (≈ #D94A31 reaches 4.5), or set `pixel-label` bold and confirm rendered font-size ≥ 18.66 px. Restate the "Needs" column in WCAG terms.

**[Token completeness]** — Mini-map and Set pip rely on colour alone (§ DESIGN → Components → Mini-map, Set pip)  
Mini-map squares mark done/next/later by fill only, and `notice` on `bar` is 2.62:1 (< 3:1). Set pips mark "now" (mustard) vs "to-do" (cream) by fill only, at 1.53:1. Against the spine's own rule. (Also raised by the accessibility reviewer.)  
Fix: Add a glyph to both (✓ for done, ▶ or a bracket for next and now), and list both pairs in the contrast table.

**[Token completeness]** — `fontSize` redefined to mean cap height for pixel styles (§ DESIGN frontmatter `typography`; DESIGN → Typography)  
For `pixel-hero` and `pixel-label`, `fontSize` means cap height and only a YAML comment says so. A token pipeline will emit `font-size: 21px` and render ≈ 30 % too small.  
Fix: Rename the field (e.g. `capHeight: 21px`) and add a computed `fontSize` once Pixelify Sans metrics are checked, or move the meaning into a `note` field.

**[Token completeness]** — Customization colours only partly tokenized (§ DESIGN → Colors → Room options, Buddy skin ramps)  
Non-default room options have tokens for wall, stripe and floor base only; wall-top, wainscot and floor light/shadow/seam exist only as hex in the table. Buddy skin ramps, hair, headband, sole, mouth and bottle label are hex-only, and token names (`buddy-skin-peach`, …) do not match the table names (Fersken, Dyp brun, …).  
Fix: Either tokenize the full ramps with matching names, or state once that these tables are the art-asset source of truth and drop the partial tokens.

**[Component coverage]** — Choice dialog rules conflict with the Set pip dialog (§ EXPERIENCE → Component Patterns → Choice dialog, Set pip; State Patterns → Økt-detalj)  
"Tap outside = first option" and "safe option first" conflict with "Endre sett · Slett sett · Avbryt": a tap outside would open edit. The delete confirmation ("Slette settet?" [Behold] [Slett]) implies a dialog on a dialog, which the spine forbids.  
Fix: Reorder to "Avbryt · Endre sett · Slett sett", and say that Slett replaces the dialog content with the confirmation instead of stacking a second dialog.

**[Component coverage]** — Surfaces used but never specified (§ EXPERIENCE → IA → Navigation rules; FR-10; Exercise row; Økt-detalj; Buddy tab; Innstillinger)  
(a) The "Bytt" picker of Split and own Workouts. (b) The Exercise library picker with search, body-part filter and machine/variation choice. (c) Set rows in Økt-detalj (FR-15 edit/delete target). (d) The four list entries on the Buddy tab and the konto/personvern rows in Innstillinger.  
Fix: Add rows for a List row / Menu row, a Picker sheet and an Exercise library sheet in both spines, or name the existing components that compose them.

**[Component coverage]** — Desktop variants have behaviour but no visual spec (§ EXPERIENCE → Responsive & Platform; DESIGN → Tab bar, Logging sheet)  
"Tab bar becomes a left rail" and "Logging sheet docks as a right panel", but DESIGN only specifies a 78 px bottom bar and a bottom sheet.  
Fix: Add the rail and docked-panel variants (width, active state, edge) to DESIGN → Components or Layout & Spacing, with tokens.

**[State coverage]** — XP bar has no rule for extra Sets (§ EXPERIENCE → XP & Level → Extra Sets; Bar size)  
The bar is sized as planned Sets × 15 + 50 and only the Garderobe fills the last segment, yet "Extra Sets … the bar stays full" implies it can be full mid-workout, and the Finish summary shows a fixed "+320 XP".  
Fix: State that pre-Garderobe fill caps at total − bonus, and that the Finish total shows the real XP earned, including extras.

**[State coverage]** — Abandoned or stale Sessions not covered (§ EXPERIENCE → State Patterns → Treningsrommet)  
"Resume after app closed" returns to the same station, but nothing says what happens when a Session is left open for hours or days: auto-close, which Week's Ukemål it counts toward, or whether it blocks START ØKT.  
Fix: Add a state, e.g. "unfinished Session older than N h: on next open, Buddy offers Fortsett / Avslutt og lagre", and say which Week it counts toward.

**[State coverage]** — Offline at first launch not covered (§ EXPERIENCE → IA → Onboarding steps; State Patterns → Onboarding)  
Onboarding step 1 "needs connection", but no state exists for opening the app for the first time without signal, which is plausible at the gym.  
Fix: Add an offline state for step 1 with copy and retry, and say whether steps 2–6 can be done locally before the account exists.

**[Visual reference coverage]** — Stale mock content linked without a warning (§ EXPERIENCE → IA (screens 01–02); DESIGN → Buddy suggestions S1–S5)  
`app-pikselstua-1.html` screen 02 shows the sad Mood as a "z" emote plus an evening window, and the file uses a cumulative XP model ("320 / 500 XP", "+220 XP → Nivå 5", carry-over "40 / 600 XP"). `buddy-1.html` S5 lists "z quiet week". Both superseded by memlog decisions; each link flags only the palette remap, so a consumer building from the mock reproduces the old cues.  
Fix: At each link, add "superseded: sad = ':(' only, no window cue; XP bar is per Workout", or re-render screens 02 and 05 before promotion to `mockups/`.

**[Inheritance discipline]** — Gym Map term has drifted (§ EXPERIENCE → Gym Room, IA, Open Items #2; DESIGN → Room scene)  
PRD Gym Map appears as "Gym Room", "gym room", "Treningsrommet (Gym Map)", "the room" and "Hjørnestua". The carry-back item rewrites the glossary definition but not the term.  
Fix: Either keep "Gym Map" as the English term in both spines (UI string "treningsrommet"), or add "rename Gym Map → Gym Room" to the carry-back list.

**[Accessibility]** — The active tab is effectively colour-only (§ 1.4.1, 1.4.11 · DESIGN → Tab bar)  
Mustard active label vs cream inactive is 1.53; `nav-active-frame` vs bar is 1.47, so the frame barely reads.  
Fix: Add a non-colour cue (3 px mustard bar above the active tab, or an inverted cream tile behind the icon). Set `aria-current="page"`.

**[Accessibility]** — Some state cues rely on fill alone (§ 1.4.1, 1.4.11 · DESIGN → Set pip, Streak calendar, Toggle)  
"Now" pip vs to-do is 1.53. Past untrained day vs future day is 1.11 — identical. Selected chip vs unselected 1.40 (☑ saves it). Toggle on vs off 1.77; knob vs off fill 1.36.  
Fix: Give the "now" pip an ink ▶ or thick inner frame. Draw future cells dotted or hatched. Ink outline on the toggle knob and print "På"/"Av" beside it.

**[Accessibility]** — Onboarding form: no error identification, no label specs (§ 3.3.1, 3.3.2, 1.3.5, 3.3.8 · EXPERIENCE → Onboarding, Text field, Account error)  
NESTE is disabled until all four inputs are set, so users — especially screen-reader users who may never reach a disabled button — are not told what is missing. Field error is "muted ink" with no icon, `aria-invalid` or `aria-describedby`. No legends for segmented controls and chips, no autocomplete tokens, nothing about paste and password managers.  
Fix: Keep NESTE enabled; on press, focus the first unanswered group with an inline line. Errors in ink with a pixel "!" icon, wired with `aria-invalid`/`aria-describedby`. `fieldset`/`legend` per question, autocomplete on identity fields, never block paste. Offer a magic-link or one-time-code alternative.

**[Accessibility]** — Status messages are unspecified and will collide (§ 4.1.3, 2.2.1 · EXPERIENCE → Toast, Accessibility Floor, Offline)  
One logged Set produces a Toast, the LOGG SETT announcement, a Buddy live-region line, an XP step and the heart — three overlapping announcements. Level-up announcement is still [ASSUMPTION]. Offline, sync, "Fant ingen øvelser…" and "Buddy tenker" have no roles. The Toast hides after 2 s, and the offline explanation lives only in a Toast.  
Fix: One `role="status"` per event: "Sett 1 logget, 60 kilo, 8 reps. +15 XP."; Buddy's praise not announced separately. Level-up a confirmed assertion. Toast ≥ 5 s, paused on focus/hover; offline text reachable behind the indicator.

**[Accessibility]** — Auto-playing loops and blinks have no near-hand stop and no flash cap (§ 2.2.2, 2.3.1, 2.3.3 · EXPERIENCE → Sound, Haptics & Motion, Accessibility Floor)  
Idle breathing, the 4 s blink, blinking ▼, bobbing NESTE arrow, blinking brackets, block caret and the twinkling Level-up burst run indefinitely. The only stop is three levels deep (Buddy → Innstillinger → Animasjoner). No blink frequency is specified, and the camera-follow pan is not covered by reduced motion.  
Fix: Default Animasjoner from `prefers-reduced-motion`; offer the toggle in onboarding step 2 and on Hjem. Stop blinking UI cues after 5 s. Cap blinks at ≤ 2 Hz, never > 3 flashes/s. Under reduced motion the camera cuts instead of panning.

**[Accessibility]** — Several targets fall below the spine's own 44 px floor (§ 2.5.8 · DESIGN → How-To button, Set pip, Emote bubble; EXPERIENCE → Accessibility Floor)  
How-To "?" 24 px; Set pips 24 px; Emote bubble ≈ 27 × 30 px and moving with Buddy; station tag and Offline indicator sizes unspecified; "Bytt" inline in a caption. Legal under 2.5.8, but they contradict "Hit areas ≥ 44 px".  
Fix: Extend invisible hit areas to 44 × 44 (pips share a 44 px row). Pin the Emote hit area to a fixed offset from Buddy. Station tags ≥ 44 px tall; "Bytt" a standalone 44 px text link.

**[Accessibility]** — Reordering may be drag-only (§ 2.5.7 · DESIGN/EXPERIENCE → Exercise row)  
"Drag handle or ↑↓ buttons" leaves room to ship drag only.  
Fix: Always ship the ↑↓ buttons (or "Flytt opp/ned" in a row menu); the drag handle is optional.

**[Accessibility]** — Glyphs and all-caps will be read aloud as noise (§ 1.3.1, 2.5.3 · DESIGN → Typography; EXPERIENCE → Voice and Tone)  
▶ ▼ ☑ ★ ✓ × · inside labels will be read as "svart høyrepekende trekant", "multiplikasjonstegn". All-caps typed as caps ("ØKT", "LOGG SETT") may be spelled letter by letter.  
Fix: Wrap decorative glyphs in `aria-hidden` spans. Write source strings in sentence case and apply `text-transform: uppercase`. "60 kilo, 8 reps" for ×. Selected state from `aria-checked`/`aria-pressed`, not ▶.

**[Accessibility]** — Focus management for dialogs, sheet and screen changes is unspecified (§ 2.4.3, 2.1.2, 2.4.2 · EXPERIENCE → Component Patterns)  
Only "focus moves to the Logging sheet title" and "Esc closes". No initial focus, trap or return focus for Choice dialog and How-To; nothing for sheet collapse when Buddy walks away, Finish, Onboarding steps or tab switches.  
Fix: Add a focus table: dialogs `role="dialog"` + `aria-modal`, initial focus on the safe option, trap, return to invoker. Sheet collapse → destination station. Finish → "Økt fullført" heading. Step/tab change → view `<h1>`, with its own document title.

**[Accessibility]** — The streak calendar's semantics are thin (§ 1.3.1 · EXPERIENCE → Accessibility Floor, Streak calendar)  
"M T O T F L S" has two T's; cell labels ("trent", "hvile", "i dag") lack the date; the ★ goal-week marker has no name.  
Fix: Real `<table>` with `<abbr title="tirsdag">T</abbr>`-style headers; cells "Tirsdag 17. nov, trent"; row header "Uke 46: 4 av 3, ukemål nådd ★".

**[Accessibility]** — Pixel labels "drawn as SVG or bitmap" (§ 1.4.5, 1.4.4 · EXPERIENCE → Accessibility Floor)  
The floor allows images of text. They won't reflow or resize and break text-spacing overrides — and Pixelify Sans is already a self-hosted webfont.  
Fix: Require live HTML text in Pixelify Sans for every label; remove the SVG/bitmap allowance.

**[Accessibility]** — The finish affordance is metaphor-only (§ 3.3.2, cognitive · EXPERIENCE → Gym Room → Finish, Next marker)  
Ending a workout means walking into a "Garderobe" or using the back icon. For users with cognitive disabilities or low game literacy, "walk to the wardrobe" is not discoverable as "finish".  
Fix: Change the sign to "GARDEROBE · FERDIG", or add a "Ferdig" chip on the NESTE marker after the last station. Name it "Garderobe – avslutt økta" for AT.

### Low (24)

**[Flow coverage]** — UJ-2 data contradicts its sad branch (§ EXPERIENCE → Key Flows → UJ-2 steps 2–3)  
Step 2 shows "1 av 3 økter denne uka", but step 3 offers the sad branch ("missed a whole Week"). Under the Mood rule, one logged Session this Week has already made Buddy happy again.  
Fix: In the sad branch, show "0 av 3 denne uka" and last Week as Hvile, or split the flow into two entry states.

**[Flow coverage]** — Milestones after 12 Weeks and the streak line are unspecified (§ EXPERIENCE → UJ-3 step 4; DESIGN → Streak calendar)  
UJ-3 says "Milestones at 4, 8 and 12 Weeks", but nothing says what happens after 12, or how the streak line and "Beste rekke" render.  
Fix: Add "every 4 Weeks" or "12 is the last" to the Messages rules, and add the streak line to the DESIGN Streak calendar row.

**[Token completeness]** — Several text-bearing components have no foreground token (§ DESIGN frontmatter `components`)  
`xp-pop`, `level-up-card`, `next-marker`, `machine-station-tag`, `garderobe.sign`, `premium-card` and the `how-to-button` "?" glyph fall back on the prose rule "text is always dark ink".  
Fix: Add `foreground: '{colors.ink}'` to each.

**[Component coverage]** — Progression-nudge "choice row" is not tied to a component (§ DESIGN → Logging sheet; EXPERIENCE → Buddy → Progression nudge)  
Component Patterns lists "Behold 60 kg" under Button secondary, while DESIGN calls it a "choice row" with a ▶ cursor (Segmented / Choice dialog vocabulary).  
Fix: Name the component.

**[Component coverage]** — Minor elements mentioned without a spec (§ DESIGN → Components)  
The PREMIUM tag, the "N til" chip (not the selectable Chip), the chart value tooltip, the onboarding step 3 "7-day strip" and the rest count-up "Pause 0:45".  
Fix: Add a one-line row each, or fold them into their parent component's row.

**[State coverage]** — No fallback sprite for unmapped equipment (§ DESIGN/EXPERIENCE → Machine Station; Open Question 3)  
Open Question 3 covers the mapping, not the runtime state for an Exercise whose equipment type has no sprite yet.  
Fix: Add a generic-equipment fallback sprite state to Machine Station.

**[State coverage]** — Never-logged Exercise in Fremgang; no input validation in the Logging sheet (§ EXPERIENCE → State Patterns → Fremgang, Logging sheet)  
No state for picking (via "Bytt øvelse") an Exercise that has never been logged, and no validation state for reps 0, empty kg or implausible values.  
Fix: Add one row each.

**[Visual reference coverage]** — Kanelhøst gym room render not linked from Gym Room (§ EXPERIENCE → Gym Room; Logging sheet)  
The only Kanelhøst rendering of the gym room and logging sheet (`color-themes-1.html` column 01, panel b) is not linked where it matters.  
Fix: Add it to the Gym Room references.

**[Visual reference coverage]** — All links point to `.working/…` (§ Both spines)  
Links will break when the files are promoted.  
Fix: Re-point the links to `mockups/` during promotion.

**[Bloat & overspecification]** — Raw px values where tokens exist, and sizes with no token (§ DESIGN → Components)  
Rows restate 60, 48, 44, 24, 21, 78 and 96 px instead of `{spacing.*}` tokens, while the level badge (56 × 46), calendar cells (26 × 24), text field (50), toggle (66 × 36), mini-map square (9) and step square (12) appear only as prose numbers.  
Fix: Reference tokens in the rows, and tokenize the untokenized sizes.

**[Bloat & overspecification]** — Buddy's look and room hex values specified twice (§ DESIGN → Components → Buddy; EXPERIENCE → Buddy → Look; DESIGN → Room options)  
Sprite size and option are in both spines; room wall and floor hex appear in frontmatter and the Room options table.  
Fix: Keep the visual facts in DESIGN only, and point to them from EXPERIENCE.

**[Inheritance discipline]** — Deliberate additions missing from the carry-back list (§ EXPERIENCE → Open Items)  
UJ-3, UJ-4 and UJ-5 (memlog N), and the "Bytt" link that partly answers PRD Open Q3.  
Fix: Add them to "Also not in the PRD (carry back as notes)".

**[Inheritance discipline]** — Strength-glow placement inconsistent (§ EXPERIENCE → Buddy → Strength effect; Gym Room → Finish; UJ-1 step 11)  
"On the Finish screen only" vs the glow appearing in the room on the rug before the Finish screen.  
Fix: Say "from the Garderobe rug through the Finish screen; never on Hjem".

**[Inheritance discipline]** — Heart emote semantics inconsistent (§ DESIGN → Emote bubble; EXPERIENCE → S5, State Patterns → Hjem → Happy)  
Heart is defined as "after a Set", but Hjem happy also shows it.  
Fix: Add "happy greeting" to the heart's meaning.

**[Inheritance discipline]** — Two minor gaps against the record (§ DESIGN → Do's and Don'ts; `sources` frontmatter)  
The memlog rule "no small text on green" (now teal `primary`) is not in Do's and Don'ts; the brief addendum is missing from `sources` in both spines.  
Fix: Add the Do's and Don'ts row and the `addendum.md` source.

**[Accessibility]** — Small text sizes for a gym context (§ Best practice · DESIGN → typography)  
`tab-label` and `label-caps` are 11 px, captions 12 px 400 — legal, but hard at arm's length, mid-set, under gym light.  
Fix: 12 px bold minimum for station tags and units; 13 px for captions.

**[Accessibility]** — The heart emote is 2.47 on cream (§ 1.4.11 · DESIGN → Emote bubble)  
Decorative: the bubble is a named button and the Set is confirmed elsewhere.  
Fix: Ink outline on the heart pixels, or accept it as decorative.

**[Accessibility]** — Walk path and target cues disappear on light floors (§ 1.4.11 · DESIGN → Walk path)  
Cream footsteps 1.75 on Kanelhøst, 1.45 on Pikselstua; brackets similar. The target has its sheet and tag as other cues.  
Fix: Ink 1 px outline on footsteps and brackets.

**[Accessibility]** — `accent-dark` chart line is 4.32 (§ 1.4.3 · DESIGN → progress-chart)  
Passes as a graphic, but would fail if reused for chart value labels.  
Fix: Value labels in `ink`; axis labels in `ink-muted` (6.48).

**[Accessibility]** — Joystick fixed bottom-left (§ Inclusive design · DESIGN → Joystick)  
Awkward for one-handed right-thumb use while holding a bottle or towel.  
Fix: Add "Styrespak: venstre / høyre" in Innstillinger.

**[Accessibility]** — Ø vs 0 left to a build check (§ DESIGN → Typography)  
The fallback is good, but pixel-font numerals still appear in "+15 XP" and "3/6" badges.  
Fix: Verdana for all numerals, including badges and pops; pixel font letters-only.

**[Accessibility]** — Jargon (§ 3.1.3 AAA, cognitive · EXPERIENCE → Innstillinger)  
"RPE", "XP", "reps", "Innsats" and "Split/plan" get no plain explanation.  
Fix: One-line Norwegian explanation per Innsats option; "Hva er XP?" in the HUD's accessible description.

**[Accessibility]** — Orientation lock and progressbar values unspecified (§ 1.3.4, 4.1.2 · EXPERIENCE → XP bar, Responsive)  
No rule on orientation lock or on the XP bar's accessible value.  
Fix: Never lock orientation. XP progressbar `aria-valuetext` ("120 av 320 XP"). Keep "Pause 0:45" out of any live region.

**[Accessibility]** — Swatch names unspecified (§ 1.1.1 · DESIGN → Swatch)  
Swatches have no accessible names.  
Fix: Name by option ("Vegg: Skogshytta, valgt"; "Hud: Fersken"); Premium swatches get "– Premium".

## Mechanical notes

- Cross-refs: all 106 DESIGN and 9 EXPERIENCE `{token}` refs resolve. Every `.working/*.html` link resolves today, and the named screens 01–05, column 01, frames a–d, V2 and option A exist.
- Link fragility: links are relative `.working/…`; re-point to `mockups/` when promoting.
- Component name variants: "Machine Station" (body) vs `machine-station-tag` (frontmatter); `button-disabled` is a frontmatter component but a state in both tables; "Ukemål card" and "choice row" are not component names.
- Frontmatter: both have `name`, `status: draft`, `sources`, `updated: 2026-11-24`. 34 unreferenced colour tokens, mostly room-option and Buddy art colours used by hex in tables, plus `notice-light`, `notice-dark`, `moon-light`, `surface-wall-stripe`.
- Assumption count: EXPERIENCE 13 `[ASSUMPTION]` tags, DESIGN 2 — matches memlog entry 90.
- Markdown: in EXPERIENCE, `### UJ-4` has no blank line before its list; DESIGN Layout & Spacing has a sentence fragment starting "breakpoints `{spacing.bp-tablet}`…". No Mermaid.
- Accessibility contrast table (≈ 50 pairs, all recomputed) lives in `review-accessibility.md`.

## Reviewer files

- `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/review-rubric.md`
- `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/review-accessibility.md`

## Proposed resolution

Covers all 0 critical, 9 high and 24 medium findings.

### A. Mechanical — facilitator can apply without a user decision

- **Contrast** — Coral labels (BUDDY tag, next badge, PREMIUM): ink on `notice-light` or cream on `notice-dark`; re-label pixel-2× as normal text in the contrast table. Wall caption + "Bytt" in a cream box; drop the "ink on wall" exception. Buddy rim computed against floor and wall; cream rim for machine sprites on dark floors/walls; GARDEROBE sign and "N til" chip as cream RPG boxes.
- **Colour-only cues** — Glyph/shape for Mini-map states, "now" Set pip, future calendar cells (hatched), toggle knob outline + "På"/"Av", active tab bar + `aria-current`.
- **Tokens** — `pixel-*` `fontSize` → `capHeight` + computed `fontSize`; full room/Buddy ramps tokenized with names matching the tables.
- **Focus model** — Two-tone focus ring on room art; camera follows focus; scroll padding. Room tab order (Back → stations → Garderobe → Emote → sheet), visible station tags as focus targets, Speech box button, Mini-map `aria-hidden`. Focus table for dialogs, sheet collapse, Finish, steps/tabs, plus per-view document titles.
- **Reflow** — Min-heights, Logging sheet internal scroll with sticky LOGG SETT, Speech box re-pagination, wrapping pixel-hero / tab labels, live HTML text only (drop SVG/bitmap labels), 320 px / 200 % / landscape build checks.
- **Component specs** — Choice dialog order "Avbryt · Endre sett · Slett sett" with in-place delete confirm; Picker sheet, Exercise library sheet, List/Menu row, Set row; desktop rail + docked sheet; chart "Vis som tabell" + focusable tooltip; Exercise row always ships ↑↓; 44 px hit areas (How-To, pips, Emote, station tags, "Bytt").
- **Forms & announcements** — NESTE stays enabled with focus-to-first-missing, ink errors + icon + ARIA, `fieldset`/`legend`, autocomplete, paste allowed. One merged `role="status"` per Set, Level-up assertion, Toast ≥ 5 s, offline text reachable.
- **Motion** — Animasjoner defaults from `prefers-reduced-motion`; blinking cues stop after 5 s, ≤ 2 Hz; camera cuts under reduced motion.
- **Text semantics** — `aria-hidden` glyphs, sentence-case source + `text-transform`, "60 kilo, 8 reps"; streak calendar as `<table>` with full day names and dated cells; Garderobe accessible name "Garderobe – avslutt økta".
- **Stale mocks** — Add "superseded: sad = ':(' only, no window cue; XP bar is per Workout" at each `app-pikselstua-1` / `buddy-1` link.
- **Term consistency** — Apply whichever Gym Map/Gym Room term is chosen (B5) uniformly across both spines.

### B. Needs a user decision

1. Zero-Set finish: discard the Session with no XP/Level/pip, and require ≥ 1 logged Set for Level-up? (closes PRD Q8)
2. Extra Sets: do they earn XP that the Finish total shows, with the bar capped at total − bonus before the Garderobe?
3. Stale Session: auto-close threshold (N h), Fortsett / Avslutt og lagre prompt, and which Week it counts toward.
4. Offline first launch: can onboarding steps 2–6 run locally before the account exists?
5. Gym Map term: keep "Gym Map" in the spines, or rename to "Gym Room" and carry back to the PRD.
6. Mini-map: drop tap-to-walk (decorative only), or keep it interactive with ≥ 44 px targets.
7. Finish affordance: relabel the sign "GARDEROBE · FERDIG" and/or add a "Ferdig" chip after the last station.
8. Login: offer a magic-link or one-time-code alternative to passwords?
9. Animasjoner toggle: surface it in onboarding step 2 and as a quick toggle on Hjem?
