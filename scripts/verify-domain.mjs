// Read-only post-release check. Do not follow redirects automatically.
import assert from 'node:assert/strict'
import { origin } from '../src/content/pages.js'

for (const path of ['/', '/bensinkostnad', '/bilresa/stockholm-goteborg', '/sitemap.xml']) {
  const url = origin + path
  const get = (url) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) })
  const apex = await get(url)
  assert.equal(apex.status, 200, url)
  const text = await apex.text()
  assert.ok(
    path === '/sitemap.xml'
      ? text.includes('<loc>' + origin + '/bensinkostnad</loc>')
      : text.includes('rel="canonical" href="' + url + '"'),
    url,
  )
  const www = await get('https://www.raknabilresa.se' + path + '?check=1')
  assert.equal(www.status, 308, path)
  assert.equal(www.headers.get('location'), url + '?check=1')
  console.log('OK', url)
}
assert.equal((await fetch(origin + '/bilresa/finns-inte', { redirect: 'manual' })).status, 404)
