# Drift: backup, gjenoppretting og varsling

Tre ting Jens setter opp og kontrollerer selv (Story 8.6). **Status 2026-12-15: alle tre er utsatt til før ekte brukere**; Story 8.6 er lukket med disse som dokumenterte avvik (se hvert punkt). Ingen av dem kan sjekkes fra repoet, så de står som **ikke gjort** til Jens har sett det selv, ført dato og navngitt beviset.

Før beviset inn kort (hva du så, og hvor det kan sees igjen), f.eks. navnet på et skjermbilde eller tidspunktet for en backup. Ingen e-postadresser, passord, database-URL-er eller andre persondata i denne fila.

## 1. Supabase har backup

- [ ] Backup er slått på for produksjonsdatabasen.
  - Dato: 2026-12-15
  - Bevis: Supabase → Database → Backups viser ingen backuper; prosjektet er på Free-planen, som ikke har automatisk backup.
  - **Avvik, akseptert av Jens 2026-12-15:** appen har ingen ekte brukere ennå (skoleprosjekt), så den manglende backupen er en bevisst risiko. Punktet er ikke oppfylt. Det må løses før ekte brukere kommer, enten med Supabase Pro eller en egen planlagt `pg_dump` til privat lagring (ikke et offentlig repo: det er offentlig).

Slik:

1. Åpne prosjektet i Supabase → **Database → Backups**.
2. Se at det står daglige backuper i lista, og noter tidspunktet for den nyeste og hvor lenge de beholdes.
3. **Står det ingen backuper der, se på planen til prosjektet først.** Så vidt vi vet har gratisplanen ikke automatiske backuper. Da er dette punktet ikke oppfylt før planen er oppgradert (det koster penger) eller du har valgt en annen løsning og ført den opp her. En `pg_dump` du tar for hånd (under) er en kopi, ikke automatisk backup.

## 2. Gjenoppretting er prøvd én gang

- [ ] En kopi av produksjonsdatabasen er gjenopprettet i en kastedatabase, og tallene stemte.
  - Dato: 2026-12-15
  - Bevis: ikke gjort.
  - **Avvik, akseptert av Jens 2026-12-15:** utsatt. Uten backup (sjekk 1) og uten ekte brukere sier en restore av en kopi tatt for hånd lite. Gjøres på nytt, mot en ekte backup, før ekte brukere kommer.

Kan du laste ned en backup fra Supabase, eller gjenopprette den til et nytt prosjekt, er det den beste prøven. Slett i så fall kastefprosjektet etterpå. Ellers kan du ta en kopi med `pg_dump` og legge den i en lokal Postgres slik (krever Docker). Gjør aldri gjenopprettingen mot produksjonsprosjektet.

Kopien inneholder e-postadresser, passord-hasher og treningsdata. Kjør kommandoene i en mappe **utenfor repoet** og slett alt når du er ferdig.

```bash
mkdir -p ~/reproute-restore && cd ~/reproute-restore

# Lim inn session pooler-URL-en (docs/deploy.md steg 1). Den vises ikke og havner ikke i historikken.
read -rs PROD_URL && export PROD_URL
docker run --rm -e PROD_URL -v "$PWD:/dump" postgres:17 \
  sh -c 'pg_dump "$PROD_URL" --schema=public --no-owner --no-privileges -Fc -f /dump/reproute.dump'
unset PROD_URL

# Kastedatabasen
docker run -d --name reproute-restore -e POSTGRES_PASSWORD=scratch postgres:17
docker exec reproute-restore sh -c 'until pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done'
docker cp reproute.dump reproute-restore:/tmp/reproute.dump
docker exec reproute-restore pg_restore -U postgres -d postgres --clean --if-exists \
  --no-owner --no-privileges --exit-on-error /tmp/reproute.dump
```

Klager `pg_dump` på at serveren har en nyere versjon, bytt `postgres:17` til samme versjon som Supabase bruker (begge stedene).

Tell i kastedatabasen:

```bash
docker exec reproute-restore psql -U postgres -c "select (select version_num from alembic_version) as revision, (select count(*) from users) as brukere, (select count(*) from records) as records"
```

Kjør det samme `select`-uttrykket i Supabase → **SQL Editor**. Revisjonen skal være lik. Tallene skal være like, eller litt lavere i kopien hvis noen har brukt appen etter at den ble tatt.

Rydd opp:

```bash
docker rm -f -v reproute-restore
cd ~ && rm -r ~/reproute-restore
```

### Etter en gjenoppretting: slettede kontoer

Personvernnotatet sier at en slettet konto kan ligge i sikkerhetskopiene «en kort tid etterpå». Hvis databasen noen gang gjenopprettes fra en kopi, kan kontoer som er slettet siden kopien ble tatt, komme tilbake. Før appen åpnes igjen:

- [ ] Finn kontoene som er slettet siden kopien ble tatt (e-postene brukerne har bedt om å få slettet; appen har ingen slettelogg, så hold en liste ved sletteforespørsler utenfor appen), og slett dem på nytt.

## 3. Oppetidsvarsling

- [ ] En overvåker spør `/api/health` hvert 5. minutt og varsler Jens på e-post eller push når det feiler, og et prøvevarsel har kommet fram.
  - Dato: 2026-12-15
  - Bevis: ikke gjort. Helsesjekken er prøvd for hånd mot produksjon: `GET /api/health` gir `200` med `"db":"ok"`, `HEAD` gir `405`, og en ukjent adresse gir `404`.
  - **Avvik, akseptert av Jens 2026-12-15:** utsatt til appen får ekte brukere. Stegene under er klare; oppsettet tar noen minutter.

Slik, f.eks. med UptimeRobot (en annen tjeneste går like bra):

1. Lag en overvåker av typen **Keyword** mot `https://<proxy-domenet>/api/health`, med nøkkelordet `"db":"ok"`, varsel når nøkkelordet **mangler**, og intervall 5 minutter.
2. Overvåkeren må bruke `GET`. API-et svarer `405` på `HEAD`, som noen vanlige HTTP-overvåkere bruker.
3. Slå på varsel til e-post eller push for din egen konto.
4. Se at overvåkeren står som oppe.
5. Prøv varselet uten å ta ned appen: lag en midlertidig overvåker på samme måte mot `https://<proxy-domenet>/api/finnes-ikke`, vent på varselet, og slett den.

## Når noe er galt

- **Varsel om at appen er nede:** åpne `/api/health`. `503` betyr at backend ikke når databasen (se om Supabase-prosjektet er satt på pause, og `DATABASE_URL` i Railway). `502` eller ingen svar betyr at en Railway-tjeneste ikke kjører.
- **Data er tapt:** gjenopprett backupen i Supabase, og åpne `/api/health` etterpå. Er `revision` eldre enn nyeste fil i `backend/alembic/versions/`, deploy backend på nytt (pre-deploy kjører `alembic upgrade head`). Alt som ble synket etter backupen, er borte fra serveren. Telefonene har det fortsatt, men sender det ikke på nytt av seg selv, og en enhet kan gå glipp av nye endringer fra andre enheter til serverens løpenummer har tatt igjen enhetens.
