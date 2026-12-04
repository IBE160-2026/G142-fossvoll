# Arkitektur for RepRoute

## 2026-12-04 kl. 22:01 — jfossvoll

### Oppgave
Lage arkitektur-spinen for RepRoute med `bmad-architecture` (coaching path) på gjenbrukt stack fra `technology.md`. Den skal være byggegrunnlag for Jens og byggeagentene, og sensor skal kunne forstå den.

### Plan
- Bygget på den ferdige PRD-en, UX-spinene og `technology.md`, og tok de store valgene ett om gangen sammen med brukeren.
- Avklarte på nett at offline i nettleser er realistisk: Serwist, IndexedDB, ingen bakgrunnssynk i Safari, og hvordan Safari kan slette lagrede data.
- Destillerte spinen fra memloggen.
- Kjørte fire uavhengige gjennomganger parallelt: avstemming mot PRD/UX, rubrikk, versjonssjekk på nett og en adversarial gjennomgang. Fiksene ble lagt inn.
- Laget en forklaringsside for sensor.

### Resultat
- **Spine:** `.docs/planning-artifacts/architecture/architecture-Your Gym-2026-12-04/ARCHITECTURE-SPINE.md` (`status: final`), med memlog og `reviews/` (fire gjennomganger).
- **Paradigme:** local-first, facts-only. Telefonen lagrer bare fakta, og én TypeScript-regelmodul regner ut XP, nivå, humør, streak og neste økt. FastAPI står bare for identitet, synk, AI og push.
- **Beslutninger AD-1–AD-20, de viktigste:**
  - Ved konflikt vinner siste endring per post, og slettede poster merkes som slettet i stedet for å fjernes.
  - Én frossen «økt fullført» per økt.
  - Økten tar en kopi av Workout ved start.
  - Synkronisering skjer bare mens appen er åpen, med fast postformat og sekvensnummer.
  - KI velger bare mellom gjennomgåtte alternativer og skriver aldri tekst selv.
  - Innhold ligger som JSON i repoet.
  - Rommene lages i HTML/CSS, ikke canvas.
  - Én offentlig adresse via Caddy.
  - Mandagshilsen sendes som web push fra en cron-jobb hvert 15. minutt.
  - Passordet lagres aldri på enheten ved offline registrering (brukerens valg B).
- **Stack (versjoner verifisert 2026-12-04):**
  - Frontend: Next.js 16.5 og Serwist turbopack 9.6.
  - Lokal lagring: Dexie 4.4.
  - Backend: FastAPI 0.165, Python 3.14, pydantic-ai 2.78 og pywebpush 2.5.
  - Drift: Supabase session pooler og Railway.
- **Kildeoppdatering:** PRD FR-1 og EXPERIENCE.md (offline-delen og UJ-1) har nå passordregelen.
- **Forklaringsside for sensor:** `architecture-explainer.html` i samme mappe, også publisert som privat artifact: https://claude.ai/artifact/PLDpkFqV71hJYJ3Ky2Df2N
- **Kontroll:** lint gir 0 funn. Mermaid-diagrammene parser (sjekket av rubrikkgjennomgangen).
- **Commit:** `af8d775`. Pushet til `origin/main` sammen med loggcommitene.
- **Lukket i `issues.md`:** KI-rollen i prototypen og synkkonflikter/opptatt e-post (PRD Q12).

### Åpne punkter
- Del forklaringssiden med sensor via Share-menyen. Den er privat nå.
- Før lansering trengs backup til R2, oppetidsovervåking og e-post for tilbakestilling av passord. GDPR og brukere under 18 står allerede i listen.
- Neste steg i flyten: `bmad-spec` (valgfritt) og deretter `bmad-create-epics-and-stories`.
