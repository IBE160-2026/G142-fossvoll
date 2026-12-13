# Story 4.6: Fremgang-diagrammer med tabellvisning

## 2026-12-13 kl. 16:15 — jfossvoll

### Oppgave
Bygge Story 4.6 med `bmad-build`: vektdiagram (trappetrinn per uke for én øvelse, «Bytt øvelse») og diagram over økter per uke med ukemål, begge med tekstsammendrag, verktøytips og «Vis som tabell».

### Plan
- Spec: [spec-4-6-progress-charts-with-table-views.md](../../.docs/implementation-artifacts/spec-4-6-progress-charts-with-table-views.md) (godkjent uten åpne spørsmål).
- Ren `rules/progress.ts`, `useLiveSets`, felles `PickerSheet`, diagramkomponenter i `features/fremgang/`, e2e.

### Resultat
- Commit `119c520` på grenen `story/4-6-progress-charts-with-table-views` (ikke pushet).
- Beslutninger: siste 8 uker; ukene uten sett bærer forrige verdi flatt uten markør; standardøvelse = den med nyeste sett; fall vises nøytralt («−5 kg»); diagrammene er bygd av CSS-bokser (ingen bibliotek), én fokuserbar knapp (≥ 44 px) per uke, så diagrammet ruller innvendig på 320 px.
- `WorkoutPickerSheet` er nå en tynn innpakning rundt nye `features/kit/PickerSheet.tsx`.
- Verifisert: lint, tsc, Vitest (700) og full Playwright (303) grønne. Inline selv-review, ingenting utsatt. Sprint-status: 4-6 satt til `review`.

### Åpne punkter
- Telefontest av diagrammene (verktøytips, rulling på smal skjerm) på ekte iPhone/WebKit.
- Fremgang viser fortsatt 4.5s tomme rammer når det ikke finnes en fullført økt, selv om det finnes sett.
