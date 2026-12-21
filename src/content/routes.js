const cities = {
  Stockholm: [18.0686, 59.3293],
  Göteborg: [11.9746, 57.7089],
  Malmö: [13.0038, 55.605],
  Sälen: [13.267, 61.157],
  Åre: [13.08, 63.399],
  Köpenhamn: [12.5683, 55.6761],
  Uppsala: [17.6389, 59.8586],
  Örebro: [15.2134, 59.2753],
  Linköping: [15.6216, 58.4108],
  Sundsvall: [17.3069, 62.3908],
  Oslo: [10.7522, 59.9139],
  Jönköping: [14.1618, 57.7826],
  Helsingborg: [12.6945, 56.0465],
  Karlstad: [13.5036, 59.3793],
}

const coords = (name) => ({ lon: cities[name][0], lat: cities[name][1] })
// OSRM driving snapshots in metres and seconds. Refresh with node scripts/check-routes.mjs.
export const routes = [
  [
    470073,
    20518,
    'Stockholm',
    'Göteborg',
    'Ska ni stanna vid Vättern? Lägg till avstickaren till Gränna i körsträckan om ni lämnar E4 för en paus.',
  ],
  [
    614615,
    25369,
    'Stockholm',
    'Malmö',
    'På väg söderut längs E4 är Jönköping en möjlig paus. Räkna separat på sista biten om ni fortsätter över bron till Danmark.',
  ],
  [
    271839,
    11451,
    'Göteborg',
    'Malmö',
    'För en kustresa längs E6 kan du jämföra direktresan med två etapper via Helsingborg om ni vill övernatta där.',
  ],
  [
    397353,
    21193,
    'Stockholm',
    'Sälen',
    'Målet är Sälens by. Välj Lindvallen, Tandådalen eller er stugadress i kartan för att få med sista delen upp på fjället.',
  ],
  [
    654045,
    31156,
    'Stockholm',
    'Åre',
    'Kalkylen går till Åre by. Ska ni till Björnen eller Duved? Byt mål och justera förbrukningen för takbox och vinterväglag.',
  ],
  [
    313998,
    13428,
    'Göteborg',
    'Köpenhamn',
    'Jämför vägen över Öresundsbron med färjan Helsingborg–Helsingör. Använd körsträckan för ditt vägval och lägg till rätt biljett i kronor.',
  ],
  [
    70284,
    3821,
    'Stockholm',
    'Uppsala',
    'Pendlar du längs E4? Lägg in din egen adress och använd pendlingskalkylen för att räkna på arbetsdagar och parkering.',
  ],
  [
    200657,
    9007,
    'Stockholm',
    'Örebro',
    'Vägval via Västerås och Eskilstuna kan ge olika körsträckor. Om du redan valt väg kan du ange kilometer direkt.',
  ],
  [
    200021,
    9105,
    'Stockholm',
    'Linköping',
    'Ska du till universitetet i stället för centrum? Sök på Campus Valla och lägg till dagens parkeringsavgift.',
  ],
  [
    376619,
    16547,
    'Stockholm',
    'Sundsvall',
    'Om du följer E4 över Sundsvallsbron kan en broavgift tillkomma. Ta med båda passagerna vid en returresa.',
  ],
  [
    293712,
    13001,
    'Göteborg',
    'Oslo',
    'För resan längs E6 mot Oslo kan norska vägtullar tillkomma. Räkna om avgifterna till svenska kronor innan du lägger in dem.',
  ],
  [
    145844,
    6980,
    'Göteborg',
    'Jönköping',
    'Resan längs riksväg 40 passerar Borås. Ska du till Elmia på andra sidan Jönköping kan du välja det som slutmål.',
  ],
  [
    39757,
    2559,
    'Malmö',
    'Köpenhamn',
    'Lägg till din avgift för Öresundsbron för varje passage. Vid pendling kan du fördela en eventuell avtalsavgift över årets resdagar.',
  ],
  [
    214991,
    9067,
    'Göteborg',
    'Helsingborg',
    'Kör du vidare med färjan till Helsingör? Byt destination till färjeterminalen och lägg till biljettkostnaden för hela sällskapet.',
  ],
  [
    310815,
    14118,
    'Stockholm',
    'Karlstad',
    'Om ni stannar i Örebro på vägen västerut kan ni räkna på två delresor och dela varje etapp mellan dem som åker med.',
  ],
].map(([distM, durSec, from, to, note]) => ({
  distM,
  durSec,
  from,
  to,
  note,
  start: coords(from),
  end: coords(to),
  slug: [from, to]
    .join('-')
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase(),
}))
