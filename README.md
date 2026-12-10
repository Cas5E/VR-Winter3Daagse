# Winter3Daagse Visual Radio

OBS-browserbronnen en een regietafel in de **Winter3Daagse-huisstijl** ([huisstijl.winter3daagse.nl](https://huisstijl.winter3daagse.nl/)). Wit als basis, winterrood als accent, Open Sans voor titels en Montserrat voor lopende tekst.

## Lokaal starten

```bash
npm install
npm run dev
```

De dev-server luistert op **0.0.0.0:3847**.

| Pagina | URL |
| --- | --- |
| Studio + OBS-instructies | http://127.0.0.1:3847/ |
| Regietafel | http://127.0.0.1:3847/desk |
| Preview (mock 16:9) | http://127.0.0.1:3847/preview |
| Volledige overlay | http://127.0.0.1:3847/overlay |

## Productie (poort 3000)

```bash
npm install
npm run build
npm start
```

`npm start` bindt op **0.0.0.0:3000**. Zet het proces vast met systemd of pm2, bijvoorbeeld:

```bash
npx pm2 start npm --name vr-winter3daagse -- start
npx pm2 save
```

## OBS

1. Bron **Browser**, canvas **1920×1080**, **FPS 50** (PAL). Custom CSS niet nodig; achtergrond is al transparant.
2. URL van de gewenste overlay (transparante achtergrond).
3. Schakel *Shutdown source when not visible* uit als je titels wilt laten staan.
4. Stuur now-playing en naamkaarten via `/desk`. Overlays volgen via SSE (`/api/now-playing/stream`), met polling op `/api/now-playing`.

Losse lagen:

- `/overlay/lower-third` — titelbalk persoon (winterrood vlak + nachtblauwe regel)
- `/overlay/now-playing` — nu te horen (balk, 15 seconden)
- `/overlay/now-playing-full` — fullscreen now playing (eigen bron; vinkje op de regietafel)
- `/overlay/logo` — Winter3Daagse-logo rechtsboven
- `/overlay/clock` — klok rechts in de ticker (rode cel, Europe/Amsterdam)
- `/overlay/ticker` — onderbalk
- `/overlay/coming-up` — straks
- `/overlay/files` — ANWB files en flitsers (geen dichte wegen of werkzaamheden; scrollt bij een lange lijst)
- `/overlay/on-air` — schema rechtsonder: rood **Nu Live**, DJ, van/tot, tot drie gasten

Now playing komt van OmniPlayer (`POST /api/omniplayer`) of handmatig van de regietafel.

File-informatie: zet **File-informatie** aan op de regietafel. De overlay haalt **files en flitsers** van de ANWB-filelijst en ververst elke minuut. Optioneel: **Interval** + **Timeout** voor timed in/uit.

Schema: blokken met DJ, van/tot en tot drie gastpresentatoren. Overlay rechtsonder. Toont het huidige blok, of anders het volgende.

## OmniPlayer (HTTP JSON POST)

OmniPlayer stuurt JSON-RPC `OmniPlayerBroadcast` naar:

`POST http://<host>/api/omniplayer`

Mapping van `params.current`:

- `multiMedia.1.s` → artiest
- `multiMedia.2.s` → titel
- `multiMedia.4.s` → macro: woorden koppelen op de regietafel aan overlays
- `titleId.i` → dedup: dezelfde TitleID achter elkaar triggert de overlay niet opnieuw

Raw-log: `/omniplayer` en `data/omniplayer-raw.log`.

## Huisstijl

**Primair:** winterrood `#E43530`. Knoppen en kleine tekst: donkerrood `#B8251F`.  
**Tekst en donkere vlakken:** nachtblauw `#1C2B4A`. **IJsblauw** `#DCEBF5`, **sneeuwwit** `#F5F6F8`.  
**Logo:** origineel blok met muts (`public/brand/winter3daagse-logo.svg`). Op wit, zonder schaduw of vervorming.  
**Typografie:** Open Sans ExtraBold (titels), Montserrat (lopende tekst). Fallback: Arial.  
**Overlays:** rechte vlakken met witte tekst. Geen winterrood op nachtblauw.

**Now playing:** bij nieuwe metadata fade-in, blijft **15 seconden**, daarna uit. Albumhoes van Deezer.
