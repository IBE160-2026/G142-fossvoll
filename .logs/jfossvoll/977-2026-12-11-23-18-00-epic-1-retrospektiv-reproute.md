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

## 2026-12-12 kl. 11:43 — jfossvoll

### Oppgave
Svare på retroens åpne spørsmål og følge opp valgene: flytte story 1.7b til Epic 7, committe dokumentene og pushe.

### Plan
- Notere svarene i retro-dokumentet.
- Flytte Buddys per-sett-reaksjon til Epic 7 i `epics.md` og `sprint-status.yaml`.
- Committe og pushe.

### Resultat
- Jens bestemte at 1.7b kan vente til Epic 7, og at eksaminator bruker iPhone. Dermed er plattformsjekkene (A-4) et must før eksaminatortest.
- `epics.md`: Story 1.7s AC er strøket for løft, jubel og slurk, og ny **Story 7.6** er lagt inn. `sprint-status.yaml` fikk `7-6-buddy-s-reaction-to-a-logged-set: backlog`.
- Retro-dokumentet viser A-1 som utført.
- Commit `241c26c`: retro-dokument, sprint-status og epics.md. Pushet sammen med denne loggen.

### Åpne punkter
- `epic-1-context.md` lister fortsatt 11 stories (A-5).
- Er Supabase-prosjektet aktivt før eksaminator tester (det pauser etter en uke uten aktivitet)?
