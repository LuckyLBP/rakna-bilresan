// Index nearby line segments into small geographic cells. A full OSRM route may
// contain tens of thousands of points. Only visit candidate segments per station.
export function alongRoute(stations, coordinates) {
  const bins = new Map()
  const cell = (n) => Math.floor(n * 10)
  for (let i = 1; i < coordinates.length; i++) {
    const [x, y] = coordinates[i - 1]
    const [u, v] = coordinates[i]
    if (Math.min(y, v) > 70 || Math.max(y, v) < 54 || Math.min(x, u) > 25 || Math.max(x, u) < 10) continue
    for (
      let a = cell(Math.max(9, Math.min(x, u) - 0.06));
      a <= cell(Math.min(26, Math.max(x, u) + 0.06));
      a++
    ) {
      for (
        let b = cell(Math.max(53, Math.min(y, v) - 0.02));
        b <= cell(Math.min(71, Math.max(y, v) + 0.02));
        b++
      ) {
        const key = a * 1000 + b
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(i)
      }
    }
  }
  const matches = []
  for (const station of stations) {
    const { lon, lat } = station
    const scale = 111.32 * Math.cos((lat * Math.PI) / 180)
    let offset = Infinity,
      order = 0
    for (const i of bins.get(cell(lon) * 1000 + cell(lat)) ?? []) {
      const [x, y] = coordinates[i - 1],
        [u, v] = coordinates[i]
      const dx = (u - x) * scale,
        dy = (v - y) * 111.32
      const sx = (lon - x) * scale,
        sy = (lat - y) * 111.32
      const t = Math.max(0, Math.min(1, (sx * dx + sy * dy) / (dx * dx + dy * dy || 1)))
      const km = Math.hypot(sx - dx * t, sy - dy * t)
      if (km < offset) {
        offset = km
        order = i - 1 + t
      }
    }
    if (offset <= 2) matches.push({ ...station, offset, order })
  }
  return matches.sort((a, b) => a.order - b.order)
}

export function ranked(stations, reports, fuel, now) {
  const current = new Map(
    reports
      .filter((r) => r.fuel === fuel && now - r.time < 48 * 3600000 && r.time <= now)
      .map((r) => [r.id, r]),
  )
  return stations
    .filter((s) => s.fuels.includes(fuel))
    .map((s) => ({ ...s, report: current.get(s.id) }))
    .sort((a, b) => (a.report?.ore ?? Infinity) - (b.report?.ore ?? Infinity))
}

export const savings = (reference, ore, litres) =>
  Math.round((Math.round(reference * 100) - ore) * litres) / 100
