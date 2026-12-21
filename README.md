# Räknabilresa.se

Gratis kalkylator för att beräkna kostnaden för en bilresa i Sverige. Stöd för bensin, diesel, elbil och hybrid.

**Live:** [raknabilresa.se](https://raknabilresa.se)

## Stack

- React 19 + Vite 7
- react-leaflet v5 + MapLibre GL — interaktiv karta med ruttvisning
- OpenFreeMap — kartunderlag (ingen API-nyckel)
- Photon (komoot) — ortsök och geokodning
- OSRM API — ruttberäkning och distans

## Kom igång

```bash
npm install
npm run dev
```

Öppna [http://localhost:5173](http://localhost:5173).

## Bygga för produktion

```bash
npm run build
npm run preview   # förhandsgranskning av bygget
```

Bygget hamnar i `dist/`.

## Sidor och verifiering

Kör `npm test` för att bygga sajten och kontrollera beräkningar, delning, HTML, länkar och sitemap. Kör `npm run preview` för att testa produktionsbygget lokalt.

- `src/content/pages.js` samlar startsidan, åtta verktyg, tre prissidor och femton bilresor. FAQ, sidhuvuden och metadata delar innehåll.
- `src/content/routes.js` innehåller centrumpunkter, körsträckor i meter och tid i sekunder från OSRM. Granska nya värden med `node scripts/check-routes.mjs` och uppdatera uppgifterna manuellt vid behov. Bygget kräver ingen nätanslutning.
- `scripts/prerender.mjs` skapar HTML från samma React-komponenter som används i webbläsaren. Alla kanoniska adresser finns i `dist/sitemap.xml`. Vercel serverar sidornas HTML utan filändelse. Okända adresser ska få status 404.
- Bensin och diesel följer EU:s veckopriser. El har exempelpriset 3,50 kr/kWh. Alla priser kan ändras. Delade länkar lagrar inställningar och enkel körsträcka i URL-fragmentet. Ortssökningar och koordinater går till respektive sök- och ruttjänst. Kartappen får koordinater när användaren öppnar en rutt.

## Drivmedelspriser

Kör `python3 scripts/fuel_prices.py` med Python 3.10+ för att hämta [EU-kommissionens Weekly Oil Bulletin](https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en) eller ange sökvägen till den hämtade historikfilen som argument. De senaste 53 veckorna i fliken med skatter lagras i `src/content/fuel.json`. Priset i EUR per 1 000 liter delas med veckans EUR per SEK och 1 000. Beloppen avrundas till ören. Källa © Europeiska unionen, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bearbetningen avser urval, omräkning och avrundning.

`.github/workflows/fuel.yml` körs på main torsdag 17.17 UTC med extra kontroller fredag och måndag. Det går också att starta en kontroll manuellt. Bara ändrad prisdata som passerar kontrollerna och hela testsviten skrivs till main. Kontrollera vid aktivering att GitHub Actions får skriva till main och att uppdateringen leder till ett nytt Vercel-bygge. Misslyckade kontroller syns i Actions och befintliga data används tills en giltig uppdatering går igenom. Granska manuellt om veckopriset ändras mer än 30 procent eller källan är äldre än 21 dagar.

## Stationer och rapportering

`python3 scripts/stations.py` uppdaterar den separata stationsfilen via Overpass. Kontrollera resultatet före publicering. [Stationsdata](public/stations.json) © OpenStreetMap-bidragsgivare, [ODbL 1.0](https://www.openstreetmap.org/copyright). Urvalet omfattar namngivna mackar i Sverige. Bränsleslag, adresser och öppethållande kan vara ofullständiga. Sökningen görs i webbläsaren inom 2 km från ruttlinjen. Besparingen gäller angivna liter utan omvägskostnad.

- Lokalt använder Vite och preview en gemensam minneslista per serverprocess. Starta om processen för att rensa testpriser.
- Vid publicering läser Vercel-funktionen `/api/prices` miljövariablerna `UPSTASH_REDIS_REST_URL` och `UPSTASH_REDIS_REST_TOKEN` på servern. Använd separata databaser för förhandsvisning och produktion. Utan konfiguration är rapportering avstängd. Stationslistan, EU-priserna och kalkylatorn fungerar ändå.
- GET hämtar senaste pris per station och bränsle. POST tar JSON med `id` från stationsfilen, `fuel` (bensin eller diesel) och `ore` som heltal. Servern lägger till tid, sparar enbart dessa fyra fält och avvisar okända stationer, avvikelser över 5 kr/l och upprepade inlägg inom 10 minuter för samma station och drivmedel. Rapporter är obekräftade och förfaller efter 48 timmar. De påverkar aldrig EU-priserna.
- Verifiera GET, POST, blockering av upprepningar och utgångstid i en separat förhandsvisning före publicering. Kontrollera belastning och lägg till trafikbegränsning vid behov.

## Förberett domänbyte vid publicering

Produktion hör till Vercel-projektet **Produktionen / rakna-bilresan**. En push till main kan publicera direkt. Kontrollera först att bygget i en förhandsvisning öppnar verktyg och bilresor direkt på deras egna adresser. Prova sök, karta, delning och uppdatering av en undersida.

Domäninställningen ligger i Vercel under Settings → Domains. Den nuvarande omdirigeringen från raknabilresa.se till www.raknabilresa.se måste tas bort först. En motsatt regel i appen skulle ge en loop.

1. Anslut `raknabilresa.se` direkt till Production i samma projekt och ta bort dess omdirigering till www. Låt www fortsätta visa produktion.
2. Kontrollera att HTTPS på båda värdnamnen ger 200 för startsidan. Kontrollera att det nya bygget finns på huvuddomänen och att undersidor, canonical och sitemap stämmer.
3. Ställ in `www.raknabilresa.se` att omdirigera permanent med 308 till `raknabilresa.se`. Behåll sökväg och frågesträng. Lämna övriga domäner orörda.
4. Kör `node scripts/verify-domain.mjs` efter bytet. Om kontrollen misslyckas, ta först bort omdirigeringen på www och låt båda värdnamnen visa produktion medan felet undersöks. Undvik att vända en permanent omdirigering som kan vara cachad.

## Uppföljning

Skicka in https://raknabilresa.se/sitemap.xml i Search Console efter publicering. Granska startsidan, ett verktyg och en bilresa med URL-inspektion. Jämför två hela perioder om 28 dagar för svenska webbsökningar per sida, sökfråga och enhet. Följ klick, exponeringar, CTR och position separat för befintliga och nya sidor. Prioritera frågor med många exponeringar och få klick vid liknande position. Utöka antalet resor först när sökdata visar efterfrågan.

Kontrollera `calculate_trip`, `share` och `open_map` i GA4 efter godkänt samtycke. Vid nekat samtycke ska inga av dessa händelser skickas. Markera `calculate_trip` som viktig händelse om målet är att mäta aktiva beräkningar. Förifyllda exempel vid sidvisning räknas inte.
