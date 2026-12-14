# Story 6.1: Opprett konto

## 2026-12-14 kl. 10:43 — jfossvoll

### Oppgave
Bygge Story 6.1: e-post og passord blir en ekte konto (backend `identity`, klient i onboarding Steg 1, ventende konto fra offline og «Konto» i Innstillinger). JWT lagres i `deviceSettings`.

### Plan
- Spec: `.docs/implementation-artifacts/spec-6-1-create-my-account.md` (beslutninger: Buddy spør hver gang appen åpnes online til kontoen finnes; spec holdt hel).
- Backend først (db-lag, `users`-migrering, register, pytest), så klient og e2e.

### Resultat
- Backend: `POST /api/identity/register` (bcrypt, JWT 30 dager, `email_taken` 409, `validation_error` 422), migrering `0002_users`, pytest 35. Alembic kjørte på ekte Postgres i Compose.
- Klient: `src/api`, `data/account.ts`, `rules/password.ts`, StepAccount med passord online, PendingAccountPrompt på Hjem, KontoSection, nye strenger og Buddy-linja `account-ask` (ny tekst, trenger gjennomgang).
- E2E: `account.spec.ts` (inkl. mot ekte backend), onboarding oppdatert. WebKit-prosjektet blokkerer service worker (page.route treffer ikke SW-styrte sider i WebKit); fixtures bruker unik e-post; offline-Hjem-testen slipper SW inn.
- Selv-review inline (se Review Triage Log i spec). Funn rettet: manglende tilbakemelding når serveren ikke svarer, opplesing av Buddys spørsmål, WebKit-kjøringer som traff ekte backend.
- Sjekker: lint, tsc, Vitest 784, pytest 35, Playwright 436 bestått (Chromium + WebKit) før siste test-justering; account.spec 7 bestått etterpå.

### Åpne punkter
- Telefontest av Steg 1 online, passordspørsmålet på Hjem og Konto i Innstillinger.
- Gjennomgang av ny Buddy-tekst (`account-ask`) og `account.*`-strengene.
- Sett `JWT_SECRET` og `DATABASE_URL` i Railway før deploy (produksjon nekter oppstart uten).
- Kjent begrensning: lages kontoen på serveren men lokal skriving feiler, svarer neste forsøk `email_taken` (innlogging kommer i 6.3).
