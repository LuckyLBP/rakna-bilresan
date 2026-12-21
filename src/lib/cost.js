import { CARS } from './cars.js'

export const expenses = {
  parking: 'Parkering',
  congestion: 'Trängselskatt',
  ferry: 'Färja',
  toll: 'Bro- och vägavgifter',
}
export const defaults = Object.fromEntries(
  Object.entries(CARS).map(([key, { cons, price }]) => [key, { cons, price }]),
)
export const validCar = (car) =>
  [car?.price, car?.cons].every((n) => Number.isFinite(n) && n > 0 && n <= 1e10)
export const validDistance = (km) => Number.isFinite(km) && km > 0 && km <= 1e10

export function tripCost(km, { cars, carType, roundTrip, persons, fees }) {
  const { price, cons } = cars[carType]
  const distKm = km * (roundTrip ? 2 : 1)
  const fuelUsed = (distKm * cons) / 100
  const extra = Object.values(fees).reduce((sum, n) => sum + n, 0)
  const totalCost = fuelUsed * price + extra
  return {
    distKm,
    fuelUsed,
    extra,
    totalCost,
    perPerson: totalCost / persons,
    perMil: (totalCost * 10) / distKm,
  }
}

export function commute(daily, days, months) {
  const monthly = daily * days
  return { monthly, annual: monthly * months }
}

// Keep addresses and coordinates out of links. A custom route shares its measured length.
export function shareLink(path, options, origin = location.origin) {
  const { km, cars, carType, persons, roundTrip, fees, days, months } = options
  return (
    origin +
    path +
    '#resa=' +
    encodeURIComponent(
      JSON.stringify({
        km,
        cars,
        carType,
        persons,
        roundTrip,
        fees,
        days,
        months,
      }),
    )
  )
}

export function parseShare(hash) {
  if (!hash.startsWith('#resa=')) return null
  try {
    const { km, cars, carType, persons, roundTrip, fees, days, months } = JSON.parse(
      decodeURIComponent(hash.slice(6)),
    )
    const count = (n, max) => Number.isInteger(n) && n >= 1 && n <= max
    if (
      !validDistance(km) ||
      !Object.hasOwn(defaults, carType) ||
      typeof carType !== 'string' ||
      !count(persons, 8) ||
      typeof roundTrip !== 'boolean' ||
      !count(days, 31) ||
      !count(months, 12) ||
      !Object.keys(defaults).every((type) => validCar(cars[type])) ||
      Object.keys(fees).length !== Object.keys(expenses).length ||
      !Object.keys(expenses).every((key) => Number.isFinite(fees[key]) && fees[key] >= 0 && fees[key] <= 1e10)
    )
      return null
    const models = Object.fromEntries(
      Object.keys(defaults).map((key) => {
        const { price, cons } = cars[key]
        return [key, { price, cons }]
      }),
    )
    return { km, cars: models, carType, persons, roundTrip, fees, days, months }
  } catch {
    return null
  }
}
