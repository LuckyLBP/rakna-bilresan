import { useState } from 'react'
import MapLinks from './MapLinks'
import { commute, shareLink, tripCost } from '../lib/cost'
import { track } from '../lib/analytics'
import { CARS, CAR_OPTIONS } from '../lib/cars'
import { fmtSEK, fmtInt, fmtDec, fmtTime } from '../lib/format'

/* ── Results ───────────────────────────────────────────── */
export default function Results({ data, page }) {
  const [feedback, setFeedback] = useState('')
  const {
    totalCost,
    distKm,
    durSec,
    startName,
    endName,
    roundTrip,
    persons,
    carType,
    fuelUsed,
    extra,
    perPerson,
    perMil,
    cars,
  } = data
  const isEV = carType === 'elbil'
  const split = persons > 1
  const costLabel = page.commute ? 'Kostnad per resdag' : 'Beräknad kostnad'
  const splitLabel = page.commute ? 'Per person och resdag' : 'Kostnad per person'
  const fuelPrice = cars[carType].price
  const { monthly, annual } = commute(totalCost, data.days, data.months)
  const share = async () => {
    const url = shareLink(page.route && !data.preset ? '/' : page.path, data)
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Resekostnad',
          text: `${fmtDec(distKm)} km · ${split ? fmtSEK(perPerson) + ' per person · ' : ''}cirka ${fmtSEK(totalCost)} totalt`,
          url,
        })
        track('share', { method: 'native' })
      } else {
        await navigator.clipboard.writeText(url)
        setFeedback('Länken kopierades')
        track('share', { method: 'clipboard' })
      }
    } catch (error) {
      if (error.name !== 'AbortError') setFeedback('Det gick inte att dela länken.')
    }
  }
  const usageStr = isEV
    ? `${fmtDec(fuelUsed)} kWh × ${fmtDec(fuelPrice, 2)} kr/kWh`
    : `${fmtDec(fuelUsed)} l × ${fmtDec(fuelPrice, 2)} kr/l`

  return (
    <div className="card results" aria-live="polite">
      <div className="res-header">
        <div className="res-title">Resultat</div>
        <div className="res-tag">{roundTrip ? 'Tur & retur' : 'Enkel resa'}</div>
      </div>

      <div className="res-total">
        <div className="res-total-label">{split ? splitLabel : costLabel}</div>
        <div className="res-total-amount">
          {fmtInt(split ? perPerson : totalCost)}
          <span className="res-total-unit">kr</span>
        </div>
        {split && (
          <div className="res-group-total">
            <strong>{fmtSEK(totalCost)}</strong> totalt{page.commute && ' per resdag'} · {persons} personer
          </div>
        )}
        <div className="res-total-route">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 8 12 12 16 14" />
          </svg>
          {data.startCoords ? startName + ' → ' + endName : fmtDec(distKm) + ' km'}
        </div>
      </div>

      <div className="res-stats">
        <div className="stat-card">
          <div className="stat-icon">📍</div>
          <div className="stat-label">Distans</div>
          <div className="stat-value">
            {fmtDec(distKm)}
            <span className="stat-unit">km</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">{page.commute ? '📅' : '⏱'}</div>
          <div className="stat-label">
            {page.commute ? (split ? 'Totalt per månad' : 'Per månad') : durSec ? 'Restid (est.)' : 'Per mil'}
          </div>
          <div className="stat-time">
            {page.commute ? fmtSEK(monthly) : durSec ? fmtTime(durSec) : fmtDec(perMil, 2) + ' kr'}
          </div>
        </div>
      </div>

      <div className="breakdown">
        <div className="breakdown-head">{split ? 'Kostnader för hela bilen' : 'Kostnadsfördelning'}</div>
        <div className="bd-row">
          <span className="bd-key">{CARS[carType].fuelLabel}</span>
          <span className="bd-val">{fmtSEK(fuelUsed * fuelPrice)}</span>
        </div>
        {extra > 0 && (
          <div className="bd-row">
            <span>Extra avgifter</span>
            <strong>{fmtSEK(extra)}</strong>
          </div>
        )}
        {page.commute && (
          <>
            <div className="bd-row">
              <span>Per år ({data.days * data.months} dagar)</span>
              <strong>{fmtSEK(annual)}</strong>
            </div>
            {split && (
              <div className="bd-row">
                <span>Per person och månad</span>
                <strong>{fmtSEK(monthly / persons)}</strong>
              </div>
            )}
          </>
        )}
        <div className="bd-row">
          <span className="bd-key">Kostnad per mil</span>
          <span className="bd-val">{fmtDec(perMil, 2)}&nbsp;kr/mil</span>
        </div>
        <div className="bd-row">
          <span className="bd-key">{isEV ? 'Energiåtgång' : 'Bränsleåtgång'}</span>
          <span className="bd-val">{usageStr}</span>
        </div>
      </div>

      <div className="breakdown">
        <h2 className="breakdown-head">
          {split ? 'Jämför totalpris för samma sträcka' : 'Jämför samma sträcka'}
        </h2>
        {CAR_OPTIONS.map(({ type, label }) => {
          const model = cars[type]
          const cost = tripCost(data.km, { ...data, carType: type })
          return (
            <div key={type} className={'bd-row compare' + (type === carType ? ' chosen' : '')}>
              <span>
                {label}
                <small>
                  {fmtDec(model.cons, 2)} {CARS[type].consUnit} · {fmtDec(model.price, 2)}{' '}
                  {CARS[type].priceUnit}
                </small>
              </span>
              <strong>{fmtSEK(cost.totalCost)}</strong>
            </div>
          )
        })}
      </div>
      <p className="hint">
        Välj biltyp ovan för att ändra jämförelsens exempelvärden. Samma extra avgifter ingår för alla bilar.
      </p>
      <button type="button" className="res-share" onClick={share}>
        Dela / kopiera länk
      </button>
      <p className="hint" role="status">
        {feedback || 'Länken innehåller sträcka och kalkylvärden utan privata adresser.'}
      </p>
      {data.startCoords && <MapLinks start={data.startCoords} end={data.endCoords} />}
    </div>
  )
}
