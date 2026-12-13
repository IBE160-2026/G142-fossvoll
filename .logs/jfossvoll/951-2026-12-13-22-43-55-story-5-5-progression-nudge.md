# Story 5.5: Progression nudge

## 2026-12-13 kl. 22:43 — jfossvoll

### Oppgave
Bygge Story 5.5 (`/bmad-build 5.5`): Buddy foreslår et lite vektsteg når tyngste vekt på en øvelse har stått stille to uker på rad, med «!» ved ankomst, melding, forhåndsutfylt kg med «ny!» og valget «Behold».

### Plan
- Spec: [spec-5-5](../../.docs/implementation-artifacts/spec-5-5-progression-nudge.md) (~1900 tokens, beholdt samlet etter godkjenning). Implementert direkte, selv-review inline og skjermbildesjekk.

### Resultat
- `rules/nudge.ts`: tyngste sett per ISO-uke, to like uker på rad, +2,5 kg stang/maskin/kabel og +1 kg manualer, aldri kroppsvekt; undertrykt når siste økts tyngste sett var svært tungt (RPE ≥ 9,5, 9–10, Tung). 14 enhetstester.
- `NudgeAnswer`-hendelse skrives av `logSet` i samme transaksjon som sett 1 (`step`/`keep`), maks én per økt og øvelse.
- Logging-arket: Buddys melding, Segmented «62,5 kg · ny!» / «Behold 60 kg», bildetekst, kg-Stepper med «ny!»-merke («62,5 kilo, ny»). «!» over Buddy ved ankomst; trykk åpner arket.
- Telefonarket kan nå krympe med indre rulling, slik at LOGG SETT alltid synes (var skjult ved 320 × 568 med nudge).
- Vitest 747, lint og tsc rene; full Playwright 415 grønne, ny `e2e/nudge.spec.ts` (6 tester).
- Commit `05bdff9` på `feat/5-5-progression-nudge`. Sprint-status 5-5 = review. Ikke pushet.

### Åpne punkter
- Telefontest av nudge-flyten (ekte enhet/Safari) gjenstår.
- «!»-lyden (myk klokke) kommer med lydinnstillingene i Epic 7.
