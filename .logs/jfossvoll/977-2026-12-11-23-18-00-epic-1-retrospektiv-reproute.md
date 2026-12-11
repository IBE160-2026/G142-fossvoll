# Epic 1 retrospektiv

## 2026-12-11 kl. 23:18 — jfossvoll

### Oppgave
Kjøre `bmad-retrospective` for Epic 1 (alle 12 stories `done`) og få kildebelagte funn, handlingspunkter og en akseptansedom.

### Plan
- Samle bevis: epics.md, spec-1-*.md, deferred-work.md, loggene, git-range `2da4000^..HEAD` via `git_evidence.py`.
- Analysere: lagdeling, størrelsesvekst, spec mot som-bygget, grenseflater mellom stories.
- Atferdssjekk: Vitest, eslint, tsc, Playwright og pytest.
- Skrive retro-dokumentet og oppdatere sprint-status med `sprint_status.py`.

### Resultat
- Retro-dokument: `.docs/implementation-artifacts/epic-1-retro-2026-12-11.md`. Dom: **accepted-with-open-items**, kriterier deklarerte.
- Sprint-status: `epic-1-retrospective` satt til `done`, 7 handlingspunkter lagt til i `action_items`.
- Atferd på `main` (a650e28): Vitest 352/352, eslint og tsc rene, Playwright 188/188 (kun chromium), pytest 19/19.
- Hovedfunn:
  - Buddys per-sett-reaksjon (story 1.7b) er ikke bygget og har ingen story.
  - Rom-redesignen `dff2b04` kom uten story eller spec.
  - `RoomView.tsx` er på 1000 linjer.
  - To kjente ustabile e2e-tester.
  - Uverifiserte WebKit- og tekststørrelsesantakelser.
  - `SessionFinished.id`-konflikten må løses før Epic 6.
- Ikke kjørt: separat `bmad-review`-pass, dependency-cruiser og duplikatverktøy, ekte iPhone og utrullet URL. Retro-dokumentet og sprint-status er ikke committet.

### Åpne punkter
- Avgjør story 1.7b (Buddys reaksjon på logget sett): ny story eller flytt til Epic 7, og rett AC i epics.md.
- Stabiliser de to ustabile e2e-testene før Epic 2.
- Splitt `RoomView.tsx` før neste story som endrer rommet.
- Legg til WebKit-prosjekt, tekst-200 %-sjekk og to-fane-oppgraderingstest i Playwright.
- Rett spesifikasjonene til som-bygget (1.8/1.8b, Styrespak-innstillingen, rom-redesignen).
- Før Epic 6: løs `SessionFinished.id` = Session-id i arkitekturen.
