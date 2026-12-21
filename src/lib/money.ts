/**
 * Money is always an integer number of minor units (paisa, cents) — never a float.
 * Formatting happens only at display time; parsing user input is string-based.
 * Mirrors mercant-backend app/core/money.py.
 */

const MINOR_DIGITS: Record<string, number> = {
  PKR: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  AED: 2,
  SAR: 2,
  QAR: 2,
  INR: 2,
  BDT: 2,
  LKR: 2,
  CAD: 2,
  AUD: 2,
  OMR: 3,
  KWD: 3,
  BHD: 3,
  JPY: 0,
}

export const SUPPORTED_CURRENCIES = Object.keys(MINOR_DIGITS)

export function minorDigits(currency: string): number {
  const digits = MINOR_DIGITS[currency]
  if (digits === undefined) throw new Error(`Unsupported currency ${currency}`)
  return digits
}

const formatters = new Map<string, Intl.NumberFormat>()

/** 125050 PKR -> "Rs 1,250.50" (locale-aware). Division is display-only. */
export function formatMoney(amountMinor: number, currency: string, locale = 'en-PK'): string {
  const digits = minorDigits(currency)
  const key = `${locale}|${currency}`
  let fmt = formatters.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    formatters.set(key, fmt)
  }
  return fmt.format(amountMinor / 10 ** digits)
}

/** Compact display for chart axes: 20000000 PKR -> "Rs 200K". */
export function formatMoneyCompact(
  amountMinor: number,
  currency: string,
  locale = 'en-PK',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amountMinor / 10 ** minorDigits(currency))
}

/** 125050 PKR -> "1250.50" — for editable inputs (no grouping, no symbol). */
export function toMajorString(amountMinor: number, currency: string): string {
  const digits = minorDigits(currency)
  const sign = amountMinor < 0 ? '-' : ''
  const abs = Math.abs(amountMinor)
  const scale = 10 ** digits
  const whole = Math.floor(abs / scale)
  const frac = abs % scale
  return digits ? `${sign}${whole}.${String(frac).padStart(digits, '0')}` : `${sign}${whole}`
}

const MAJOR_AMOUNT = /^(\d{1,13})(?:\.(\d*))?$/

/** "1,250.5" PKR -> 125050. Returns null for invalid input or too many decimals. */
export function parseMoney(input: string, currency: string): number | null {
  const digits = minorDigits(currency)
  const match = MAJOR_AMOUNT.exec(input.trim().replaceAll(',', ''))
  if (!match) return null
  const whole = match[1] ?? '0'
  const frac = match[2] ?? ''
  if (frac.length > digits) return null
  return Number(whole) * 10 ** digits + Number(frac.padEnd(digits, '0') || '0')
}
