# Story 4.5: Fremgang-oversikt og historikk

## 2026-12-13 kl. 13:48 — jfossvoll

### Oppgave
Bygge Story 4.5 med `bmad-build`: Fremgang-fanen skal vise Nivå-merket med «n økter fullført» og en liste over fullførte økter (nyeste først), og et tomt-tilstand med tomme diagramrammer, Buddys linje og START ØKT.

### Plan
- Spec: [spec-4-5-fremgang-overview-and-history.md](../../.docs/implementation-artifacts/spec-4-5-fremgang-overview-and-history.md) (godkjent uten åpne spørsmål).
- Ren `rules/history.ts`, `useEarnedSetCounts`, delt START ØKT-hook, `features/fremgang/*`, nye strenger og Buddy-linje, e2e.

### Resultat
- Commit `1cff672` på grenen `story/4-5-fremgang-overview-and-history` (ikke pushet).
- Nytt: `rules/history.ts` (+ test), `useEarnedSetCounts` i `data/sets.ts`, `features/hjem/use-start-session.ts` (brukes av Hjem og Fremgang), `features/fremgang/` (view, rad, diagramramme), linja `fremgang-empty`, `e2e/fremgang.spec.ts`; `e2e/seed.ts` tar valgfri `loggedSetCount`.
- Beslutning: nullsett-rader viser «Ingen sett» og ingen XP-tall.
- Verifisert: lint, tsc, Vitest (684) og full Playwright (297) grønne. Inline selv-review, ingenting utsatt. Sprint-status: 4-5 satt til `review`.

### Åpne punkter
- Telefontest av Fremgang på ekte iPhone/WebKit.
- Radene er ikke trykkbare ennå (kommer i Story 4.7); diagramrammene fylles i Story 4.6.
