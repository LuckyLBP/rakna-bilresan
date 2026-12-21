import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import AutocompleteInput from './AutocompleteInput'
import { NumInput, CarTypeSelector, PersonsStepper, RoundTripToggle } from './Controls'
import StationFinder from './StationFinder'
import Results from './Results'
import { CARS, fuelPriceDate } from '../lib/cars'
import { geocodeQuery, fetchRoute } from '../lib/places'
import { defaults, expenses, tripCost, parseShare, validCar, validDistance } from '../lib/cost'
import { track } from '../lib/analytics'
import { fmtDec, fmtSEK } from '../lib/format'

const RouteMap = lazy(() => import('./RouteMap'))
const savedKey = 'bilresa:car'

function Field({ id, label, unit, value, onChange }) {
  return (
    <div className="field-stack">
      <label htmlFor={id}>
        {label}
        <span className="field-unit-badge">{unit}</span>
      </label>
      <NumInput id={id} value={value} onChange={onChange} />
    </div>
  )
}

export function SimpleCalculator({ page }) {
  const units = page.simple === 'units'
  const [km, setKm] = useState(units ? 10 : 600)
  const [litres, setLitres] = useState(42)
  const [edited, setEdited] = useState(false)
  const valid = units || (km > 0 && litres > 0)
  return (
    <div
      className="card"
      onChange={() => setEdited(true)}
      onBlur={() => {
        if (valid && edited) {
          track('calculate_trip', { calculator: page.simple })
          setEdited(false)
        }
      }}
    >
      <div className="two-col">
        {units && (
          <Field
            id="mil"
            label="Svenska mil"
            unit="mil"
            value={Number((km / 10).toFixed(10))}
            onChange={(n) => setKm(Number((n * 10).toFixed(10)))}
          />
        )}
        <Field id="km" label={units ? 'Kilometer' : 'Körd sträcka'} unit="km" value={km} onChange={setKm} />
        {!units && <Field id="litres" label="Tankat" unit="liter" value={litres} onChange={setLitres} />}
      </div>
      {!units && (
        <output className="quick-answer">
          {valid
            ? `${fmtDec((litres * 10) / km, 2)} l/mil · ${fmtDec((litres * 100) / km, 2)} l/100 km`
            : 'Fyll i sträcka och antal liter över noll.'}
        </output>
      )}
    </div>
  )
}

function initialOptions(page) {
  return {
    km: page.km ?? 100,
    carType: page.type ?? 'bensin',
    cars: defaults,
    persons: page.persons ?? 1,
    roundTrip: !!page.commute,
    days: 20,
    months: 11,
    fees: Object.fromEntries(Object.keys(expenses).map((key) => [key, 0])),
  }
}

function place(name = '', coords = null) {
  return { name, coords }
}

export default function Calculator({ page }) {
  const route = page.route
  const [start, setStart] = useState(place(route?.from, route?.start))
  const [end, setEnd] = useState(place(route?.to, route?.end))
  const [manual, setManual] = useState(!route && page.path !== '/')
  const [options, setOptions] = useState(() => initialOptions(page))
  const [preview, setPreview] = useState(null)
  const [status, setStatus] = useState('idle')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savedCar, setSavedCar] = useState(null)
  const [notice, setNotice] = useState('')
  const [show, setShow] = useState(page.path !== '/')
  const resultsRef = useRef(null)
  const { carType, cars, persons, roundTrip, km, fees, days, months } = options
  const car = cars[carType]
  const units = CARS[carType]
  const matchesSaved =
    savedCar?.type === carType && savedCar.price === car.price && savedCar.cons === car.cons
  const update = (patch) => setOptions((prev) => ({ ...prev, ...patch }))
  const changeCar = (patch) => update({ cars: { ...cars, [carType]: { ...car, ...patch } } })
  const preset = route && start.coords === route.start && end.coords === route.end
  const selected = preset ? route : preview
  const distance = manual ? km : selected?.distM / 1000
  const validSchedule =
    !page.commute ||
    (Number.isInteger(days) &&
      days > 0 &&
      days <= 31 &&
      Number.isInteger(months) &&
      months > 0 &&
      months <= 12)
  const valid = validCar(car) && validDistance(distance) && validSchedule
  const hasFees = Object.values(fees).some((n) => n > 0)

  useEffect(() => {
    function restore() {
      const shared = parseShare(location.hash)
      if (shared) {
        setError('')
        setOptions(shared)
        setManual(!route || shared.km !== route.distM / 1000)
        setShow(true)
        setNotice('Delad uträkning. Sträckan visas utan adresser.')
      } else if (location.hash.startsWith('#resa=')) {
        setError('Länken är ogiltig. Fyll i resan själv.')
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem(savedKey))
      if (saved && typeof saved.type === 'string' && Object.hasOwn(defaults, saved.type) && validCar(saved)) {
        setSavedCar(saved)
        if (!location.hash.startsWith('#resa='))
          setOptions((prev) => ({
            ...prev,
            carType: page.type ?? saved.type,
            cars: { ...prev.cars, [saved.type]: { price: saved.price, cons: saved.cons } },
          }))
      }
    } catch {
      /* Optional local preferences */
    }
    restore()
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [page])

  function save(remove) {
    try {
      const next = remove ? null : { type: carType, price: car.price, cons: car.cons }
      if (remove) localStorage.removeItem(savedKey)
      else localStorage.setItem(savedKey, JSON.stringify(next))
      setSavedCar(next)
      setNotice(remove ? 'Biluppgifterna har raderats från webbläsaren.' : '')
    } catch {
      setNotice('Kunde inte ändra biluppgifterna i webbläsaren.')
    }
  }

  // Reuse a pending map preview when the user presses Calculate.
  const pending = useRef(null)
  useEffect(() => {
    if (manual || preview || !start.coords || !end.coords) return
    const controller = new AbortController()
    setStatus('loading')
    const request = fetchRoute(start.coords, end.coords, controller.signal).catch(() => null)
    pending.current = request
    request.then((result) => {
      if (controller.signal.aborted) return
      setPreview(result)
      setStatus(result ? 'idle' : 'error')
      pending.current = null
    })
    return () => {
      controller.abort()
      pending.current = null
    }
  }, [manual, start, end, preview])

  function resetRoute() {
    setShow(false)
    setStatus('idle')
    setPreview(null)
    setError('')
  }

  async function calculate() {
    setError('')
    if (!validCar(car)) return setError('Ange pris och förbrukning över noll.')
    if (!validSchedule) return setError('Ange 1–31 hela dagar och 1–12 hela månader.')
    if (manual && !validDistance(km)) return setError('Ange en sträcka över noll.')
    setLoading(true)
    try {
      if (!manual && !preset) {
        if (!start.name.trim() || !end.name.trim()) throw Error('Ange både startort och destination.')
        const a = start.coords ?? (await geocodeQuery(start.name))
        const b = end.coords ?? (await geocodeQuery(end.name))
        if (!a || !b) throw Error('Hittade inte orterna. Välj ett förslag i listan.')
        const result = preview ?? (await (pending.current ?? fetchRoute(a, b)))
        if (!result?.distM)
          throw Error('Hittade ingen körsträcka. Kontrollera orterna eller ange sträckan själv.')
        if (!start.coords) setStart(place(start.name, a))
        if (!end.coords) setEnd(place(end.name, b))
        setStatus('idle')
        setPreview(result)
      }
      setShow(true)
      track('calculate_trip', {
        calculator: page.path,
        method: manual ? 'manual' : 'route',
      })
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (err) {
      setError(
        err instanceof TypeError || err.name === 'TimeoutError'
          ? 'Kunde inte hämta rutten. Ange sträckan själv eller försök igen.'
          : err.message,
      )
    } finally {
      setLoading(false)
    }
  }

  const result =
    valid && show
      ? {
          ...tripCost(distance, options),
          ...options,
          km: distance,
          preset: preset && !manual,
          durSec: manual ? null : selected.durSec * (roundTrip ? 2 : 1),
          startName: start.name.split(',')[0],
          endName: end.name.split(',')[0],
          startCoords: manual ? null : start.coords,
          endCoords: manual ? null : end.coords,
        }
      : null

  return (
    <>
      <div className="card">
        <fieldset disabled={loading}>
          {preset && !manual && result && (
            <div className="route-summary">
              <span>
                {roundTrip ? 'Tur & retur' : 'Enkel resa'} · {fmtDec(result.distKm)} km
              </span>
              <a href="#resultat">
                Ca {fmtSEK(result.perPerson)}
                {persons > 1 && ' per person'} ↓
              </a>
            </div>
          )}
          <div className="mode" role="group" aria-label="Välj sträcka">
            {['Sök rutt', 'Ange sträcka'].map((label, i) => (
              <button
                key={label}
                aria-pressed={manual === !!i}
                onClick={() => {
                  if (manual !== !!i) {
                    if (i && selected) update({ km: Math.max(1, Math.round(selected.distM / 1000)) })
                    resetRoute()
                    setManual(!!i)
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {manual ? (
            <Field id="km" label="Sträcka enkel väg" unit="km" value={km} onChange={(km) => update({ km })} />
          ) : (
            <>
              <div className="route-wrap">
                <div className="route-spine" />
                <AutocompleteInput
                  id="inp-start"
                  label="Startort"
                  placeholder="T.ex. Stockholm"
                  value={start.name}
                  onChange={(name) => {
                    resetRoute()
                    setStart(place(name))
                  }}
                  onSelect={(coords) => setStart((s) => ({ ...s, coords }))}
                  pinType="start"
                />
                <div className="route-gap" />
                <AutocompleteInput
                  id="inp-end"
                  label="Destination"
                  placeholder="T.ex. Göteborg"
                  value={end.name}
                  onChange={(name) => {
                    resetRoute()
                    setEnd(place(name))
                  }}
                  onSelect={(coords) => setEnd((s) => ({ ...s, coords }))}
                  pinType="end"
                />
              </div>
              {start.coords && end.coords && (status !== 'idle' || preview) ? (
                <div className="inline-map-wrap">
                  <Suspense fallback={<p className="hint">Laddar karta…</p>}>
                    <RouteMap
                      startCoords={start.coords}
                      endCoords={end.coords}
                      geometry={preview?.geometry}
                      status={status}
                    />
                  </Suspense>
                </div>
              ) : null}
            </>
          )}
          <div className="section-divider" />
          <div className="section-label">Biltyp</div>
          <CarTypeSelector
            selected={carType}
            onChange={(type) => {
              const next = { ...cars }
              if (!validCar(car)) next[carType] = defaults[carType]
              update({ carType: type, cars: next })
            }}
          />
          <div className="two-col parameters">
            <Field
              id="inp-fuel"
              label={carType === 'elbil' ? 'Elpris' : 'Bränslepris'}
              unit={units.priceUnit}
              value={car.price}
              onChange={(price) => changeCar({ price })}
            />
            <Field
              id="inp-cons"
              label="Förbrukning"
              unit={units.consUnit}
              value={car.cons}
              onChange={(cons) => changeCar({ cons })}
            />
            <div className="price-note">
              {carType === 'elbil' ? (
                'Exempelpris för el'
              ) : (
                <>
                  <a href={carType === 'diesel' ? '/dieselpris' : '/bensinpris'}>Svenskt veckopris</a> · EU:s
                  oljebulletin · {fuelPriceDate}
                </>
              )}
              {car.price !== defaults[carType].price && (
                <button type="button" onClick={() => changeCar({ price: defaults[carType].price })}>
                  Återställ till {fmtDec(defaults[carType].price, 2)} {units.priceUnit}
                </button>
              )}
            </div>
            <div className="save">
              <div className="save-actions">
                <button
                  type="button"
                  aria-describedby="car-privacy"
                  disabled={!validCar(car) || matchesSaved}
                  onClick={() => save(false)}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 3h12v18l-6-4-6 4z" fill={matchesSaved ? 'currentColor' : 'none'} />
                  </svg>
                  {matchesSaved ? 'Bilen är sparad' : savedCar ? 'Uppdatera sparad bil' : 'Spara min bil'}
                </button>
                {savedCar && (
                  <button type="button" onClick={() => save(true)}>
                    Radera sparat
                  </button>
                )}
              </div>
              <p id="car-privacy">
                Biltyp, pris och förbrukning sparas bara i den här webbläsaren. Vi lagrar inga biluppgifter på
                våra servrar.
              </p>
              <span role="status">{notice}</span>
            </div>
            <div className="field-stack people">
              <label id="lbl-persons">Antal personer</label>
              <PersonsStepper value={persons} onChange={(persons) => update({ persons })} />
            </div>
            {page.commute && (
              <>
                <Field
                  id="days"
                  label="Resdagar"
                  unit="per månad"
                  value={days}
                  onChange={(days) => update({ days })}
                />
                <Field
                  id="months"
                  label="Månader"
                  unit="per år"
                  value={months}
                  onChange={(months) => update({ months })}
                />
              </>
            )}
          </div>
          <RoundTripToggle value={roundTrip} onChange={(roundTrip) => update({ roundTrip })} />
          <details className="fees">
            <summary>Extra avgifter {hasFees ? '(tillagda)' : '(valfritt)'}</summary>
            <p className="hint">
              Ange totalsummor för hela {page.commute ? 'resdagen' : 'resan'}, inklusive eventuell retur.
            </p>
            <div className="two-col">
              {Object.entries(expenses).map(([key, label]) => (
                <Field
                  key={key}
                  id={key}
                  label={label}
                  unit="kr"
                  value={fees[key]}
                  onChange={(n) => update({ fees: { ...fees, [key]: n } })}
                />
              ))}
            </div>
          </details>
          {error && (
            <div className="error-box" role="alert">
              {error}
            </div>
          )}
          <button className="calc-btn" onClick={calculate}>
            {loading ? 'Hämtar rutt…' : 'Beräkna resa →'}
          </button>
        </fieldset>
      </div>
      <div ref={resultsRef} id="resultat" className="answer">
        {result && <Results data={result} page={page} />}
      </div>
      {result?.startCoords && carType !== 'elbil' && (
        <StationFinder
          key={carType}
          geometry={preview?.geometry}
          fuel={carType === 'diesel' ? 'diesel' : 'bensin'}
          reference={car.price}
          usePrice={(price) => {
            changeCar({ price })
            resultsRef.current?.scrollIntoView({ block: 'start' })
          }}
        />
      )}
    </>
  )
}
