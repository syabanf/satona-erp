const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

const formatters = (locale: string, currency: string) => ({
  full: new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: currency === 'IDR' ? 0 : 2 }),
  compact: new Intl.NumberFormat(locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }),
})
let fmt = formatters('id-ID', 'IDR')

/** Number style and currency from the platform configuration; rupiah in Indonesian style until set. */
export function setMoneyFormat(locale: string, currency: string) {
  try {
    fmt = formatters(locale, currency)
  } catch {
    fmt = formatters('id-ID', 'IDR')
  }
}

export const money = (value: number) => fmt.full.format(value)
/** "Rp", "$" or "€": the symbol in front of amount inputs. */
export const currencySymbol = () => fmt.full.formatToParts(0).find((p) => p.type === 'currency')?.value ?? ''
/** Money in short form: "Rp 31,4 M" for miliar, "Rp 1,2 T" for triliun. */
export const moneyCompact = (value: number) => fmt.compact.format(value)
export const count = (value: number) => plain.format(value)

/** 0.083 -> "8.3%". Pass `signed` for "+8.3%" / "-2.1%". */
export function percent(ratio: number, { signed = false, digits = 1 } = {}): string {
  const text = `${Math.abs(ratio * 100).toFixed(digits)}%`
  if (!signed) return ratio < 0 ? `-${text}` : text
  return `${ratio < 0 ? '-' : '+'}${text}`
}

/** "2026-10" → "Oct". */
export const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
