import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { defaults, tripCost, commute, parseShare, shareLink, validCar } from '../src/lib/cost.js'
import { pages, origin, journeys } from '../src/content/pages.js'
import { fmtTime } from '../src/lib/format.js'

const trip = {
  km: 150,
  cars: { ...defaults, bensin: { price: 20, cons: 7.5 } },
  carType: 'bensin',
  persons: 2,
  roundTrip: true,
  fees: { parking: 0, ferry: 50, congestion: 0, toll: 0 },
  days: 20,
  months: 11,
}

test('round trip doubles distance, not fees, and splits the total', () => {
  const cost = tripCost(trip.km, trip)
  assert.equal(cost.distKm, 300)
  assert.equal(cost.fuelUsed, 22.5)
  assert.equal(cost.totalCost, 500)
  assert.equal(cost.perPerson, 250)
  assert.equal(cost.perMil, 500 / 30)
  assert.deepEqual(commute(cost.totalCost, 20, 11), { monthly: 10000, annual: 110000 })
  assert.equal(fmtTime(3599), '1 tim')
})
test('compares all fuel types on the same journey', () => {
  for (const [type, { cons, price }] of Object.entries(trip.cars)) {
    const cost = tripCost(100, { ...trip, roundTrip: false, carType: type })
    assert.equal(cost.totalCost, cons * price + 50)
  }
  assert.equal(validCar({ cons: 0, price: 18 }), false)
})
test('share retains numbers without place names, rejects invalid data', () => {
  const link = shareLink('/', { ...trip, startName: 'Private', startCoords: { lat: 50, lon: 20 } }, origin)
  assert.doesNotMatch(link, /Private|lat|lon/)
  assert.deepEqual(parseShare(new URL(link).hash), trip)
  for (const patch of [
    { persons: 0 },
    { km: -2 },
    { days: 1.2 },
    { carType: 'constructor' },
    { cars: {} },
    { fees: {} },
  ]) {
    assert.equal(parseShare('#resa=' + JSON.stringify({ ...trip, ...patch })), null)
  }
  assert.equal(parseShare('#resa=%xx'), null)
})

test('built pages have unique metadata, crawlable links, FAQ and correct canonicals', () => {
  const read = (path) => readFileSync('dist/' + path, 'utf8')
  const sitemap = read('sitemap.xml')
  const titles = new Set(),
    descriptions = new Set()
  assert.equal(pages.length, 27)
  assert.equal(journeys.length, 15)
  assert.equal(sitemap.match(/<loc>/g).length, pages.length)
  const index = read('index.html')
  for (const page of pages) {
    const html = page.path === '/' ? index : read(page.path.slice(1) + '.html')
    const url = origin + page.path
    assert.ok(sitemap.includes('<loc>' + url + '</loc>'))
    assert.ok(index.includes('href="' + page.path + '"'))
    assert.ok(html.includes('rel="canonical" href="' + url + '"'))
    assert.equal(html.match(/<h1>/g).length, 1)
    assert.equal(html.split('<h2>Bränslepriser</h2>').length - 1, 1, page.path)
    assert.match(html, /<nav id="verktyg"[^>]*>[^]*?<h2>Bränslepriser<\/h2>/)
    if (!page.fuel) assert.match(html, /class="card guide"><h2>(Så räknar du|På väg till )/)
    assert.ok(html.includes(page.faq[0].q))
    assert.ok(html.includes('<input'))
    assert.doesNotMatch(html, /NaN|undefined|Infinity|<!--PRERENDER-->/)
    titles.add(html.match(/<title>(.+?)<\/title>/)[1])
    descriptions.add(html.match(/<meta name="description" content="(.+?)"/)[1])
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
    assert.equal(graph[0].url, url)
    assert.equal(graph[1].mainEntity.length, page.faq.length)
    if (page.path !== '/') assert.equal(graph[2].itemListElement[1].item, url)
    if (page.fuel) {
      assert.doesNotMatch(html, /<title><\/title>/)
      assert.match(html, /<circle[^>]*><title>[^<]+kr\/l<\/title>/)
    }
    if (page.route) {
      assert.ok(page.route.distM > 0 && page.route.durSec > 0)
      assert.equal(html.match(/class="bd-row compare/g).length, 4)
    }
  }
  assert.equal(titles.size, pages.length)
  assert.equal(descriptions.size, pages.length)
  assert.match(read('404.html'), /noindex/)
})

test('shared trip highlights each person’s share and keeps the total directly below', () => {
  const page = pages.find((p) => p.path === '/dela-resekostnad')
  const html = readFileSync('dist/dela-resekostnad.html', 'utf8')
  const total = ((page.km ?? 100) * defaults.bensin.cons * defaults.bensin.price) / 100
  const summary = html.split('class="res-total"')[1].split('class="res-total-route"')[0]
  assert.match(summary, /Kostnad per person/)
  assert.ok(summary.includes('class="res-total-amount">' + Math.round(total / page.persons) + '<'))
  assert.ok(summary.includes('class="res-group-total"><strong>' + Math.round(total)))
  assert.doesNotMatch(readFileSync('dist/bensinkostnad.html', 'utf8'), /class="res-group-total"/)
})
