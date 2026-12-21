import { readFileSync } from 'node:fs'
import { latest } from '../src/lib/fuel.js'

const index = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url), 'utf8'))
const stations = new Map(index.stations.map((s) => [s.id, s]))
const cooldown = 600
const ttl = 48 * 3600
const key = (r) => r.id + ':' + r.fuel

export function validReport(report) {
  const { id, fuel, ore } = report ?? {}
  return (
    stations.get(id)?.fuels.includes(fuel) === true &&
    Number.isInteger(ore) &&
    Math.abs(ore - latest[fuel] * 100) <= 500
  )
}

// Only the local Vite servers use this store. Production must opt in to shared storage.
export function localStore() {
  const rows = new Map()
  return {
    add(report) {
      const prev = rows.get(key(report))
      if (prev && report.time - prev.time < cooldown * 1000) return false
      rows.set(key(report), report)
      return true
    },
    list(now) {
      for (const [k, v] of rows) if (now - v.time >= ttl * 1000) rows.delete(k)
      return [...rows.values()]
    },
  }
}

export function redisStore(url, token) {
  if (!url || !token) return null
  const prefix = 'bilresa:prices:'
  async function run(command) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) throw Error('Storage unavailable')
    const { result, error } = await response.json()
    if (error) throw Error('Storage error')
    return result
  }
  return {
    async add(report) {
      // A single atomic operation enforces a ten-minute interval per station and fuel.
      const script = `
        if redis.call('TTL', KEYS[1]) > tonumber(ARGV[2])-tonumber(ARGV[3]) then return 0 end
        redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
        return 1`
      return (
        (await run(['EVAL', script, 1, prefix + key(report), JSON.stringify(report), ttl, cooldown])) === 1
      )
    },
    async list() {
      const keys = index.stations.flatMap((s) => s.fuels.map((fuel) => prefix + s.id + ':' + fuel))
      const results = await run(['MGET', ...keys])
      return results.filter(Boolean).map((row) => JSON.parse(row))
    },
  }
}

export function reportsHandler(store) {
  return async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    const send = (status, value = {}) => {
      res.statusCode = status
      res.end(JSON.stringify(value))
    }
    if (!store) return send(503)
    try {
      if (req.method === 'GET') {
        const now = Date.now()
        const entries = (await store.list(now)).filter(
          (r) => validReport(r) && r.time <= now && now - r.time < ttl * 1000,
        )
        res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60')
        return send(200, entries)
      }
      if (req.method !== 'POST') return send(405)
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415)
      if (req.headers['sec-fetch-site'] === 'cross-site') return send(403)
      let input = req.body
      if (input === undefined) {
        let raw = ''
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > 512) return send(413)
        }
        input = JSON.parse(raw)
      }
      if (!validReport(input)) return send(400)
      const { id, fuel, ore } = input
      const record = { id, fuel, ore, time: Date.now() }
      if (!(await store.add(record))) return send(429)
      return send(201, record)
    } catch (error) {
      return send(error instanceof SyntaxError ? 400 : 503)
    }
  }
}
