# Story 1.10: Avslutt i garderoben med én feiring (RepRoute)

## 2026-12-11 kl. 22:22 — jfossvoll

### Oppgave
Kjøre `/bmad-build 1.10`: avslutte en økt med loggede sett i garderoben, med XP, nytt nivå og én samlet feiring. Etterpå to spørsmål som kan hoppes over, Buddys tilbakemelding, og FERDIG tilbake til Hjem med riktig nivå og neste økt.

### Plan
- Spec: [spec-1-10-finish-at-the-garderobe-with-one-celebration.md](../../.docs/implementation-artifacts/spec-1-10-finish-at-the-garderobe-with-one-celebration.md). Den er på cirka 2 700 tokens, og du valgte å beholde hele.
- Beslutninger du tok:
  - Jubelkunsten `a-cheer0/1` portes fra `buddy-1.html`.
  - Regelen og teksten for tilbakemeldingslinjene ble godtatt (Lav energi vinner, ellers bestemmer følelsen, og ingen svar gir hopp-over-linjen).
  - Tilbake med alle øvelser ferdige avslutter økta med en gang.
- Implementert av en underagent på grenen `story/1-10-finish-at-the-garderobe`. Så kjørte tre reviewere (blind, edge-case og verification-gap) gjennomgang, og tre små fikser ble gjort.

### Resultat
- **Commit:** `5503775` (feat(rom): story 1.10 …), kun lokalt.
- **Data:** `finishSession` lagrer `SessionFinished` med frosset `loggedSetCount` før animasjonen. Ny hendelse `SessionFeedback`. Ingen ny Dexie-versjon.
- **Regler:** nivået utledes i `rules/level.ts` (`finishesOf`), og tilbakemeldingsregelen og minuttene ligger i `rules/finish.ts`.
- **Rommet:**
  - Tilbake, «Avslutt økta»-boksen og ankomst i dokket modus spør «Avslutte økta nå? …» når øvelser gjenstår, avslutter med en gang når alt er ferdig, og bruker null-sett-dialogen ved 0 sett.
  - Animasjonen varer under 2 sekunder: jubel med gyllen glød, deretter går Buddy ut. Ett trykk eller en tast hopper over.
- **Finish-visning:** vises på plass i rommet med nivåkort, oppsummering, full XP-bar og «+X XP», to Segmented-spørsmål med hopp over, Buddys linje og FERDIG. Ny kit-komponent: `Segmented`.
- **Hjem:** nivåmerket teller fullførte økter og skjules mens dataene lastes.
- **Tester:**
  - lint, `tsc` og Vitest 344/344 er grønne, og Playwright 184/184.
  - Ny `e2e/finish.spec.ts` dekker alle radene i matrisen.
  - To eldre spec-filer er tilpasset (tilbake-knappen og dokket ankomst i garderoben).
- **Review:** 17 funn. 3 er fikset, 13 avvist med begrunnelse og 1 utsatt (i `deferred-work.md`). Alt står i specens triage-logg.
- **Story-status:** `review` i sprint-status, og specen er `done`.
- Lukket fra issues: «Avslutt økta» gjorde ingenting med loggede sett, og kortet tåler nå at Finish-XP er høyere enn 15 × levende sett.

### Åpne punkter
- Test 1.10 på en ekte iPhone: jubel og utgang, hopp over med trykk, nivåkortet på en smal skjerm, spørsmålene og FERDIG til Hjem med «Nivå 2» og Helkropp B. Sett deretter 1.10 til done.
- Ingen test dekker at rommet kommer seg når `finishSession` avvises, for eksempel når økta ble avsluttet i en annen fane rett før trykket (står i `deferred-work.md`).
- Buddy går ut med gå-rammene fra siden, fordi det ikke finnes kunst av ham bakfra. Vurder en ramme der han går bort fra skjermen.
