import { useState } from 'react'
import { bulletin, dateLabel, latest, prices, fuelNames } from '../lib/fuel'
import { fmtDec, fmtSEK } from '../lib/format'
import { CARS } from '../lib/cars'
import { NumInput } from './Controls'
import StationFinder from './StationFinder'

function Chart({ fuel }) {
  const [weeks, setWeeks] = useState(13)
  const data = prices.slice(-weeks)
  const values = data.map((row) => row[fuel])
  const low = Math.floor(Math.min(...values))
  const high = Math.max(low + 1, Math.ceil(Math.max(...values)))
  const first = Date.parse(data[0].date)
  const end = Date.parse(latest.date)
  const line = data.map((row) => [
    40 + (340 * (Date.parse(row.date) - first)) / (end - first),
    150 - (132 * (row[fuel] - low)) / (high - low),
  ])
  const change = latest[fuel] - values[0]
  return (
    <>
      <div className="chart-head">
        <h2>{fuelNames[fuel]}</h2>
        <select aria-label="Period för graf" value={weeks} onChange={(e) => setWeeks(+e.target.value)}>
          <option value="5">4 veckor</option>
          <option value="13">12 veckor</option>
          <option value="53">1 år</option>
        </select>
      </div>
      <p className="price-delta">
        {change > 0 ? '+' : ''}
        {fmtDec(change, 2)} kr/l sedan {dateLabel(data[0].date)}
      </p>
      <svg
        viewBox="0 0 400 180"
        className={'chart ' + fuel}
        role="img"
        aria-label={`Veckopris från ${fmtDec(values[0], 2)} till ${fmtDec(latest[fuel], 2)} kronor per liter`}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <text x="0" y={22 + 132 * f}>
              {fmtDec(high - f * (high - low))}
            </text>
            <path stroke="#e0ddd5" d={`M40 ${18 + 132 * f}h340`} />
          </g>
        ))}
        <polygon points={'40,150 ' + line.join(' ') + ' 380,150'} fill="currentColor" opacity=".08" />
        <polyline
          points={line.join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {line.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            fill="currentColor"
            r={i === line.length - 1 ? 4 : weeks > 13 ? 1.5 : 3}
          >
            <title>{`${dateLabel(data[i].date)} · ${fmtDec(values[i], 2)} kr/l`}</title>
          </circle>
        ))}
        <text x="40" y="174">
          {dateLabel(data[0].date, false)}
        </text>
        <text x="380" textAnchor="end" y="174">
          {dateLabel(latest.date, false)}
        </text>
      </svg>
      <details>
        <summary>Visa veckopriser i tabell</summary>
        <div className="price-table">
          <table>
            <thead>
              <tr>
                <th>Prisdatum</th>
                <th>kr/l</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((row) => (
                <tr key={row.date}>
                  <td>{dateLabel(row.date)}</td>
                  <td>{fmtDec(row[fuel], 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

export default function FuelPage({ page }) {
  const [litres, setLitres] = useState(40)
  const [fuel, setFuel] = useState(page.fuel === 'both' ? 'bensin' : page.fuel)
  const model = CARS[fuel]
  const link = fuel === 'bensin' ? '/bensinkostnad' : '/dieselkostnad'
  return (
    <>
      <section className="card fuel-card">
        <p className="section-label">Sverige · {dateLabel(latest.date)} · inkl. moms</p>
        <div className="price-pair">
          {Object.keys(fuelNames).map((type) => {
            const content = (
              <>
                {fuelNames[type]}
                <strong>
                  {fmtDec(latest[type], 2)} <small>kr/l</small>
                </strong>
              </>
            )
            return page.fuel === 'both' ? (
              <button key={type} aria-pressed={type === fuel} onClick={() => setFuel(type)}>
                {content}
              </button>
            ) : (
              <a key={type} aria-current={type === fuel ? 'page' : undefined} href={'/' + type + 'pris'}>
                {content}
              </a>
            )
          })}
        </div>
        <Chart fuel={fuel} />
        <p className="hint">
          Källa ·{' '}
          <a href={bulletin} target="_blank" rel="noreferrer">
            EU-kommissionens Weekly Oil Bulletin
          </a>{' '}
          · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Veckopriser omräknade till
          kr/l. Lokala pumppriser kan avvika.
        </p>
      </section>
      <section className="card fuel-card">
        <h2>Vad kostar en tank?</h2>
        <div className="tank">
          <label>
            Antal liter <NumInput id="tank" value={litres} onChange={setLitres} />
          </label>
          <output>{fmtSEK(litres * model.price)}</output>
        </div>
        <p className="hint">
          {fuelNames[fuel]} · {fmtDec(model.cons)} liter per 100 km
        </p>
        {[10, 50, 100].map((mil) => (
          <div key={mil} className="bd-row">
            <span>{mil} mil</span>
            <strong>{fmtSEK((mil * model.cons * model.price) / 10)}</strong>
          </div>
        ))}
        <a className="fuel-cta" href={link}>
          Räkna på din egen resa →
        </a>
      </section>
      <StationFinder key={fuel} fuel={fuel} reference={model.price} />
    </>
  )
}
