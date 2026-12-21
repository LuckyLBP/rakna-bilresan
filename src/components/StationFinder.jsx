import { useState, useEffect, useMemo } from 'react'
import { alongRoute, ranked, savings } from '../lib/stations'
import { fuelNames, latest } from '../lib/fuel'
import { fmtDec } from '../lib/format'
import { NumInput } from './Controls'

function Report({ station, fuel, onSent }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [price, setPrice] = useState('')
  async function submit(event) {
    event.preventDefault()
    const ore = Math.round(Number(price.replace(',', '.')) * 100)
    if (!/^\d{1,2}([.,]\d{1,2})?$/.test(price) || Math.abs(ore - latest[fuel] * 100) > 500) {
      setMessage('Ange ett pris inom 5 kr/l från veckopriset.')
      return
    }
    setPending(true)
    try {
      const response = await fetch('/api/prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: station.id, fuel, ore }),
      })
      if (response.status === 429) return setMessage('Nytt pris finns redan. Vänta tio minuter.')
      if (!response.ok) throw Error()
      onSent(await response.json())
    } catch {
      setMessage('Kunde inte spara priset. Försök igen senare.')
    } finally {
      setPending(false)
    }
  }
  return (
    <form className="report" onSubmit={submit}>
      <label>
        Skyltpris för {fuelNames[fuel]} i kr/l
        <input
          className="num-input"
          inputMode="decimal"
          autoComplete="off"
          maxLength={5}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Ange pris"
        />
      </label>
      <p className="hint">
        Rapportera bara ett pris du just sett utan rabatt. Station, drivmedel, pris och tid visas offentligt i
        högst 48 timmar.
      </p>
      <button disabled={pending}>Publicera pris</button>
      <p role="status">{message}</p>
    </form>
  )
}

export default function StationFinder({ geometry, fuel, reference, usePrice }) {
  const [open, setOpen] = useState(false)
  const [stations, setStations] = useState(null)
  const [reports, setReports] = useState(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(5)
  const [litres, setLitres] = useState(40)
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const [now, setNow] = useState(0)
  const route = !!usePrice
  useEffect(() => {
    if (!open) return
    const ctrl = new AbortController()
    async function read(url) {
      const response = await fetch(url, { signal: ctrl.signal })
      if (!response.ok) throw Error()
      return response.json()
    }
    setFailed(false)
    read('/stations.json')
      .then((data) => setStations(data.stations))
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true)
      })
    const refresh = async () => {
      try {
        setReports(await read('/api/prices'))
      } catch {
        if (!ctrl.signal.aborted) setReports(false)
      }
      setNow(Date.now())
    }
    refresh()
    const interval = setInterval(refresh, 120000)
    return () => {
      ctrl.abort()
      clearInterval(interval)
    }
  }, [open])

  const candidates = useMemo(() => {
    if (!stations || !open) return []
    return route ? alongRoute(stations, geometry?.coordinates ?? []) : stations
  }, [stations, geometry, route, open])
  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/)
    return ranked(candidates, reports || [], fuel, now).filter((s) => {
      const text = (s.name + ' ' + s.address).toLowerCase()
      return words.every((w) => text.includes(w))
    })
  }, [candidates, reports, fuel, query, now])
  const cheapest = matches[0]?.report?.ore
  const ready = stations && reports !== null && (!route || geometry)
  return (
    <section className="card stations">
      <button className="station-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {route ? 'Mackar längs rutten' : 'Hitta en mack och rapportera pris'}{' '}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <>
          <p className="hint">
            {route
              ? 'Svenska stationer inom 2 km fågelvägen från färdvägen. Avstickare kan vara längre. '
              : ''}
            {fuelNames[fuel]} · Lägsta rapporterade pris först. Priserna är inte verifierade.
          </p>
          <label>
            Sök på station, gata eller ort
            <input
              className="num-input"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(5)
              }}
            />
          </label>
          <label className="litres">
            Tankning i liter <NumInput id="litres-to-fill" value={litres} onChange={setLitres} />
          </label>
          <p className="hint">
            Jämförelse med {fmtDec(reference, 2)} kr/l för {fmtDec(litres, 1)} liter, före kostnad för
            omvägar.
          </p>
          {failed ? (
            <p role="alert">Stationslistan kunde inte laddas.</p>
          ) : route && !geometry ? (
            <p>
              Väntar på kartans körväg. Du kan också{' '}
              <a href={fuel === 'diesel' ? '/dieselpris' : '/bensinpris'}>söka bland alla mackar</a>.
            </p>
          ) : !ready ? (
            <p>Laddar stationer…</p>
          ) : !matches.length ? (
            <p>Inga matchande stationer.</p>
          ) : reports === false ? (
            <p>Prisrapportering är tillfälligt avstängd.</p>
          ) : !cheapest ? (
            <p>Inga aktuella rapporter för urvalet ännu.</p>
          ) : null}
          <p role="status">{notice}</p>
          {ready &&
            matches.slice(0, limit).map((s) => {
              const { report } = s
              const diff = report && savings(reference, report.ore, litres)
              return (
                <article key={s.id}>
                  <div className="station-title">
                    <a
                      href={`https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[s.id[0]]}/${s.id.slice(1)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {s.name} ↗
                    </a>
                    {report && <strong>{fmtDec(report.ore / 100, 2)} kr/l</strong>}
                  </div>
                  {(s.address || route) && (
                    <small>
                      {[s.address, route && fmtDec(s.offset) + ' km från rutten'].filter(Boolean).join(' · ')}
                    </small>
                  )}
                  {report && (
                    <>
                      <small>
                        Rapporterat{' '}
                        {new Date(report.time).toLocaleString('sv-SE', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </small>
                      <p>
                        {diff > 0
                          ? 'Spara ' + fmtDec(diff, 2) + ' kr'
                          : diff < 0
                            ? fmtDec(-diff, 2) + ' kr dyrare'
                            : 'Samma kostnad'}
                      </p>
                      {usePrice && (
                        <button onClick={() => usePrice(report.ore / 100)}>Använd i kalkylen</button>
                      )}
                    </>
                  )}
                  {reports && (
                    <button
                      aria-expanded={editing === s.id}
                      onClick={() => setEditing(editing === s.id ? null : s.id)}
                    >
                      {editing === s.id ? 'Avbryt' : 'Rapportera pris'}
                    </button>
                  )}
                  {editing === s.id && reports && (
                    <Report
                      key={fuel}
                      station={s}
                      fuel={fuel}
                      onSent={(row) => {
                        setReports((prev) => [
                          ...(prev || []).filter((r) => r.id !== row.id || r.fuel !== row.fuel),
                          row,
                        ])
                        setNow(Math.max(Date.now(), row.time))
                        setEditing(null)
                        setNotice('Tack! Priset har publicerats.')
                      }}
                    />
                  )}
                </article>
              )
            })}
          {ready && matches.length > limit && (
            <button onClick={() => setLimit(limit + 10)}>Visa fler av {matches.length} stationer</button>
          )}
          <p className="hint">
            Stationer © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-bidragsgivare</a> ·{' '}
            <a href="/stations.json">Stationsdata (ODbL)</a>. Utbudet kan variera.
          </p>
        </>
      )}
    </section>
  )
}
