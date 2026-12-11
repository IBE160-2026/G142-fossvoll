# Story 1.8b: Rette et sett (RepRoute)

## 2026-12-11 kl. 02:12 — jfossvoll

### Oppgave
Committe at story 1.8 er satt til done i sprint-statusen, og deretter bygge story 1.8b med `bmad-build`. Et feiltastet sett skal kunne rettes eller slettes fra pipen sin på loggearket.

### Plan
- Spec: [spec-1-8b-fix-a-set.md](../../.docs/implementation-artifacts/spec-1-8b-fix-a-set.md). Omfanget kom fra `deferred-work.md` (delt ut av story 1.8).
- **Beslutninger (Jens):**
  - «Endre sett» redigeres i selve dialogen: innholdet byttes på stedet med kg/reps-steppere og [Avbryt] [Lagre].
  - Hele specen beholdes, selv om den er over størrelsesmålet (ca. 2 000–2 400 tokens).
- **Fremgangsmåte:**
  - En subagent implementerte specen.
  - Jeg sjekket diffen mot oppgavene og matrisen.
  - Tre reviewere gikk gjennom koden (blind hunter, edge case hunter, verification gap). Funnene ble sortert, og tre patcher ble sendt tilbake til subagenten.
  - Til slutt full verifisering.

### Resultat
- **Sprint-status:** 1.8 satt til done og committet på `main` (`c2b3046`). 1.8b står som `review`.
- **Story 1.8b** er committet lokalt på grenen `story/1-8b-fix-a-set` (`3d4eb32`), ikke pushet.
  - **Repository:** `editSet` og `deleteSet` i `frontend/src/data/sets.ts`. Settet og outbox-oppføringen skrives i samme transaksjon, med LWW `updatedAt`. Slett er en tombstone (`deletedAt`), og raden beholdes. `writeEditable` har fått et `tombstone`-flagg.
  - **Regel:** `setPips` i `rules/logging.ts` gir max(planlagt, logget) piper, og ingen «nå»-pip etter at planen er nådd.
  - **UI:**
    - En ferdig pip er en knapp («Sett 2, 60 kilo, 8 reps, logget», `aria-haspopup="dialog"`).
    - Ny `SetActions.tsx` med Avbryt · Endre sett · Slett sett, der «Slette settet?» og redigeringen byttes inn på stedet.
    - Ny `SetFields.tsx`: kg/reps-feltene deles mellom arket og dialogen.
    - `ChoiceDialog` har fått et valgfritt innholdsfelt (`children`).
    - Én statusmelding per endring eller sletting. Fokus går tilbake til pipen, eller til tittelen etter sletting.
  - **Review:** 16 funn, 3 patcher.
    - Lagre uten endring lukker nå som avbryt.
    - Pip-knappen har fått `aria-haspopup`.
    - Tre nye e2e-tester: dobbelttrykk på Slett, mislykket redigering og Lagre uten endring.
    - Resten ble avvist med begrunnelse i specens Review Triage Log.
- **Verifisert:**
  - lint, `tsc` og Vitest: 280/280.
  - Playwright: 151/151 i siste fulle kjøring, med `fix-set.spec.ts` på 12 tester.
  - Joystick-testen i `logging.spec.ts` («its first move collapses the sheet …») feilet én gang. Et stresstest-kjøring mot baseline-commiten feilet like ofte (7/40 og 5/40, mot 7/40 og 6/40 med 1.8b). Den er altså ustabil fra før, og er ført i `deferred-work.md`.
- Lukket punktet «story 1.8b: rette et sett» i `issues.md`.
- Grenen `story/1-8b-fix-a-set` er pushet, og PR #16 er åpnet mot `main`: https://github.com/IBE160-2026/G142-fossvoll/pull/16. PR-en har også med `c2b3046` (1.8 satt til done).
- CI var grønn, og PR #16 er merget til `main` (`a3079e8`). Deployen til Railway gikk gjennom, og produksjon (https://proxy-production-9860eeb8.up.railway.app) serverer 1.8b-koden. 1.8b står fortsatt som `review` til den er testet på iPhone.

### Åpne punkter
- Test 1.8b på ekte iPhone: trykk på en ferdig pip, steppere i dialogen, Slett-bekreftelsen, og fokus tilbake til pipen eller tittelen.
- Gå gjennom teksten: «Sett n endret, … .» og «Sett n slettet.», og at Buddys «Jeg fikk ikke lagret settet. Prøv igjen?» brukes ved mislykket endring eller sletting, der det ikke finnes noen «Prøv igjen»-knapp.
- Story 1.9: bestem hva XP-baren i økta gjør når et sett slettes (XP = loggede sett × 15, mot regelen «XP tas aldri tilbake»).
- Joystick-testen i `logging.spec.ts` er ustabil under parallell last (ført i `deferred-work.md`).

## 2026-12-11 kl. 18:20 — jfossvoll

### Oppgave
Sette story 1.8b til done i sprint-statusen etter at Jens hadde testet på telefon.

### Plan
- Endre `1-8b-fix-a-set` fra `review` til `done` i `sprint-status.yaml` og committe.

### Resultat
- 1.8b står som `done` (commit `0d86c04` på `main`). Funnene fra telefontesten ble rettet i PR #17, se [rommet-etter-telefontest-reproute](981-2026-12-11-18-03-40-rommet-etter-telefontest-reproute.md).
- Lukket punktet «test 1.8b på ekte iPhone» i `issues.md`.

### Åpne punkter
Ingen nye.
