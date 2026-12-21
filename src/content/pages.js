import { fuelNames, dateLabel, latest } from '../lib/fuel.js'
import { routes } from './routes.js'
import { FAQ_ITEMS } from './faq.js'
import { fmtDec, fmtInt, fmtSEK, fmtTime } from '../lib/format.js'
import { defaults } from '../lib/cost.js'

export const origin = 'https://raknabilresa.se'
export const home = {
  path: '/',
  name: 'Bilresa',
  heading: 'Vad kostar',
  accent: 'din bilresa?',
  title: 'Räkna ut vad bilresan kostar – Bensin, diesel & elbil',
  intro: 'Ange start och destination eller en sträcka. Se kostnaden för hela resan och per person.',
  description:
    'Vad kostar din bilresa? Ange start och destination och räkna ut bränslekostnad, avstånd, restid och kostnad per person. Gratis och enkelt.',
  example:
    'Kör du 30 mil med en bil som drar 0,7 liter per mil går det åt 21 liter. Med 18 kr per liter blir det 378 kr, eller 126 kr var för tre personer.',
  faq: FAQ_ITEMS,
}

export const tools = [
  {
    path: '/bensinkostnad',
    name: 'Bensinkostnad',
    heading: 'Räkna ut',
    accent: 'bensinkostnad',
    intro:
      'Hur mycket bensin går det åt? Ange kilometer och literpris för att se antal liter, kostnad per mil och pris för hela resan.',
    example:
      'En bil som drar 6,5 liter per 100 km behöver 13 liter för 200 km. Med 18 kr per liter kostar bensinen 234 kr.',
    q: 'Hur anger jag 0,65 liter per mil?',
    a: 'Multiplicera med tio och skriv 6,5 i fältet för liter per 100 km.',
  },
  {
    path: '/dieselkostnad',
    name: 'Dieselkostnad',
    heading: 'Räkna ut',
    accent: 'dieselkostnad',
    type: 'diesel',
    intro:
      'Beräkna hur många liter diesel resan kräver och vad de kostar. Jämför med bensin på samma sträcka.',
    example:
      'För 350 km med 5,2 liter per 100 km behöver du 18,2 liter. Till 19 kr per liter blir det 345,80 kr.',
    q: 'Vilket dieselpris ska jag använda?',
    a: 'Använd priset på ditt kvitto för en avslutad resa eller priset där du planerar att tanka.',
  },
  {
    path: '/elkostnad-elbil',
    name: 'Elkostnad för elbil',
    heading: 'Vad kostar det att',
    accent: 'köra elbil?',
    type: 'elbil',
    intro:
      'Räkna ut laddkostnad i kronor per mil och för hela resan med ditt elpris och bilens förbrukning i kWh.',
    example:
      'En elbil som drar 18 kWh per 100 km behöver 54 kWh på 30 mil. Vid 2 kr/kWh kostar det 108 kr. Vid 5 kr/kWh blir det 270 kr.',
    q: 'Hur kombinerar jag hemma- och snabbladdning?',
    a: 'Dela hela laddkostnaden med antalet köpta kWh för att få ett snittpris. Använd köpt energi per 100 km om du vill få med laddförluster.',
  },
  {
    path: '/kostnad-per-mil',
    name: 'Kostnad per mil',
    heading: 'Vad kostar bilen',
    accent: 'per mil?',
    km: 10,
    intro:
      'Beräkna priset för en mil med bensin, diesel eller el. Ange en längre sträcka för att fördela fasta reseavgifter över flera mil.',
    example:
      'Med 0,6 liter per mil och 18 kr per liter kostar bränslet 10,80 kr/mil. Parkering för 60 kr på en resa på 20 mil lägger till 3 kr/mil.',
    q: 'Är detta hela kostnaden för att äga bil?',
    a: 'Här ingår energi och valda reseavgifter. För en full milkostnad behöver du även fördela exempelvis service, försäkring och värdeminskning på årets körsträcka.',
  },
  {
    path: '/bransleforbrukning',
    name: 'Bränsleförbrukning',
    heading: 'Räkna ut',
    accent: 'bränsleförbrukning',
    simple: 'fuel',
    intro:
      'Ange hur långt du har kört och hur många liter du tankat. Se bilens förbrukning i liter per mil och per 100 km.',
    example: '42 liter på 600 km ger 42 ÷ 600 × 100 = 7 liter per 100 km. Det motsvarar 0,7 liter per mil.',
    q: 'Hur mäter jag förbrukningen?',
    a: 'Fyll tanken, nollställ trippmätaren och kör som vanligt. Fyll tanken igen och ange antalet liter vid den andra tankningen samt den körda sträckan.',
  },
  {
    path: '/pendlingskostnad',
    name: 'Pendlingskostnad',
    heading: 'Vad kostar det',
    accent: 'att pendla?',
    commute: true,
    km: 25,
    intro:
      'Räkna på bilresan till jobbet per dag, månad och år. Ange avstånd enkel väg, arbetsdagar på plats och dagliga avgifter.',
    example:
      '25 km till jobbet och lika långt hem blir 1 000 km på 20 arbetsdagar. Med 7 liter per 100 km och 18 kr per liter blir det 1 260 kr per månad.',
    q: 'Hur räknar jag om jag jobbar hemifrån?',
    a: 'Ange bara dagar du faktiskt kör till jobbet. För 132 resdagar om året kan du ange 12 dagar per månad i 11 månader.',
  },
  {
    path: '/dela-resekostnad',
    name: 'Dela resekostnad',
    heading: 'Dela kostnaden',
    accent: 'för bilresan',
    persons: 4,
    intro:
      'Dela bensin, el, parkering och vägavgifter lika mellan upp till åtta personer. Kopiera en länk till uträkningen för hela sällskapet.',
    example:
      'Om bensinen kostar 480 kr och färjan 160 kr delar fyra personer på 640 kr. Var och en betalar 160 kr.',
    q: 'Ska föraren räknas med?',
    a: 'Ja, om alla delar lika. Om passagerarna står för hela resan väljer du bara antalet betalande passagerare.',
  },
  {
    path: '/mil-till-km',
    name: 'Mil till kilometer',
    heading: 'Omvandla',
    accent: 'mil och kilometer',
    simple: 'units',
    intro:
      'Omvandla svenska mil till kilometer eller tvärtom. Skriv i valfritt fält för att få motsvarande sträcka direkt.',
    example:
      '1 mil är 10 km. Multiplicera 12,5 mil med 10 för att få 125 km. Dela 85 km med 10 för att få 8,5 mil.',
    q: 'Är en svensk mil samma sak som en engelsk mile?',
    a: 'Nej. En engelsk mile är ungefär 1,61 kilometer, medan en svensk mil är exakt 10 kilometer.',
  },
].map((tool) => ({
  ...tool,
  title: tool.heading + ' ' + tool.accent + ' | Räknabilresa.se',
  description: tool.intro,
  faq: [{ q: tool.q, a: tool.a }, ...(tool.simple ? [] : [FAQ_ITEMS[1], FAQ_ITEMS[3]])],
}))

export const journeys = routes.map((route) => {
  const { from, to, distM, durSec, note } = route
  const name = from + '–' + to
  const km = distM / 1000
  const intro = `Cirka ${fmtInt(km)} km och ${fmtTime(durSec)} enkel väg utan pauser. Ändra pris och förbrukning för din bil.`
  const petrol = defaults.bensin
  return {
    path: '/bilresa/' + route.slug,
    route,
    name,
    heading: 'Bilresa',
    accent: name,
    title: `${name} med bil – kostnad, avstånd och restid`,
    description: `Kör du från ${from} till ${to}? ${intro}`,
    intro,
    example: note,
    faq: [
      {
        q: `Vad kostar bensinen mellan ${from} och ${to}?`,
        a: `Med ${fmtDec(petrol.cons)} liter per 100 km och ${fmtDec(petrol.price, 2)} kr/l blir det cirka ${fmtSEK((km * petrol.cons * petrol.price) / 100)} enkel väg. Lägg till eventuella avgifter separat.`,
      },
      {
        q: `Hur långt är det tur och retur till ${to} från ${from}?`,
        a: `Cirka ${fmtInt(km * 2)} km om du tar samma väg tillbaka. Vi utgår från centrala lägen i båda orterna och en beräknad körväg från OSRM. Trafik, väder och vägval kan ändra restiden.`,
      },
    ],
  }
})
export const fuelPages = [
  {
    path: '/drivmedelspriser',
    name: 'Drivmedelspriser',
    fuel: 'both',
    heading: 'Drivmedelspriser',
    accent: 'i Sverige',
  },
  { path: '/bensinpris', name: 'Bensinpris', fuel: 'bensin', heading: 'Bensinpris', accent: 'i Sverige' },
  { path: '/dieselpris', name: 'Dieselpris', fuel: 'diesel', heading: 'Dieselpris', accent: 'i Sverige' },
].map((page) => {
  const name = fuelNames[page.fuel]
  const intro = name
    ? `${name} kostade i snitt ${fmtDec(latest[page.fuel], 2)} kr/l den ${dateLabel(latest.date)}. Se prisutvecklingen och räkna på din nästa tankning.`
    : 'Jämför svenska veckopriser på bensin 95 och diesel. Se vad en tank kostar och rapportera priset på din mack.'
  return {
    ...page,
    intro,
    description: intro,
    title: page.name + ' i Sverige – senaste veckopris och historik',
    faq: [
      {
        q: 'Är detta dagens pumppris?',
        a: 'EU-kommissionen samlar in svenska priser på måndagar. Uppgifterna publiceras normalt på torsdagar. Dagens pris på en enskild station kan skilja sig från rikssnittet.',
      },
      {
        q: 'Hur räknas priset om till kronor?',
        a: 'Vi använder växelkursen för varje vecka i EU:s oljebulletin och räknar om euro per 1 000 liter till kronor per liter inklusive skatt och moms.',
      },
      {
        q: 'Påverkar rapporterade priser rikssnittet?',
        a: 'Nej. Förarnas uppgifter visas separat i högst 48 timmar och är inte verifierade. Kontrollera alltid priset vid pumpen.',
      },
    ],
  }
})
export const pages = [home, ...tools, ...fuelPages, ...journeys]
export const findPage = (path) => pages.find((page) => page.path === path)
