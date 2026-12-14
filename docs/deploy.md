# Deploy til Railway – sjekkliste

Koden og CI er klare. Disse stegene gjør et menneske én gang, fordi de krever kontoer og hemmeligheter. Ingen verdier fra denne lista skal i git.

Når alt er satt opp, deployer CI automatisk etter hver grønne push til `main` (jobben `deploy` i `.github/workflows/ci.yml`).

## 1. Supabase (database)

- [ ] Opprett et Supabase-prosjekt (region nær brukerne, f.eks. Frankfurt eller Stockholm).
- [ ] Gå til **Connect → Session pooler** og kopier URL-en (IPv4, port **5432**). Den ser slik ut:
      `postgresql://postgres.<prosjekt-ref>:<passord>@aws-0-<region>.pooler.supabase.com:5432/postgres`
- [ ] Ikke bruk «Direct connection» (bare IPv6) eller «Transaction pooler» (port 6543).
- [ ] Backend gjør `postgresql://` om til `postgresql+asyncpg://` selv, så URL-en kan limes inn som den er.

## 2. Railway-prosjekt og tjenester

- [ ] Opprett et tomt Railway-prosjekt (ikke koble til GitHub-repoet; CI laster opp koden med `railway up`).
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
| `RESEND_API_KEY` | API-nøkkel fra Resend (steg 3b). Uten den sendes **ingen** e-post, så «Glemt passord?» virker ikke |
| `MAIL_FROM` | avsenderen, f.eks. `RepRoute <no-reply@ditt-domene.no>`. Må settes sammen med `RESEND_API_KEY` |
| `APP_BASE_URL` | appens offentlige adresse, `https://<proxy-domenet>`. Lenken i e-posten lages av denne, aldri av forespørselen. Må settes sammen med `RESEND_API_KEY` |
| `RATE_LIMIT_FORGOT_PER_IP` | valgfri: forespørsler om ny passordlenke per IP i timen (standard `10`) |
| `RATE_LIMIT_RESET_PER_IP` | valgfri: sjekker og bruk av passordlenker per IP i timen (standard `20`) |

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

Backend nekter å starte når `APP_ENV=production` og `JWT_SECRET` mangler, er standardverdien eller er kortere enn 32 tegn. Da står det én JSON-linje med `"refusing to start"` i loggen. Det samme skjer når `RESEND_API_KEY` er satt uten `MAIL_FROM`, eller uten en `APP_BASE_URL` som starter med `https://`.

## 3b. E-post for «Glemt passord?» (Resend)

- [ ] Opprett en konto hos Resend og legg til et domene du eier (**Domains**). Sett DNS-postene Resend viser, og vent til domenet er verifisert. Uten eget domene kan Resend bare sende til din egen adresse.
- [ ] Lag en API-nøkkel med bare sendetilgang (**API Keys → Sending access**).
- [ ] Sett `RESEND_API_KEY`, `MAIL_FROM` og `APP_BASE_URL` på `backend` (tabellen over).

Uten nøkkelen starter backend som før og skriver én advarsel i loggen. Lokalt og i CI trengs ingen nøkkel: e-posten holdes i minnet, og `POST /api/identity/dev/mail` med `{"email": "<adresse>"}` gir den siste. Den ruten finnes aldri når `APP_ENV=production`.

Proxyen fjerner `token` fra adressene i sine egne logger. Railways egen edge-logg styrer vi ikke; lenken virker uansett bare én gang og i 1 time.

## 4. GitHub

- [ ] Lag et **project token** i Railway (Project Settings → Tokens), for miljøet `production`.
- [ ] Legg det inn som repository secret `RAILWAY_TOKEN` (GitHub → Settings → Secrets and variables → Actions).
- [ ] Anbefalt: branch protection på `main` som krever jobbene `Frontend lint + Vitest`, `Backend ruff + pytest` og `Compose + Playwright smoke`.

## 5. Første deploy og sjekk

- [ ] Merge til `main` og vent på grønn CI. `deploy` kjører backend → frontend → proxy. Backend kjører `alembic upgrade head` som pre-deploy.
- [ ] En grønn `deploy`-jobb betyr bare at tjenestene er bygget og lastet opp. Sjekk at alle tre deployments står som **Active** i Railway, og åpne URL-en for å bekrefte.
- [ ] Åpne `https://<proxy-domenet>/` på telefonen: siden «Hjem» vises, og fanen heter «Hjem – RepRoute».
- [ ] Åpne `https://<proxy-domenet>/api/health`: svaret er `{"status":"ok"}`.
- [ ] Med Resend satt opp: trykk «Glemt passord?» for en ekte konto, åpne lenken i e-posten på telefonen og sett nytt passord. Se i loggen til `proxy` at adressen står som `token=REDACTED`.
- [ ] Sjekk at proxyen sender brukerens egen IP videre: åpne `https://<proxy-domenet>/api/health` fra telefonen på mobilnett, og se i loggen til `backend` at adressen i forespørselslinja er telefonens offentlige IP, ikke en Railway-adresse. Grensene for innlogging og registrering telles per IP; ser alle like ut, deler alle brukere samme grense. Proxyen leser `X-Real-IP` fra Railways edge når `RAILWAY_ENVIRONMENT_ID` finnes (Railway setter den selv). Står det en CDN foran Railway, blir adressen CDN-ens.
- [ ] Bekreft i story 1.1 at dette virker. Først da er deploy-kriteriet oppfylt.

## Feilsøking

- **502 fra proxy:** sjekk `FRONTEND_UPSTREAM`/`BACKEND_UPSTREAM`, og at `PORT` er 8000/3000. Ikke sett `HOST=::` eller `HOSTNAME=::`: uvicorn lytter da bare på IPv6, og Railways healthcheck (IPv4) når den ikke. Private networking i dette prosjektet støtter IPv4 og IPv6 (`railway private-network status`).
- **Backend starter ikke:** se etter `refusing to start` i loggen (svak `JWT_SECRET`) eller Alembic-feil i pre-deploy (feil `DATABASE_URL`).
- **Frontend-bygget finner ikke `content/`:** tjenesten mangler Dockerfile path `frontend/Dockerfile`, eller den ble lastet opp fra feil mappe.
