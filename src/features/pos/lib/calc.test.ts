import { changeDue, computeTotals, quickCashAmounts, roundHalfUpDiv } from './calc'

describe('POS calculations (integer minor units)', () => {
  it('rounds half up exactly like the backend', () => {
    expect(roundHalfUpDiv(10, 4)).toBe(3)
    expect(roundHalfUpDiv(9, 4)).toBe(2)
    expect(roundHalfUpDiv(5, 10)).toBe(1)
    expect(roundHalfUpDiv(4, 10)).toBe(0)
  })

  it('matches the backend reference case (line + sale discount + 17% tax)', () => {
    const totals = computeTotals(
      [
        { unitPriceMinor: 45000, quantity: 2, discountMinor: 5000 },
        { unitPriceMinor: 9999, quantity: 1, discountMinor: 0 },
      ],
      999,
      1700,
    )
    expect(totals.lineTotals).toEqual([85000, 9999])
    expect(totals.subtotalMinor).toBe(94999)
    expect(totals.taxMinor).toBe(15980)
    expect(totals.totalMinor).toBe(109980)
  })

  it('never produces fractional minor units', () => {
    const totals = computeTotals([{ unitPriceMinor: 333, quantity: 3, discountMinor: 0 }], 0, 1550)
    expect(Number.isInteger(totals.taxMinor)).toBe(true)
    expect(totals.taxMinor).toBe(155) // 999 * 15.5% = 154.845 -> 155
  })

  it('clamps sale discount to the subtotal', () => {
    expect(
      computeTotals([{ unitPriceMinor: 100, quantity: 1, discountMinor: 0 }], 500).totalMinor,
    ).toBe(0)
  })

  it('computes change and quick cash suggestions', () => {
    expect(changeDue(90000, 100000)).toBe(10000)
    expect(changeDue(90000, 50000)).toBe(0)
    expect(quickCashAmounts(123400, 100)).toEqual([123400, 124000, 125000, 130000])
  })
})
