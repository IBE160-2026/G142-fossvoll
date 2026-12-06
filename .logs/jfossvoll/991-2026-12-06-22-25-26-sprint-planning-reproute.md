# Sprint planning for RepRoute

## 2026-12-06 kl. 22:25 — jfossvoll

### Oppgave
Finne neste BMad-steg etter epics (bmad-help), og deretter kjøre sprint planning (bmad-sprint-planning): sjekke at planleggingen er klar for implementering og lage sporingsfila som utviklingsagentene følger.

### Plan
- bmad-help: brief, research, PRD, UX, arkitektur og epics er alle `final`; ingen `implementation-artifacts` ennå → anbefalte Sprint Planning.
- Readiness-gate: leste kravinventaret og alle 45 stories i `epics.md` mot PRD (åpne spørsmål), arkitektur-spine og EXPERIENCE.md.
- Dommen ble CONCERNS. Brukeren valgte «rett først, generer så».
- Generering med `sprint_plan.py generate`.

### Resultat
- Readiness-funn (ingen blokkerer Epic 1):
  1. «Sign-up»-uka som Mood og første-uke-regelen bygger på, var ikke definert → rettet: Story 4.3 lager en ren `rules/`-funksjon (ISO-uka for første `GoalChange`, ellers første `SplitChosen`, avledet og aldri lagret); Story 4.4 viser til den.
  2. Stories 6.2/6.3 brukte Innstillinger → konto før 6.4 laget den → rettet: Story 6.1 lager Konto-seksjonen; 6.2–6.4 bygger på den.
  3. Epic 1 lar Buddy si «John» før navnet spørres om i 2.2 → rettet: Story 1.4 krever navnløse varianter av alle Buddy-linjer som bruker navnet.
  4. Kjent og akseptert: Story 3.5 og 5.4 er blokkert på innholdsbeslutninger (står alt i issues.md); Epic 2 bruker plassholder-øvelser som utvikleren velger.
  5. Dokumentdrift: PRD lister fortsatt Q10/Q13 som åpne (alt i issues.md); EXPERIENCE.md (State Patterns → First launch offline) sier at passordet lagres lokalt, i strid med AR-20. Epics følger arkitekturen etter presedensregelen.
- `.docs/planning-artifacts/epics.md` endret (10 linjer inn, 3 ut).
- Ny fil `.docs/implementation-artifacts/sprint-status.yaml`: 7 epics, 45 stories (alle `backlog`), 7 retrospektiver (`optional`). Skriptets advarsler gjaldt bare dokumenttittelen og «## Epic List» og er ufarlige.
- Story-nøklene inneholder æ/ø/å (f.eks. `3-6-endre-mål`), fordi skriptet bygger dem fra titlene.
- `epics.md` og `sprint-status.yaml` committet som `ddcf8bc` («Sprint planning for RepRoute: readiness fixes and sprint status») og pushet til `origin/main` sammen med loggen.

### Åpne punkter
- Rett EXPERIENCE.md (State Patterns → First launch offline): passordet lagres aldri lokalt (AR-20).
