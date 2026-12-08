# Story 1.2 – Pikselstua-designsystem og app-skall

## 2026-12-08 kl. 21:37 — jfossvoll

### Oppgave
Kjøre `bmad-build` på story 1.2 (`1-2-pikselstua-design-system-and-app-shell`). Appen skal få Pikselstua-utseendet (tokens, pikselfont og delte komponenter) og et faneskall for Hjem, Plan, Fremgang og Buddy som holder WCAG 2.2 AA.

### Plan
- Branch `story/1-2-pikselstua-design-system`, med samme oppsett som 1.1 (subagenter og tre reviewere).
- En utforsker-subagent hentet de relevante reglene fra DESIGN.md, EXPERIENCE.md og key-hjem-mockupen.
- Spec: [spec-1-2-pikselstua-design-system-and-app-shell.md](../../.docs/implementation-artifacts/spec-1-2-pikselstua-design-system-and-app-shell.md).
  - Brukeren besluttet å beholde én spec (ca. 2 200 tokens).
  - Brukeren godkjente rutene: Hjem på `/`, `/plan`, `/fremgang`, `/buddy` og `/komponenter` (testside, noindex).
  - Brukeren godkjente den midlertidige plassholderteksten.

### Resultat
- Commit `d53d98a` på `story/1-2-pikselstua-design-system`. Den er ikke pushet.
- Innhold:
  - `scripts/generate-tokens.mjs` genererer `src/styles/tokens.css` fra DESIGN.md-frontmatter, og en drift-test sjekker at fila er i takt. Basis-`--spacing` følger 3 px-rutenettet.
  - Pixelify Sans er selvhostet via Fontsource, og en fontkit-test sjekker æøå.
  - Komponentsettet ligger i `src/features/kit/`: RpgBox, SpeechBox, ChoiceDialog (native `<dialog>`), knapper, IconButton, TextLink, HeaderBar, TabBar, Toast, StatusRegion og RouteFocus.
  - Faneskallet ligger i `src/app/(tabs)/`: bunnlinje under 1024 px og venstre skinne fra 1024 px. I tillegg `/komponenter` og en 404-side på bokmål.
- Verifisert lokalt:
  - Tokens er i takt.
  - Lint, tsc og Vitest (6) er grønne.
  - Compose er sunn.
  - Playwright 48/48 er grønn: smoke, faneskall og axe for WCAG 2.2 AA på 320 og 1280 px.
  - Skjermbilder bekrefter vegg, RPG-bokser, tabbar og skinne.
- Review: ca. 50 funn ble triagert til 31 rader i specen. 12 ble patchet, blant annet fokus til `<h1>` utenfra fanene, at ButtonPrimary ikke mister fokus når den er opptatt, 404-siden, Speech box, ChoiceDialog, bevel-fallbacks, spacing-rutenettet og flere tester. 2 ble utsatt til `deferred-work.md`, og resten ble avvist med begrunnelse.
- Status: specen står på `done`, og sprint-status på `review`.

### Åpne punkter
- Story 1.3: legg til `viewportFit: "cover"` med håndtering av safe area (topp og bunn) når appen gjøres installerbar.
- Story 1.4: test at ButtonPrimary faller tilbake til `pixel-label` under 360 px når START ØKT kommer (står i `deferred-work.md`).
- Sjekk med en WebKit-kjøring i Playwright at ChoiceDialog gir fokus tilbake i Safari etter et trykk (står i `deferred-work.md`).

## 2026-12-08 kl. 21:41 — jfossvoll

### Oppgave
Pushe branchen for story 1.2 og åpne en PR.

### Plan
- Pushe `story/1-2-pikselstua-design-system`, opprette en PR mot `main` og følge med på CI.

### Resultat
- PR #4: https://github.com/IBE160-2026/G142-fossvoll/pull/4. CI er grønn (frontend, backend, Compose og Playwright med shell- og a11y-specs). Deploy er hoppet over, siden det er en PR.

### Åpne punkter
- Ingen nye.

## 2026-12-08 kl. 21:50 — jfossvoll

### Oppgave
Merge PR #4 og følge med på deployen av story 1.2.

### Plan
- Merge når CI er grønn, følge med på kjøringen på `main` og verifisere produksjon.

### Resultat
- PR #4 er merget (`59700db`). Deploy-jobben er grønn, og alle tre tjenestene har status SUCCESS.
- I produksjon svarer `/`, `/plan` og `/komponenter` 200 med riktig tittel, `/finnes-ikke` svarer 404 med «Fant ikke siden – RepRoute», og `/api/health` svarer ok. Hele Playwright-suiten mot produksjons-URL-en er grønn (48/48), inkludert axe.
- Sprint-status: story 1.2 er satt til `done` på branchen `chore/story-1-2-done`.

### Åpne punkter
- Ingen nye.
