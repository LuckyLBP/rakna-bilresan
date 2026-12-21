import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prices, latest } from '../src/lib/fuel.js'
import { defaults } from '../src/lib/cost.js'
import { alongRoute, ranked, savings } from '../src/lib/stations.js'
import { localStore, validReport, reportsHandler } from '../server/reports.js'

test('all calculator defaults follow the latest EU prices except electricity', () => {
  assert.equal(prices.length, 53)
  for (const [i, row] of prices.entries()) {
    if (i > 0) assert.ok(row.date > prices[i - 1].date)
    for (const k of ['bensin', 'diesel']) assert.ok(row[k] >= 5 && row[k] <= 60)
  }
  assert.equal(defaults.bensin.price, latest.bensin)
  assert.equal(defaults.hybrid.price, latest.bensin)
  assert.equal(defaults.diesel.price, latest.diesel)
  assert.equal(defaults.elbil.price, 3.5)
})

test('route corridor uses the line between points and excludes distant or stale prices', () => {
  const stations = [
    { id: 'a', lat: 59, lon: 16 },
    { id: 'b', lat: 59.01, lon: 15.5 },
    { id: 'c', lat: 59.025, lon: 15.6 },
  ].map((s) => ({ ...s, fuels: ['bensin'] }))
  const near = alongRoute(stations, [
    [15, 59],
    [15, 59],
    [17, 59],
  ])
  assert.deepEqual(
    near.map((s) => s.id),
    ['b', 'a'],
  )
  const now = Date.now()
  const reports = [
    { id: 'a', fuel: 'bensin', ore: 1700, time: now },
    { id: 'b', fuel: 'bensin', ore: 1500, time: now - 48 * 3600000 },
    { id: 'b', fuel: 'diesel', ore: 1600, time: now },
  ]
  const sorted = ranked(near, reports, 'bensin', now)
  assert.equal(sorted[0].id, 'a')
  assert.equal(sorted[1].report, undefined)
  assert.equal(savings(18.22, 1722, 40), 40)
  assert.equal(savings(18.22, 1922, 40), -40)
})

test('report API validates uploads, strips extra fields, throttles changes and expires reports', async () => {
  const stations = JSON.parse(readFileSync('public/stations.json')).stations
  const id = stations.find((s) => s.fuels.includes('bensin')).id
  const input = { id, fuel: 'bensin', ore: Math.round(100 * latest.bensin), address: 'not stored', time: 1 }
  assert.ok(validReport(input))
  for (const patch of [{ id: 'unknown' }, { fuel: 'elbil' }, { ore: 100 }, { ore: 1800.5 }])
    assert.ok(!validReport({ ...input, ...patch }))
  const store = localStore()
  const handler = reportsHandler(store)
  async function send(method, body) {
    const res = {
      setHeader() {},
      end(data) {
        this.value = JSON.parse(data)
      },
    }
    await handler({ method, headers: { 'content-type': 'application/json' }, body }, res)
    return res
  }
  const created = await send('POST', input)
  assert.equal(created.statusCode, 201)
  assert.deepEqual(Object.keys(created.value).sort(), ['fuel', 'id', 'ore', 'time'])
  assert.ok(created.value.time > 1)
  assert.equal((await send('POST', input)).statusCode, 429)
  assert.deepEqual((await send('GET')).value, [created.value])
  assert.deepEqual(store.list(created.value.time + 48 * 3600000), [])
})
