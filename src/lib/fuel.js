import history from '../content/fuel.json' with { type: 'json' }

export const prices = history
export const latest = prices.at(-1)
export const bulletin = 'https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en'
export const fuelNames = { bensin: 'Bensin 95', diesel: 'Diesel' }
export function dateLabel(date, year = true) {
  return new Date(date).toLocaleDateString('sv-SE', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
}
