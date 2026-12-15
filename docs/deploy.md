# Deploy til Railway – sjekkliste

Koden og CI er klare. Disse stegene gjør et menneske én gang, fordi de krever kontoer og hemmeligheter. Ingen verdier fra denne lista skal i git.

Når alt er satt opp, deployer CI automatisk etter hver grønne push til `main` (jobben `deploy` i `.github/workflows/ci.yml`).

## 1. Supabase (database)

- [ ] Opprett et Supabase-prosjekt (velg regionen **West EU (Ireland)**; personvernnotatet i appen sier at dataene ligger i Vest-Europa).
- [ ] Gå til **Connect → Session pooler** og kopier URL-en (IPv4, port **5432**). Den ser slik ut:
      `postgresql://postgres.<prosjekt-ref>:<passord>@aws-0-<region>.pooler.supabase.com:5432/postgres`
- [ ] Ikke bruk «Direct connection» (bare IPv6) eller «Transaction pooler» (port 6543).
- [ ] Backend gjør `postgresql://` om til `postgresql+asyncpg://` selv, så URL-en kan limes inn som den er.

## 2. Railway-prosjekt og tjenester

- [ ] Opprett et tomt Railway-prosjekt (ikke koble til GitHub-repoet; CI laster opp koden med `railway up`).
- [ ] Sett regionen til **EU West (Amsterdam)** for Railway-prosjektet, så hosting også ligger i Vest-Europa (personvernnotatet i appen).
- [ ] Opprett tre tomme tjenester med **nøyaktig** disse navnene (CI bruker dem): `backend`, `frontend`, `proxy`.
- [ ] La **Root Directory** stå tomt på alle tre. CI velger mappe selv.
- [ ] Sett bygge- og deploy-innstillingene på hver tjeneste (Settings i dashbordet, eller `railway api` med `serviceInstanceUpdate`). Railway har avviklet `railway.toml` (config as code), så innstillingene ligger på tjenestene og ikke i repoet:

| Tjeneste | CI laster opp | Dockerfile path | Pre-deploy | Healthcheck (timeout) | Restart |
| --- | --- | --- | --- | --- | --- |
| `backend` | `backend/` som rot (`--path-as-root`) | `Dockerfile` | `alembic upgrade head` | `/api/health` (60 s) | on failure, 3 forsøk |
| `frontend` | hele repoet (bygget trenger `content/`) | **`frontend/Dockerfile`** | – | `/` (60 s) | on failure, 3 forsøk |
| `proxy` | `proxy/` som rot (`--path-as-root`) | `Dockerfile` | – | `/api/health` (120 s) | on failure, 3 forsøk |

- [ ] Gi **bare `proxy`** et offentlig domene (Settings → Networking → Generate Domain). `backend` og `frontend` skal ikke ha offentlige domener.
- [ ] Sjekk at private networking er på (standard). Tjenestene når hverandre på `<navn>.railway.internal`.

## 3. Railway-variabler

Sett disse under **Variables** for hver tjeneste. Hemmelighetene finnes bare her.

**backend**

| Variabel | Verdi |
| --- | --- |
| `APP_ENV` | `production` |
| `JWT_SECRET` | ny tilfeldig verdi, minst 32 tegn, f.eks. `openssl rand -base64 48` |
| `DATABASE_URL` | Supabase session pooler-URL fra steg 1 |
| `PORT` | `8000` |
| `OPENROUTER_API_KEY` | valgfri: nøkkelen til OpenRouter. Uten den svarer en enkel mock i stedet for AI |
| `AI_MODEL` | valgfri: modellen hos OpenRouter (standard `anthropic/claude-3.5-haiku`) |
| `FEATURE_AI` | valgfri: `false` slår AI av i backend |
| `VAPID_PUBLIC_KEY` | valgfri: den offentlige VAPID-nøkkelen (URL-trygg base64) for mandagshilsenen. Uten begge nøklene sender en enkel mock i stedet for ekte push |
| `VAPID_PRIVATE_KEY` | valgfri: den private nøkkelen (URL-trygg base64, 32 byte). Hemmelig. Må settes sammen med den offentlige, ellers nekter backend å starte |
| `VAPID_SUBJECT` | valgfri, men sett den sammen med nøklene: `mailto:<en adresse dere leser>` (push-tjenestene krever den) |
| `RESEND_API_KEY` | API-nøkkel fra Resend (steg 3b). Uten den sendes **ingen** e-post, så «Glemt passord?» virker ikke |
| `MAIL_FROM` | avsenderen, f.eks. `RepRoute <no-reply@ditt-domene.no>`. Må settes sammen med `RESEND_API_KEY` |
| `APP_BASE_URL` | appens offentlige adresse, `https://<proxy-domenet>`. Lenken i e-posten lages av denne, aldri av forespørselen. Må settes sammen med `RESEND_API_KEY` |
| `RATE_LIMIT_FORGOT_PER_IP` | valgfri: forespørsler om ny passordlenke per IP i timen (standard `10`) |
| `RATE_LIMIT_RESET_PER_IP` | valgfri: sjekker og bruk av passordlenker per IP i timen (standard `20`) |
| `RATE_LIMIT_EXPORT_PER_IP` | valgfri: nedlastinger av dataene per IP i timen (standard `10`) |
| `RATE_LIMIT_DELETE_PER_IP` | valgfri: forsøk på å slette en konto per IP i timen (standard `10`); i tillegg 5 per bruker per 15 minutter, fast |

**frontend**

| Variabel | Verdi |
| --- | --- |
| `PORT` | `3000` |
| `NEXT_PUBLIC_FEATURE_AI` | valgfri, settes ved bygging: `false` slår AI av i appen |

**proxy**

| Variabel | Verdi |
| --- | --- |
| `FRONTEND_UPSTREAM` | `frontend.railway.internal:3000` |
| `BACKEND_UPSTREAM` | `backend.railway.internal:8000` |

`PORT` på proxy setter Railway selv; Caddy lytter på `$PORT` og snakker ren HTTP (Railway tar seg av HTTPS).

AI-modulen kjenner id-ene fra `content/` gjennom en kopi (`backend/app/modules/ai/content_ids.json`), fordi backend deployes uten `content/`. Etter en endring i adaptasjoner, planer eller Buddy-linjene kjører du `uv run python scripts/sync_ai_ids.py` i `backend/`; en test feiler hvis kopien er utdatert.

Mandagshilsenen (Story 7.5) bruker de samme `content/`-linjene gjennom en egen kopi, `backend/app/modules/push/greetings.json`. Etter en endring i linjene `weekly-greeting` i `content/buddy.nb.json` kjører du `uv run python scripts/sync_push_content.py` i `backend/`; en test feiler hvis kopien er utdatert.

Backend nekter å starte når `APP_ENV=production` og `JWT_SECRET` mangler, er standardverdien eller er kortere enn 32 tegn. Da står det én JSON-linje med `"refusing to start"` i loggen. Det samme skjer når `RESEND_API_KEY` er satt uten `MAIL_FROM`, eller uten en `APP_BASE_URL` som starter med `https://`.

## 3b. E-post for «Glemt passord?» (Resend)

- [ ] Opprett en konto hos Resend og legg til et domene du eier (**Domains**). Sett DNS-postene Resend viser, og vent til domenet er verifisert. Uten eget domene kan Resend bare sende til din egen adresse.
- [ ] Lag en API-nøkkel med bare sendetilgang (**API Keys → Sending access**).
- [ ] Sett `RESEND_API_KEY`, `MAIL_FROM` og `APP_BASE_URL` på `backend` (tabellen over).

Uten nøkkelen starter backend som før og skriver én advarsel i loggen. Lokalt og i CI trengs ingen nøkkel: e-posten holdes i minnet, og `POST /api/identity/dev/mail` med `{"email": "<adresse>"}` gir den siste. Den ruten finnes aldri når `APP_ENV=production`.

Proxyen fjerner `token` fra adressene i sine egne logger. Railways egen edge-logg styrer vi ikke; lenken virker uansett bare én gang og i 1 time.

## 3b. Mandagshilsen: VAPID-nøkler og cron-jobb

Hilsenen er det eneste varselet appen sender (AD-13). Uten VAPID-nøkler går alt som vanlig, men cron-jobben logger bare (`push mock send`) i stedet for å sende.

- [x] Lag et nøkkelpar én gang (kjør fra `backend/`) og legg dem i Railway-variablene over. Ikke lagre dem i git:
      ```
      uv run python -c "import base64; from py_vapid import Vapid; from cryptography.hazmat.primitives import serialization as s; v = Vapid(); v.generate_keys(); b = lambda x: base64.urlsafe_b64encode(x).decode().rstrip('='); print('VAPID_PRIVATE_KEY=' + b(v.private_key.private_numbers().private_value.to_bytes(32, 'big'))); print('VAPID_PUBLIC_KEY=' + b(v.public_key.public_bytes(s.Encoding.X962, s.PublicFormat.UncompressedPoint)))"
      ```
- [x] Opprett en fjerde tjeneste i Railway, `push-cron`, fra samme kode og Dockerfile som `backend` (CI laster opp til den som `backend`: `railway up backend --path-as-root --service push-cron --ci`. Ikke sett Root Directory på tjenesten.)
- [x] Gi den **de samme variablene som `backend`** (minst `DATABASE_URL`, `APP_ENV`, `JWT_SECRET`, `VAPID_*`).
- [x] Settings → **Cron Schedule**: `*/15 * * * *` (Railway regner i UTC).
- [x] Settings → **Custom Start Command**: `python -m app.modules.push.cron`. Jobben sender til dem som har mandag etter kl. 08:00 lokal tid (tidssonen står i `UserSettings`), ikke har fått uka sin hilsen og har slått den på, og avslutter. Ingen healthcheck og ingen offentlig adresse.
- [x] Sjekk loggen etter første kjøring (2026-12-15 09:16 UTC: `mode="vapid"`, `due=0`): `push job start` og `push run` (med `due`, `greeted`, `released`, `removed`).
- På iPhone virker hilsenen bare for en app lagt til på Hjem-skjermen.

## 4. GitHub

- [ ] Lag et **project token** i Railway (Project Settings → Tokens), for miljøet `production`.
- [ ] Legg det inn som repository secret `RAILWAY_TOKEN` (GitHub → Settings → Secrets and variables → Actions).
- [ ] Legg inn repository **variable** `APP_URL` samme sted (fanen Variables): den offentlige adressen til `proxy`, med `https://` og uten sti, f.eks. `https://<proxy-domenet>`. Den er ikke hemmelig. Uten den blir `deploy`-jobben rød.
- [ ] Anbefalt: branch protection på `main` som krever jobbene `Frontend lint + Vitest`, `Backend ruff + pytest` og `Compose + Playwright smoke`.

## 5. Første deploy og sjekk

- [ ] Merge til `main` og vent på grønn CI. `deploy` kjører backend → frontend → proxy. Backend kjører `alembic upgrade head` som pre-deploy.
- [ ] Siste steg i `deploy` («Wait for the live app to reach the newest migration») spør `<APP_URL>/api/health` i inntil 5 minutter, og jobben blir rød hvis det aldri svarer `db: "ok"` med revisjonen til repoets nyeste migrering. Siste svar står i loggen.
- [ ] En grønn jobb viser at appen svarer, når databasen, og at migreringene er kjørt. Den viser **ikke** at den nye koden er den som kjører: feiler en ny deployment, beholder Railway den gamle, og den svarer likt. Sjekk derfor fortsatt at alle tre deployments står som **Active** i Railway.
- [ ] Åpne `https://<proxy-domenet>/` på telefonen: siden «Hjem» vises, og fanen heter «Hjem – RepRoute».
- [ ] Åpne `https://<proxy-domenet>/api/health`: svaret er `{"status":"ok","db":"ok","revision":"<nyeste migrering>"}`. Får backend ikke svar fra databasen innen 2 sekunder, svarer den `503`.
- [ ] Sett opp backup, gjenopprettingsprøve og oppetidsvarsling: [ops.md](ops.md).
- [ ] Med Resend satt opp: trykk «Glemt passord?» for en ekte konto, åpne lenken i e-posten på telefonen og sett nytt passord. Se i loggen til `proxy` at adressen står som `token=REDACTED`.
- [ ] Sjekk at proxyen sender brukerens egen IP videre: åpne `https://<proxy-domenet>/api/health` fra telefonen på mobilnett, og se i loggen til `backend` at adressen i forespørselslinja er telefonens offentlige IP, ikke en Railway-adresse. Grensene for innlogging og registrering telles per IP; ser alle like ut, deler alle brukere samme grense. Proxyen leser `X-Real-IP` fra Railways edge når `RAILWAY_ENVIRONMENT_ID` finnes (Railway setter den selv). Står det en CDN foran Railway, blir adressen CDN-ens.
- [ ] Bekreft i story 1.1 at dette virker. Først da er deploy-kriteriet oppfylt.

## Feilsøking

- **502 fra proxy:** sjekk `FRONTEND_UPSTREAM`/`BACKEND_UPSTREAM`, og at `PORT` er 8000/3000. Ikke sett `HOST=::` eller `HOSTNAME=::`: uvicorn lytter da bare på IPv6, og Railways healthcheck (IPv4) når den ikke. Private networking i dette prosjektet støtter IPv4 og IPv6 (`railway private-network status`).
- **Backend starter ikke:** se etter `refusing to start` i loggen (svak `JWT_SECRET`) eller Alembic-feil i pre-deploy (feil `DATABASE_URL`).
- **`/api/health` svarer 503 (`database_unavailable`):** backend kjører, men når ikke databasen. Sjekk at Supabase-prosjektet ikke er satt på pause, og `DATABASE_URL`. Loggen til `backend` har linja `database unreachable`.
- **Det siste steget i `deploy` er rødt:** les `last response` i loggen. `APP_URL must be …`: variabelen mangler (steg 4). `502` eller `no answer`: proxy eller backend kjører ikke. `503`: se over. `200` med gammel revisjon: migreringen ble ikke kjørt, se pre-deploy-loggen til `backend`. Kjør jobben på nytt når feilen er rettet.
- **Frontend-bygget finner ikke `content/`:** tjenesten mangler Dockerfile path `frontend/Dockerfile`, eller den ble lastet opp fra feil mappe.
