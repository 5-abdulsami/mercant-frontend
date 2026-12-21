/**
 * Pure POS total calculations in integer minor units — identical rules to the backend
 * (mercant-backend app/domains/sales/calculations.py). The server result is authoritative;
 * these are for instant display and for the `expected_total_minor` sanity check.
 *
 *  line_total = unit_price × qty − line_discount            (0 ≤ line_discount ≤ unit_price × qty)
 *  subtotal   = Σ line_total
 *  taxable    = subtotal − sale_discount                     (0 ≤ sale_discount ≤ subtotal)
 *  tax        = round_half_up(taxable × tax_rate_bp / 10000) ← the only rounding step
 *  total      = taxable + tax
 */

export interface CalcLine {
  unitPriceMinor: number
  quantity: number
  discountMinor: number
}

export interface Totals {
  lineTotals: number[]
  subtotalMinor: number
  discountMinor: number
  taxMinor: number
  totalMinor: number
}

export function roundHalfUpDiv(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || numerator < 0 || denominator <= 0) {
    throw new RangeError('roundHalfUpDiv expects a safe non-negative integer numerator')
  }
  const quotient = Math.floor(numerator / denominator)
  const remainder = numerator - quotient * denominator
  return quotient + (remainder * 2 >= denominator ? 1 : 0)
}

export function lineTotal(line: CalcLine): number {
  return line.unitPriceMinor * line.quantity - line.discountMinor
}

export function computeTotals(lines: CalcLine[], saleDiscountMinor = 0, taxRateBp = 0): Totals {
  const lineTotals = lines.map(lineTotal)
  const subtotalMinor = lineTotals.reduce((sum, value) => sum + value, 0)
  const discountMinor = Math.min(Math.max(saleDiscountMinor, 0), subtotalMinor)
  const taxable = subtotalMinor - discountMinor
  const taxMinor = roundHalfUpDiv(taxable * taxRateBp, 10_000)
  return { lineTotals, subtotalMinor, discountMinor, taxMinor, totalMinor: taxable + taxMinor }
}

export function changeDue(totalMinor: number, tenderedMinor: number): number {
  return Math.max(tenderedMinor - totalMinor, 0)
}

/** Quick cash buttons: exact amount and the next "round" notes above it. */
export function quickCashAmounts(totalMinor: number, minorPerMajor: number): number[] {
  const notes = [10, 50, 100, 500, 1000, 5000].map((n) => n * minorPerMajor)
  const suggestions = new Set<number>([totalMinor])
  for (const note of notes) {
    const rounded = Math.ceil(totalMinor / note) * note
    if (rounded > totalMinor) suggestions.add(rounded)
    if (suggestions.size >= 4) break
  }
  return [...suggestions].sort((a, b) => a - b)
}
