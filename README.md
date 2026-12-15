# Gruppe G142

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Medlemmer

- Jens K Fossvoll

## Kjør lokalt

Krever Docker. Ingen `.env` eller hemmeligheter trengs.

```bash
docker compose up --build
```

Åpne <http://localhost> (appen) og <http://localhost/api/health> (API).

## API-nøkler

Ingen nøkler følger med i repoet, og ingen er nødvendige for å kjøre eller teste appen. Uten nøkler svarer en mock i stedet for hver tjeneste under. Vil du teste med ekte tjenester, lager du dine egne nøkler og legger dem i en `.env`-fil i prosjektroten (den er git-ignorert og leses av `docker compose` automatisk):

| Variabel | Hva den gjør | Hvor du lager den | Uten nøkkel |
|---|---|---|---|
| `OPENROUTER_API_KEY` | AI-tilpasning av planvalg og Reality Check (Buddy) | [openrouter.ai/keys](https://openrouter.ai/keys) | En deterministisk mock svarer |
| `AI_MODEL` (valgfri) | Modell hos OpenRouter | | `anthropic/claude-3.5-haiku` |
| `RESEND_API_KEY` og `MAIL_FROM` | E-post for «Glemt passord». `MAIL_FROM` må være en avsender Resend tillater, for en test `onboarding@resend.dev` | [resend.com/api-keys](https://resend.com/api-keys) | E-posten lagres i minnet; hent den med `POST /api/identity/dev/mail` og `{"email": "<adresse>"}` |
| `VAPID_PUBLIC_KEY` og `VAPID_PRIVATE_KEY` | Web Push til mandagshilsenen. Settes sammen eller ikke i det hele tatt | Lages lokalt, se under | Hilsenen sendes ikke; en mock logger bare |

`.env` kan se slik ut (alt er valgfritt, la en linje stå tom eller utelat den):

```
OPENROUTER_API_KEY=<din nøkkel>
RESEND_API_KEY=<din nøkkel>
MAIL_FROM=onboarding@resend.dev
VAPID_PUBLIC_KEY=<fra kommandoen under>
VAPID_PRIVATE_KEY=<fra kommandoen under>
```

Start så på nytt med `docker compose up --build`.

VAPID-nøklene er ikke en konto hos noen: du lager paret selv. Kjør fra `backend/` (krever [uv](https://docs.astral.sh/uv/)):

```bash
uv run python -c "import base64; from py_vapid import Vapid; from cryptography.hazmat.primitives import serialization as s; v = Vapid(); v.generate_keys(); b = lambda x: base64.urlsafe_b64encode(x).decode().rstrip('='); print('VAPID_PRIVATE_KEY=' + b(v.private_key.private_numbers().private_value.to_bytes(32, 'big'))); print('VAPID_PUBLIC_KEY=' + b(v.public_key.public_bytes(s.Encoding.X962, s.PublicFormat.UncompressedPoint)))"
```

Merk: selve utsendingen av ukehilsenen gjøres av en egen jobb (`python -m app.modules.push.cron`) som `docker compose` ikke starter. Med VAPID-nøkler lokalt kan du slå på hilsenen i appen, men den kommer først fram når jobben kjøres.

Appen trenger heller ikke `JWT_SECRET` eller en egen `DATABASE_URL` lokalt; Compose gir en engangsdatabase. I produksjon ligger alle hemmeligheter bare i Railway-variabler (se [docs/deploy.md](docs/deploy.md)).

Konvensjoner står i [CONTRIBUTING.md](CONTRIBUTING.md), og oppsett av Railway i [docs/deploy.md](docs/deploy.md).
