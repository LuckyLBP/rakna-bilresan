import { routes } from '../src/content/routes.js'
import { setTimeout as wait } from 'node:timers/promises'
for (const { start: a, end: b, slug } of routes) {
  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`,
      { signal: AbortSignal.timeout(10000) },
    )
    if (!response.ok) throw Error(response.status)
    const {
      routes: [route],
    } = await response.json()
    console.log(slug, Math.round(route.distance), Math.round(route.duration))
  } catch (e) {
    console.error(slug, e.message, e.cause?.message)
    break
  }
  await wait(1300)
}
