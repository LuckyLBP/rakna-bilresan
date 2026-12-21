export const fmtSEK  = n => new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 }).format(n) + '\u00a0kr'
export const fmtInt  = n => new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 }).format(Math.round(n))
export const parseNum = str => parseFloat(String(str).replace(',', '.'))
export const fmtDec  = (n, d = 1) => new Intl.NumberFormat('sv-SE', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)

export function fmtTime(sec) {
  const minutes = Math.round(sec / 60)
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} tim`
  return `${h} tim ${m} min`
}
