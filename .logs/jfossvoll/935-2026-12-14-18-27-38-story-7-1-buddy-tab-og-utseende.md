# Story 7.1: Buddy-fanen og Utseende

## 2026-12-14 kl. 18:27 — jfossvoll

### Oppgave
Bygge Story 7.1 med `bmad-build`: en Buddy-fane der Buddy står i hjemmerommet over fire menyrader (Utseende, Rommet, Innstillinger, Premium), og en Utseende-skjerm der brukeren kan endre Buddys utseende etter onboarding.

### Plan
- Ny branch `story/7-1-buddy-tab-and-changing-buddys-look` fra `main` (brukeren valgte det, siden den gamle branchen har åpen PR #72).
- Kompilerte `epic-7-context.md` inline, skrev spec `.docs/implementation-artifacts/spec-7-1-buddy-tab-and-changing-buddys-look.md`. Brukeren avgjorde at Rommet og Premium åpner enkle plassholderskjermer til Story 7.2 og 7.3.
- Hente velgeren ut av `StepBuddy` til en delt `LookPicker`, bygge `UtseendeView` med lagring på hvert trykk, og bygge Buddy-fanen.
- Implementert direkte og selvgjennomgått uten subagenter (jf. brukerens faste valg).

### Resultat
- Commit `0189507` på `story/7-1-buddy-tab-and-changing-buddys-look`: ny `features/buddy/LookPicker.tsx`, `UtseendeView.tsx`, `look-saver.ts` (+ Vitest-test), tre nye ruter (`/buddy/utseende`, `/buddy/rommet`, `/buddy/premium`), `RoomScene` med valgfri Emote, `StepBuddy` bruker `LookPicker`, nye strenger i `content/ui.nb.json` (`screen.buddy.placeholder` fjernet), `e2e/utseende.spec.ts` (9 tester), oppdaterte `shell.spec.ts` og `views.ts`.
- Spec satt til `done`, story 7.1 til `review` og epic 7 til `in-progress` i `sprint-status.yaml`.
- Verifisert: lint, `tsc`, Vitest 945, og Chromium-spesifikasjonene `utseende`, `shell`, `innstillinger` og `onboarding` (127 tester). Den fulle lokale Playwright-kjøringen var ikke ferdig da commiten ble laget (261 av ca. 460 uten feil); CI kjører hele suiten på PR-en.
- Self-review: fire funn, alle avvist (se Review Triage Log i spec-fila). Ingenting utsatt til `deferred-work.md`.

### Åpne punkter
- Telefontest av Buddy-fanen og Utseende (ekte telefon, også 320 px): ligger Buddy og menyradene fint, og er 6×-forhåndsvisningen i Utseende nyttig uten å være sticky når man blar ned til de nederste valgene?
- Buddy-fanen viser alltid glad Buddy, mens Hjem viser trist Buddy etter en tapt uke; vurder å la fanen følge humøret (lav prioritet).
