// Place search uses two services at once:
//  - Open-Meteo geocoding (GeoNames): answers in ~0.3 s, towns/cities/airports, no street addresses
//  - Photon (komoot): street addresses and POIs, but the free public server needs 4-6 s per request
// Fast results show immediately; Photon's are merged in when they arrive.

const cache = new Map() // "source|query" -> results, so retyping/backspacing is instant
const cached = async (key, load) => {
  if (cache.has(key)) return cache.get(key)
  const out = await load()
  cache.set(key, out)
  if (cache.size > 200) cache.delete(cache.keys().next().value)
  return out
}

const EUROPE = new Set('AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH UA GB VA'.split(' '))

// Open-Meteo geocoding.
export function searchPlacesFast(q, signal) {
  return cached(`om|${q.toLowerCase()}`, async () => {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=sv&format=json`
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`)
    const data = await res.json()
    const places = (data.results ?? [])
      .map(r => ({
        place_id:     `om${r.id}`,
        display_name: [r.name, r.admin1, r.country].filter((x, i, a) => x && a.indexOf(x) === i).join(', '),
        lat:          r.latitude,
        lon:          r.longitude,
        country:      r.country_code,
      }))
    // The site is for Sweden and nearby Europe: "Stockholm" should not offer four US towns.
    // Sweden first, then the rest of Europe; other continents only if nothing European matches.
    const europe = places.filter(p => EUROPE.has(p.country))
    return (europe.length ? [...europe.filter(p => p.country === 'SE'), ...europe.filter(p => p.country !== 'SE')] : places).slice(0, 5)
  })
}

// Same place from two services? Same name and within ~25 km.
const distKm = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180))
const sameName = (a, b) => a.display_name.split(',')[0].trim().toLowerCase() === b.display_name.split(',')[0].trim().toLowerCase()

// Appends `incoming` to `existing` without duplicates, keeping existing order so the
// list doesn't jump under the cursor while Photon's results arrive.
export function mergePlaces(existing, incoming) {
  const out = [...existing]
  for (const p of incoming) {
    if (!out.some(o => o.place_id === p.place_id || (sameName(o, p) && distKm(o, p) < 25))) out.push(p)
  }
  return out.slice(0, 8)
}

// Photon (komoot) – OSM geocoder built for search-as-you-type, no API key.
// lang=default gives local names (Göteborg, not Gothenburg) whatever the browser language.
// Results are mapped to { place_id, display_name, lat, lon }.
export function searchPlaces(q, limit, signal) {
  return cached(`photon|${limit}|${q.toLowerCase()}`, () => searchPhoton(q, limit, signal))
}

async function searchPhoton(q, limit, signal) {
  // lat/lon bias results towards Sweden without excluding the rest of Europe
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=${limit}&lang=default&lat=59.3&lon=18.0`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Photon ${res.status}`)
  const data = await res.json()
  return (data.features ?? []).map(f => {
    const p = f.properties
    const parts = [p.name ?? [p.street, p.housenumber].filter(Boolean).join(' '), p.city, p.county, p.country]
    return {
      place_id:     `${p.osm_type}${p.osm_id}`,
      display_name: parts.filter((x, i) => x && parts.indexOf(x) === i).join(', '),
      lat:          f.geometry.coordinates[1],
      lon:          f.geometry.coordinates[0],
    }
  }).filter((r, i, all) => all.findIndex(o => o.display_name === r.display_name) === i)
}

// For text typed without picking a suggestion: the fast service first, Photon as fallback
export async function geocodeQuery(q) {
  let [hit] = await searchPlacesFast(q, AbortSignal.timeout(6000)).catch(() => [])
  if (!hit) [hit] = await searchPlaces(q, 1, AbortSignal.timeout(8000))
  return hit ? { lat: +hit.lat, lon: +hit.lon } : null
}

// OSRM public demo server: real driving distance, time and geometry
export async function fetchRoute(from, to, signal) {
  const timeout = AbortSignal.timeout(12000)
  signal = signal ? AbortSignal.any([signal,timeout]) : timeout
  const res  = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`, { signal })
  const data = await res.json()
  if (data.code !== 'Ok' || !data.routes?.length) return null
  const r = data.routes[0]
  return { geometry: r.geometry, distM: r.distance, durSec: r.duration }
}
