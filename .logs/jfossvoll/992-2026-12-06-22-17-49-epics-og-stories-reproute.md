# Epics og stories for RepRoute

## 2026-12-06 kl. 22:17 — jfossvoll

### Oppgave
Finne neste BMad-steg etter arkitekturen (bmad-help), og deretter bryte PRD, arkitektur og UX-spines ned i epics og user stories med akseptansekriterier (bmad-create-epics-and-stories). En påbegynt bmad-project-context ble avbrutt etter brukerens ønske før noe ble skrevet.

### Plan
- bmad-help: kartla status (brief, research, PRD, UX og arkitektur ferdige; ingen epics) og anbefalte Create Epics and Stories.
- bmad-project-context: startet i adopt-modus, avbrutt av brukeren i intervjuet. Ingen filer endret.
- bmad-create-epics-and-stories, steg 1–4: hentet ut krav fra PRD, arkitektur-spine, DESIGN.md + EXPERIENCE.md og de to UX-gjennomgangene → designet 7 epics → skrev stories epic for epic med godkjenning → sluttvalidering.

### Resultat
- Ny fil `.docs/planning-artifacts/epics.md` (status: final): 28 FR, 8 NFR, 29 arkitekturkrav (AR), 43 UX-designkrav (UX-DR), FR-dekningskart og 7 epics med 45 stories:
  1. Første økt i treningsrommet (11 stories, inkl. scaffold og tidlig Railway-deploy)
  2. Møt Buddy og få en plan (6)
  3. Form planen selv (6)
  4. Buddy hjemme: Hjem, humør, rekke og fremgang (7)
  5. Coach Buddy: innsats, teknikk og progresjon (5)
  6. På nett: konto, synk og AI (5)
  7. Gjør den til din: rom, innstillinger, hilsen og Premium (5)
- Brukerbeslutninger skrevet inn i dokumentet: standard Innsats-skala = Lett/middels/tung (PRD Q13); «veldig tungt»-terskler RPE ≥ 9,5, 9–10 på 1–10 og «Tung» (PRD Q10); FR-6-konfliktregel: 1 poeng per «ja» (jobb, travle helger, barn, skole), realistisk maks = 6 − poeng (min. 2), Buddy foreslår maks når ukemålet er over; Gym Room før onboarding; deploy tidlig; 7 epics.
- Validering: alle FR, NFR, AR og UX-DR dekket; to fremoveravhengigheter rettet (1.5 og 7.1).
- `epics.md` committet som `6b3867a` («Legg til epics og stories for RepRoute») og pushet til `origin/main` sammen med loggen.
- Lukket i issues.md: Innsats-skala (Q13) og «veldig tungt»-terskler (Q10).

### Åpne punkter
- Story 3.5 (fullt øvelsesbibliotek) og 5.4 (How-To-animasjoner) er blokkert til øvelsesbibliotek og teknikkilde er valgt (allerede i issues.md).
- Før beslutningene fra epics (Q10, Q13, FR-6-regelen) tilbake til PRD-en.
