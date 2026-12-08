---
title: 'Story 1.2: Pikselstua design system and app shell'
type: 'feature'
created: '2026-12-08'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '10e6233639c66e0d430c563104049689834e3163'
context:
  - '{project-root}/.docs/implementation-artifacts/epic-1-context.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md'
  - '{project-root}/.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/mockups/key-hjem.html'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The app is a white placeholder page. Every later screen needs the Pikselstua look (tokens, pixel font, shared component kit) and a tab shell that holds WCAG 2.2 AA from day one.

**Approach:** Turn the DESIGN.md tokens into CSS variables and a Tailwind theme. Self-host Pixelify Sans. Build the shared kit on a component test route, and wrap Hjem, Plan, Fremgang and Buddy in a tab shell. A Playwright axe and keyboard suite then guards every screen.

## Boundaries & Constraints

**Always:**
- Tokens come from the DESIGN.md frontmatter, never retyped by hand. A generator writes a committed CSS file, and a test fails if that file drifts from DESIGN.md. Light mode only.
- Visual rules (DESIGN.md "Elevation & Depth", "Shapes"):
  - notched 3 px outline with open corners, 3 px bevel, hard 3 px drop
  - pressed means the element moves down 3 px, the bevel flips and the drop goes away
  - no radius, no blurred shadow and no gradient on UI surfaces; the wall stripes are the only exception
  - no text directly on the wall
- Pixelify Sans is served from our own origin, never a CDN. It is used only in `pixel-hero` (30 px) and `pixel-label` (20 px), for letters-only labels. Verdana is used everywhere else, including all numerals. Inputs are 16 px. Source strings are sentence case, made capital with CSS `uppercase`. No `antialiased` on pixel text.
- Every User-facing string lives in `content/ui.nb.json` (bokmål), including accessible names.
- Every view has:
  - one `<h1>`
  - the document title `<Screen> – RepRoute`
  - `lang="nb"`
  - exactly one polite `role="status"` region
  - hit areas of at least 44 × 44 px, outlines included
  - no horizontal page scroll at 320 px or at 200 % text size
- Focus ring on `:focus-visible` only. Two-tone (halo, ring, halo) on cards and the wall; a single `focus-ring-on-bar` inside bars.
- Reduced motion (OS setting) stops every loop on a readable frame. Blinking stops after 5 s, at no more than 2 Hz.
- If `frontend/public/` is created, `frontend/Dockerfile` must copy it into the standalone image.

**Never:**
- No Dexie, Serwist, Buddy art, START ØKT, Gym Room or real tab content. Those come in Stories 1.3–1.4 and later epics.
- No in-app Animasjoner, Lyd or Vibrasjon toggles (Epic 7).
- No CSS-in-JS, UI component library or icon font.

**Decisions (human, 2026-12-08):** keep this as one spec (about 2,200 tokens) and don't split. The human approved the agent decisions below.

**Decisions (agent, recorded for review):**
- Routes: Hjem stays at `/` (the deployed URL from Story 1.1). The other tabs are `/plan`, `/fremgang` and `/buddy`. The component test route is `/komponenter`: it is not in the tab bar and is excluded from indexing, but it does ship, so the axe check runs against the production build.
- Temporary placeholder copy, to be replaced in later epics:
  - Hjem keeps "Snart klar for første økt."
  - Plan: "Her kommer treningsplanen din snart."
  - Fremgang: "Her ser du snart hvor langt du har kommet."
  - Buddy: "Snart kan du gjøre Buddy til din egen."

</frozen-after-approval>

## Code Map

- `DESIGN.md:1-736` -- token frontmatter, all kebab-case with `{group.token}` aliases:
  - `colors.*` (~173)
  - `typography.*` (16 styles)
  - `rounded.*`
  - `spacing.*` (43, including `hit-min`, `bp-tablet` 600, `bp-desktop` 1024, `bp-short` 480 h)
  - `components.*` (~52)
- `DESIGN.md:923-1010` -- depth, shapes, focus ring (950), tab bar and rail (952), component specs (943-964), and the do's and don'ts
- `mockups/key-hjem.html:40-283` -- reference CSS: the box-shadow outline stack `--ol` (55-56), RPG box (99-100), focus ring (103-105), wall stripes (81-82), tab bar (186) and pixel SVG tab icons `t-home`, `t-plan`, `t-chart`, `t-buddy` (280-283). Copy the technique, not the class names.
- `EXPERIENCE.md`:
  - 44 -- tab labels
  - 69 -- tab bar hidden in Onboarding, Gym Room and Finish
  - 72 and 289 -- titles, and focus to the `<h1>`
  - 117-138 -- component behaviour
  - 124 -- focus ring
  - 126 -- tab behaviour
  - 292 -- status region
  - 312 -- reduced motion
  - 314 -- 320 px and 200 %
- `frontend/src/app/{layout,page}.tsx`, `document-title.ts`, `globals.css` -- from Story 1.1. Keep `documentTitle()` and the `@content/*` alias. Replace the white placeholder theme, the `antialiased` class and the visible `text-3xl` h1 on white.
- `frontend/next.config.ts` -- `turbopack.root` is the repo root. Don't touch `cacheComponents` (deferred to Story 1.3).
- `frontend/Dockerfile`, `.github/workflows/ci.yml` -- the e2e job runs Playwright against the Compose stack, so new specs join it automatically.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/scripts/generate-tokens.mjs`, `frontend/src/styles/tokens.css` (generated) -- parse the frontmatter with the `yaml` package and resolve aliases:
  - colors become `--color-*`, spacing `--spacing-*` and breakpoints `--breakpoint-*`, all inside a Tailwind `@theme` block
  - typography becomes `.type-<name>` classes
  - component tokens become `--<component>-<prop>`
  - add an `npm run tokens` script
- [x] `frontend/src/styles/tokens.test.ts` -- regenerate in memory and assert it equals the committed file; spot-check that `--color-surface-wall` and `--spacing-hit-min` exist
- [x] `frontend/src/app/globals.css` -- import the tokens, the wall background, the shared outline, bevel, drop and pressed utilities, the focus ring (two-tone, and on-bar), the reduced-motion rules and a 5 s, 2 Hz blink utility
- [x] `frontend/src/app/fonts.ts` (or similar) and `@fontsource/pixelify-sans` (400, latin subset) -- self-hosted via `next/font/local` or a Fontsource import; Verdana fallback
- [x] `frontend/src/app/fonts.test.ts` -- use `fontkit` to assert that the shipped Pixelify Sans file has glyphs for æ ø å Æ Ø Å
- [x] `frontend/src/features/kit/*` -- RpgBox, SpeechBox (the BUDDY tag; ▼ with "Neste melding" when there is more text), ChoiceDialog, ButtonPrimary, ButtonSecondary, IconButton, TextLink, HeaderBar, TabBar, Toast and StatusRegion
  - ChoiceDialog: a native `<dialog>` opened with `showModal()` and explicit `role="dialog"` + `aria-modal="true"`. The safe option comes first, with ▶ and initial focus. Esc or an outside tap cancels. Focus returns to the invoker. A confirmation replaces the content in place.
  - ButtonPrimary is never disabled for missing input.
  - Toast is visual only, shows for at least 5 s and pauses on hover or focus.
- [x] `frontend/src/app/(tabs)/layout.tsx`, `(tabs)/{page,plan/page,fremgang/page,buddy/page}.tsx` -- shell: the TabBar is a bottom bar below 1024 px and a 96 px left rail from 1024 px. The active tab gets the 6 px mustard indicator and `aria-current="page"`. Each view has one `<h1>` in an RPG box, its placeholder line, its own metadata title and the shared status region. On client tab switches (not the first load), focus moves to the `<h1>`.
- [x] `frontend/src/app/komponenter/page.tsx` -- every kit component in its states (pressed via `:active`, focus, dialog open). Title "Komponenter – RepRoute", `robots: noindex`.
- [x] `content/ui.nb.json` -- tab labels, titles, placeholders, kit demo strings, and the accessible names "Tilbake", "Lukk" and "Neste melding"
- [x] `frontend/e2e/shell.spec.ts`, `frontend/e2e/a11y.spec.ts` (`@axe-core/playwright`, WCAG 2.2 AA tags) -- for each of `/`, `/plan`, `/fremgang`, `/buddy` and `/komponenter`:
  - zero axe violations
  - one `<h1>`, one `role="status"` and the right title
  - no horizontal scroll at 320 × 640
  - keyboard tab switching sets `aria-current` and focuses the `<h1>`
  - the rail is visible at 1280 px
  - ChoiceDialog focus, Esc and focus-return behaviour
  - `document.fonts.check` for Pixelify Sans with æøå

**Acceptance Criteria:**
- Given the frontend build, when I inspect computed styles, then the Kanelhøst tokens are CSS variables, the background is the wall, and no UI surface has a border-radius, blurred shadow or gradient.
- Given `/komponenter`, when I tab through it, then every component shows its focus ring (single mustard inside bars, two-tone elsewhere), and pressing a button shows the pressed state.
- Given a 375 px phone, when I tap Plan, then the tab is marked active, "Plan – RepRoute" is the title and the placeholder shows. At 1280 px the same tabs sit in a left rail.
- Given the OS asks for reduced motion, when the Speech box ▼ would blink, then nothing loops or blinks.
- Given CI, when the e2e job runs, then the axe and shell specs pass against the Compose stack.

## Implementation Notes

- **Focus ring geometry.** Follows DESIGN.md "Focus ring" literally: the ink outline stays, then a 3 px halo gap, a 3 px ring and a 3 px halo (`outline-offset: 6px`, halo `box-shadow` spread 12 px beneath the outline shadows). The Design Notes' 3 px offset / 9 px halo would have put the dark ring straight against the dark ink outline. All values are computed from `--focus-ring-*` and `--spacing-px`.
- **Shadow stack.** Outline, inset or bevel, drop and focus halo are separate custom properties (`--px-ol`, `--px-inner`, `--px-drop`, `--px-ring`) composed by `.px-box`. They are registered with `@property … inherits: false`, so a focused parent's halo never leaks into child boxes. Utilities: `px-outline`, `px-inset`, `px-bevel`, `px-drop`, `px-press`.
- **Generator choices.** `bp-tablet` and `bp-desktop` become `--breakpoint-tablet` and `--breakpoint-desktop`. `bp-short` is a viewport height, so it stays only as `--spacing-bp-short`. `rounded.*` is emitted as `--rounded-*`, never as `--radius-*`, and the stock Tailwind colour, radius and shadow scales are reset, so `rounded-*`, `shadow-*` and the default palette don't exist. Component tokens that point at a typography style become a CSS `font` shorthand (letter-spacing is in the `type-*` utility). Tokens that point at a whole component (e.g. `logging-sheet.action`) are skipped. `@theme static` keeps every token present as a CSS variable.
- **Font.** Fontsource's `latin-400.css` is imported from `src/app/fonts.ts`. Turbopack copies the woff2 into `/_next/static/media`, so there's no `public/` and no Dockerfile change. `next/font/local` was not used because it renames the family, and the tokens and `document.fonts.check` need `"Pixelify Sans"`. Cap height measured with fontkit: 0.70 em, so 30 px gives 21 px and 20 px gives 14 px, as designed.
- **Status region.** `StatusProvider` sits in the root layout, so every view (tabs and `/komponenter`) has exactly one polite `role="status"`. Components announce through `useStatus()`. The Speech box announces the new page when it advances. Toast is not a live region.
- **Tab shell.** The Tab bar sits after `<main>` in the DOM: a sticky bottom bar on phones, moved visually to a sticky full-height rail with `order` from 1024 px. `RouteFocus` focuses `main h1` (`tabIndex=-1`) on client path changes only. The `/komponenter` TabBar demo passes `current="/"` to show the active state and has its own landmark name, "Fanelinje, eksempel".
- **Review fixes.**
  - `RouteFocus` now sits in the root layout, so entering the tabs from `/komponenter` also focuses the `<h1>`.
  - A busy ButtonPrimary uses `aria-disabled` and ignores clicks, so it keeps focus; native `disabled` can't be passed in.
  - A bokmål `not-found.tsx` handles unknown paths ("Fant ikke siden – RepRoute", HTTP 404).
  - The generated `@theme` sets the base `--spacing` to the 3 px grid.
  - The Speech box announces only pages where focus stays on the button.
  - The ChoiceDialog refocus effect is keyed on the question and the option ids.
  - The bevel colours fall back to the card bevel and inset tokens.
- **200 % text.** All type tokens are px, so browser zoom is the resize path. 200 % zoom on a 640 px window is the 320 px case the e2e suite checks.
- **Extra e2e checks beyond the list:** 44 × 44 hit areas at 320 px, the pressed transform and drop, focus-ring colours, Toast ≥ 5 s with hover pause (fake clock), blink at 0.5 s × 10, and axe at both 320 and 1280 px plus with the dialog open.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter BH, edge-case-hunter EC, verification-gap VG):

| # | Source | Finding | Verdict | Evidence | Route |
|---|--------|---------|---------|----------|-------|
| 1 | BH, EC | RouteFocus doesn't focus the h1 when a client navigation enters `(tabs)` from outside (`/komponenter` → `/fremgang`) | medium | Probe: focus stayed on BODY after the TextLink. The new layout mounts with `previous === pathname`. Gym Room and Onboarding will sit outside `(tabs)` | patch |
| 2 | BH, EC | ButtonPrimary busy uses native `disabled`, so focus drops to body mid-save; `disabled` in `...rest` can override | medium | Probe: a focused button set to disabled leaves `activeElement` = BODY | patch |
| 3 | BH | No bokmål not-found view; the 404 page breaks the per-view rules | low | Probe: `/finnes-ikke` gives Next's default 404 with title "RepRoute". Story 1.1 deferred this to the 1.2 shell | patch |
| 4 | VG, BH | Speech box advance test is masked by the second demo box; announce and focus are unasserted | medium | `.first()` can match the always-page-2 box (kit-demo.tsx:1163); no assertion on the status region or focus | patch |
| 5 | BH, EC | Speech box announces the last page and also focuses it, so it's read twice | low | `advance()` calls `announce(pages[next])`, then focuses the `<p>` on the last page. Direct fix | patch |
| 6 | VG | Toast pause on keyboard focus is untested | low | Only the hover path is tested (shell.spec.ts:556-570) | patch |
| 7 | EC | Toast test can flake: `clock.install()` lets real time flow during actions | low | `runFor(4900)` against a 5000 ms timer; real ms between click and assert add up. Direct fix: `pauseAt` | patch |
| 8 | VG, BH | Two-tone halo on non-`.px-box` controls (TextLink, IconButton on card, dialog options) is untested | low | The focus-ring test covers only a tab link and ButtonPrimary (a `.px-box`) | patch |
| 9 | BH | The 44 × 44 check never measures the Choice dialog options | low | The hit-area test runs with the dialog closed | patch |
| 10 | BH, EC | ChoiceDialog refocus effect keyed only on `question`: swapping options with the same text drops focus | low | `useEffect(..., [question])`; a direct correction is to key it on the option ids too | patch |
| 11 | BH | `.px-bevel` without `--px-bevel-light/-dark` invalidates the whole box-shadow (outline and drop vanish) | low | Only `.btn-*` set them; later kit pieces (Stepper) will use `px-bevel`. Direct fix: var() fallbacks | patch |
| 12 | BH | Numeric spacing classes without tokens fall back to Tailwind's 4 px grid (`pr-8`, `pb-0.5`) | low | Tokens `--spacing-1..6` sit on the 3 px grid; the base `--spacing` is still 0.25rem | patch |
| 13 | VG | ButtonPrimary narrow-width label fallback (`@max-[360px]`) is untested | low | The demo label fits either way; VG disposition is defer until START ØKT (Story 1.4) | defer |
| 14 | EC | Safari: invoker = `document.activeElement` is body after a tap, so focus doesn't return | maybe-false | WebKit doesn't focus buttons on click; only Chromium runs. Settle with a WebKit Playwright run | defer (medium, unverified) |
| 15 | BH, EC | Generator: embedded or 3-segment aliases, object values, missing groups or breakpoints emit invalid CSS silently | low | The current DESIGN.md generates clean CSS (drift test plus e2e). Fix adds guards for states not shown | reject |
| 16 | BH, EC | TabBar exact-match: nested routes such as `/plan/x` won't highlight | low | No nested routes exist; becomes real with the first sub-route | reject |
| 17 | BH | `env(safe-area-inset-bottom)` is inert without `viewportFit: cover` | low | Harmless today; `cover` needs top-inset handling too. Belongs with installability (Story 1.3) | reject |
| 18 | BH | No forced-colors fallback for box-shadow outlines | low | Not required by WCAG 2.2 AA; the fix is a new design surface | reject |
| 19 | BH | Self-hosted font not preloaded (FOUT) | low | Cosmetic; Story 1.3 precaches the font | reject |
| 20 | BH | Toast is a focusable div with no role; no Esc or close; no placement | low | Axe passes; placement belongs to its first real caller (Story 1.7) | reject |
| 21 | EC | StatusRegion drops the first of two announces within 50 ms | low | By design, one announcement per event; no caller sends two | reject |
| 22 | EC | ChoiceDialog: detached invoker, unmount while open, drag-out cancel, empty options | low | None is reachable from current callers; adds guards | reject |
| 23 | EC | SpeechBox: index not reset when `pages` changes; empty pages | low | Demo pages are static; no caller changes pages | reject |
| 24 | EC | Toast: NaN or oversized duration; double dismiss after the timer fires | low | No caller passes a duration; the demo unmounts on dismiss | reject |
| 25 | EC | Token drift test fails on CRLF checkouts | low | macOS and Linux only; no autocrlf in use | reject |
| 26 | EC | fonts.test regex `!` gives an opaque TypeError if fonts.ts is reformatted | low | Developer-only message quality | reject |
| 27 | BH | Radius scan skips pseudo-elements and text-shadow; no axe run with Toast open | low | The indicator and backdrop are flat by construction; text-shadow is hard per DESIGN | reject |
| 28 | BH | `tokens.css` and `package-lock.json` missing from the review diff | false | Excluded on purpose (generated; the drift test verifies it) | reject |
| 29 | BH | Spec says in-review but sprint-status says in-progress | false | step-05 syncs sprint-status | reject |
| 30 | BH | Design Notes still say 3 px / 9 px focus geometry | low | The fix is a spec edit; the deviation is recorded in Implementation Notes | reject |
| 31 | VG | fonts.test checks the import by regex, not by running it | low | VG: the woff2 glyph test and e2e same-origin check cover the real font | reject |

## Design Notes

Outline technique (from the mock): the 3 px outline is four offset box-shadows, so the corner pixels stay open and form the notch. The drop is `0 6px 0 0 var(--color-drop)` because the outline already covers the first 3 px. Box-shadow outlines are not tappable, so components reach 44 px with real size or padding. Focus ring outside bars: `outline: 3px solid var(--color-focus-ring); outline-offset: 3px; box-shadow: 0 0 0 9px var(--color-focus-ring-halo)` (stacked on top of the outline shadows). Inside bars: a mustard outline with no halo.

## Verification

**Commands:**
- `cd frontend && npm run tokens && git diff --exit-code src/styles/tokens.css` -- expected: no diff
- `cd frontend && npm run lint && npx tsc --noEmit && npx vitest run` -- expected: pass
- `docker compose up -d --build --wait && cd frontend && npx playwright test` -- expected: smoke, shell and a11y specs pass
