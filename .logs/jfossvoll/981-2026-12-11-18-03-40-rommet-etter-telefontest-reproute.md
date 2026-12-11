# Treningsrommet etter telefontesten (RepRoute)

## 2026-12-11 kl. 18:03 — jfossvoll

### Oppgave
Jens testet appen på telefon etter story 1.8b og ville rette ett punkt om gangen: rommet føltes tomt og stasjonene sto på én linje, arket var trangt og dekket maskinen, styrespaken var for rask og vanskelig å styre, og arket spratt opp og avbrøt gåingen mellom maskinene.

### Plan
- Ett punkt om gangen på grenen `fix/room-zigzag`, med skjermbilder og test på telefon via http://192.168.0.104 etter hver endring, før neste punkt.
- Til slutt: oppdatere e2e- og enhetstestene, føre de nye reglene inn i UX-dokumentene, committe og åpne PR.

### Resultat
- **Sikk-sakk-rom:** annenhver stasjon står på en fremre rad 72 art px lenger ned på gulvet, og stasjonene står 40 art px fra hverandre. Taggene står under hver sin maskin.
- **Gulvpynt:** matter, planter, kettlebells, manualer og medisinballer på tilfeldige, men faste steder for hver økt. Den holder seg unna maskiner, tagger, døra, garderoben og Buddys gangveier.
- **Arket på telefon:** fast høyde og aldri scrolling. Rommet krymper i stedet, og et vertikalt kamera holder maskinen man bruker synlig. «Første gang!» står nå i bildeteksten under LOGG SETT.
- **Øvelsesbokser:** på telefon gir ankomst én boks per øvelse under taggen, og boksen åpner arket. Garderoben får boksen «Avslutt økta». Docket visning (desktop og liggende) åpner fortsatt arket direkte.
- **Flytende styrespak:** kommer frem under fingeren når man holder på gulvet. Den er 128 px og gjennomsiktig. Farten følger hvor langt man drar, med maks 400 px/s. Buddy kan gå fritt på hele gulvet, og slipper man langt fra en maskin, teller det ikke som ankomst.
- **Feil rettet:**
  - Kameraet panorerte etter et stopp med styrespaken, fordi fokus hadde flyttet seg til taggen Buddy forlot.
  - Et trykk rett etter en dra-bevegelse ble svelget.
  - Fokus-panorering ble feil under zoom.
  - Boksen for mislykket lagring dekket den fremre raden.
- **Tester:** lint og `tsc` grønt, Vitest 292/292 og Playwright 153/153. De nye styrespak-testene ga 60/60 under parallell last.
- **Dokumentasjon:** `EXPERIENCE.md` og `DESIGN.md` har fått de nye reglene og en datert merknad «Changes after the first phone test». Tokenet `spacing.joystick` er nå 128 px.
- **Git:** commit `dff2b04` på `fix/room-zigzag`, pushet, PR #17: https://github.com/IBE160-2026/G142-fossvoll/pull/17
- CI var grønn, og PR #17 er merget til `main` (`f786e19`). Deployen til Railway gikk gjennom, og produksjon (https://proxy-production-9860eeb8.up.railway.app) serverer den nye koden.

### Åpne punkter
- Test PR #17 på ekte iPhone: styrespaken med begge tomlene, boksene ved knebøystativet og garderoben, arket ved en maskin på fremre rad på kort telefon, og knipe-zoom i rommet.
- Fjern innstillingen for styrespak-side (Styrespak) fra story 7.4 i `epics.md` og fra listen over lokale innstillinger i arkitekturen. Den trengs ikke lenger med flytende styrespak.
- Vurder å tegne Buddy og gulvpynten i rekkefølge etter hvor langt ned på gulvet de står. Nå står Buddy alltid foran pynten.
- «Avslutt økta» under garderoben gjør ingenting med sett logget før story 1.10 er bygget.
