# Epic 8 med underagenter

## 2026-12-14 kl. 21:30 — jfossvoll

### Oppgave
Gjøre ferdig Epic 8 med underagenter. Stoppet før alt var ferdig fordi økten skulle lukkes til fordel for den andre økten.

### Plan
- 8.2 og 8.6 bygget parallelt av hver sin agent, i hvert sitt worktree, med egen Docker-stack.
- Deretter 8.3 → 8.4 → 8.5 etter hverandre. Ikke startet.
- Alt lokalt: ingen push eller PR.

### Resultat
- **8.1** (fra tidligere i dag, se [story-8-1-rate-limiting](934-2026-12-14-19-05-05-story-8-1-rate-limiting.md)): committet på `story/8-1-limit-how-fast-anyone-can-try`, status `review`.
- **8.2** Glemt passord: `fa080da` (wip) på `story/8-2-forgot-my-password`, status `in-progress`. ruff og pytest (162) grønne; lint, `tsc` og Vitest (958) grønne før siste lille endring i `SignInForm.tsx`. Playwright én full kjøring: 491 bestod, 12 feilet, 1 hoppet over, ikke kjørt på nytt. To av feilene var feil i spec-en (rettet), de ti andre skyldes trolig belastning (ikke bevist). Hovedflyten for nytt passord er aldri kjørt i nettleser. Handoff med neste steg i `spec-8-2-forgot-my-password.md`.
- **8.3, 8.4** ikke startet.
- **8.5** ikke startet, men avblokkert. Jens bestemte: ingen aldersgrense (Steg 1 får da ingen aldersbekreftelse), dataregion West EU, notatet lister alle fire (Supabase, Railway, OpenRouter, Resend), og ingen e-postadresse vises.
- **8.6** Deploy-sjekk: `7480eb1` på `story/8-6-know-the-deploy-worked-and-keep-a-copy` (worktree `Your Gym-8.6`), status `in-progress` til drifts-sjekkene i `docs/ops.md` er gjort. Agenten meldte: pytest 152, Vitest 947, lint og `tsc` grønne; Playwright 469 bestod, 18 feilet under belastning og bestod alle med én worker, 1 hoppet over. De nye CI-stegene har aldri kjørt på GitHub.
- 8.2 og 8.6 bygger på 8.1-grenen, så 8.1 merges først. Test-stackene `reproute82` og `reproute86` er fjernet.

### Åpne punkter
- 8.2: kjør `reset.spec.ts` og hele Playwright på en rolig maskin, se over de nye skjermene på 375 px, sett til `review`.
- 8.2: les bokmålsteksten i e-posten (`backend/app/modules/identity/reset.py`).
- 8.2: Resend trenger et eget domene, og `APP_BASE_URL` må settes sammen med nøkkel og avsender (`docs/deploy.md` steg 3b).
- 8.3 og 8.4: ikke bygget.
- 8.5: ikke bygget; bygges etter 8.4 med beslutningene over.
- Før ekte brukere: personvernnotatet må si hvordan man kontakter behandlingsansvarlig (GDPR), f.eks. en egen adresse for appen.
- Før ekte brukere: uten aldersgrense kan barn under 13 registrere seg, og de kan i Norge som hovedregel ikke samtykke selv.
- 8.6: sett repository-variabelen `APP_URL` på GitHub før merge, ellers feiler deploy-jobben.
- 8.6: gjør de tre sjekkene i `docs/ops.md`. Se om Supabase-planen har automatiske backuper (kildene spriker for gratisplanen).
