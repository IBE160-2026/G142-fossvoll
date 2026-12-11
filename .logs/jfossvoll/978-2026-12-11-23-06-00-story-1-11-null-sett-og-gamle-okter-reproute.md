# Story 1.11: Null-sett-avslutning og gamle økter (RepRoute)

## 2026-12-11 kl. 23:06 — jfossvoll

### Oppgave
Bygg story 1.11 med `/bmad-build`: Buddys snille linje etter null-sett-avslutning, og AD-18-regelen for gamle (stale) økter med dialog på Hjem.

### Plan
- Spec: `.docs/implementation-artifacts/spec-1-11-zero-set-finishes-and-stale-sessions.md` (godkjent, implementert direkte uten subagenter).
- Regel i `rules/session.ts`, data-hooks, Hjem-dialog, melding i minnet (`hjem/notices.ts`), e2e.

### Resultat
- Commit `448ebe5` på `story/1-11-zero-set-and-stale-sessions` (ikke pushet).
- `currentOpenSession`/`staleSessions` (4 t, siste Set-aktivitet teller, kun nyeste er åpen). START ØKT starter ny økt når nyeste er stale.
- Hjem: stale uten Sett lukkes stille; med Sett vises dialog (Fortsett / Avslutt og lagre → /rom og vanlig avslutning). Null-sett-Avslutt viser Buddys `zero-set`-linje som eneste statusmelding.
- Verifisert: Vitest 352, lint, tsc, Playwright 188 grønne. Reviewlagene ble ikke kjørt som subagenter; selvreview er loggført i spec-en (3 lave funn avvist).
- Sprint-status: 1-11 satt til `review`.

### Åpne punkter
- Spec-status er `done`, men PR er ikke laget/merget; sprint-status bør settes til `done` etter merge.
- Stale-sjekken kjører bare når Hjem monteres (ikke på klokka alene).
