# Story 5.4: How-To animations for the six launch Exercises

## 2026-12-13 kl. 23:31 — jfossvoll

### Oppgave
Bygge Story 5.4 (`/bmad-build 5.4`): Buddy-animasjoner i Pikselstua-stil for de seks lanseringsøvelsene, sjekket mot en pålitelig kilde. Jens valgte NHI (https://nhi.no/trening/treningsovelser) som kilde.

### Plan
- Spec: [spec-5-4](../../.docs/implementation-artifacts/spec-5-4-how-to-animations-for-the-six-launch-exercises.md). NHI-sidene for de seks øvelsene ble lest først; nærmeste NHI-variant brukt der det ikke fantes en eksakt side (knebøy dype løft, curl med manual, nedtrekk front bredt grep, triceps nedtrekk med flat stang). Skulderpress følger NHIs sittende militærpress.
- Implementert direkte; kunsten tegnet og justert over tre runder med forhåndsvisning.

### Resultat
- `features/logging/how-to-art/`: liten pikselkanvas med Buddys palettroller, sidebilde av Buddy og utstyr, to nøkkelposisjoner per øvelse (40 × 32 kunstpiksler, 6×), farget om til brukerens Buddy-utseende.
- `HowToAnimation` i How-To-dialogen (bilde «Buddy viser <øvelse>», trinnvis loop 0,8 s per bilde, stopper på første bilde ved redusert bevegelse) og bildetekst «Kilde: Norsk Helseinformatikk (NHI)».
- `content/how-to.nb.json`: `animationId`, `source` (navn, sidetittel, URL) og `checkedOn: 2026-12-13` per øvelse.
- Vitest 758, lint og tsc rene; full Playwright 421 grønne (én kjent WebKit-flak bestod ved ny kjøring). Ny e2e for bilde, kilde, redusert bevegelse, 320 px og offline.
- Commit `4e1fa04` på `feat/5-4-how-to-animations`. Sprint-status 5-4 = review. Ikke pushet.
- Etter ønske fra Jens: nøkkelpunkter for teknikk under animasjonen, som på NHI («Utgangsstilling», «Utførelse», og NHIs NB-advarsel på militærpress), omskrevet til bokmål fra de seks NHI-sidene (lest på nytt). Dialogens innhold ruller nå inne i dialogen så «Lukk» alltid synes. Spec oppdatert (Spec Change Log). Vitest 759; logging-, a11y-, shell- og offline-spesifikasjonene grønne (122). Commit `cf5a27c`.

### Åpne punkter
- Telefontest av animasjonene gjenstår.
- Kunsten er sjekket mot NHI-sidenes tekst; en faglig gjennomgang av en trener eller fysioterapeut kan vurderes før lansering.
