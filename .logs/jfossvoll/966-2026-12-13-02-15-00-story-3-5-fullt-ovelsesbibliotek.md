# Story 3.5: Fullt øvelsesbibliotek

## 2026-12-13 kl. 02:15 — jfossvoll

### Oppgave
Bygge story 3.5 (`/bmad-build`): biblioteket på ca. 30–40 øvelser. Storyen var blokkert av PRD Q1; brukeren ba meg lage utkastet selv.

### Plan
- Spec: [spec-3-5-full-exercise-library-content.md](../../.docs/implementation-artifacts/spec-3-5-full-exercise-library-content.md), godkjent av brukeren.
- Utvide `content/` (38 øvelser, 6 nye utstyrstyper på generisk «Apparat»-sprite), `weightType` og `variant`, vise variantetikett i «Velg variant», innholdstester.

### Resultat
- Commit `eadf33f`. 9 nye øvelser (Chins, Hengende beinløft, Armhevinger, Setebro, Beinpress, Brystpress i maskin, Lårcurl i maskin, Beinstrekk i maskin, Tåhev med manualer); 6 nye utstyrstyper; alle 29 gamle id-er beholdt.
- `ExerciseLibrarySheet` viser `variant` (Stang/Manualer/Kabel/Maskin); e2e oppdatert.
- Sprite-testen tillater nå eksplisitt generisk sprite. Nye innholdstester i `content.test.ts`.
- Lint, tsc, Vitest (602) og full Playwright (266, ombygd Docker-frontend) grønt. Implementert direkte, selvgjennomgang uten subagenter.
- Sprint-status: 3-5 satt til `review`. Lukket: variantetiketter (3.3) og full e2e (3.4).

### Åpne punkter
- Nye utstyrstyper bruker generisk «Apparat»-sprite; egne stasjonssprites i Pikselstua-stil er ikke tegnet.
- Biblioteket er fortsatt usortert/ikke gruppert etter kroppsdel (utsatt fra 2.6).
