import { formatMoney, parseMoney, toMajorString } from './money'

describe('money', () => {
  it('parses major-unit strings into integer minor units without floats', () => {
    expect(parseMoney('1250', 'PKR')).toBe(125000)
    expect(parseMoney('1,250.5', 'PKR')).toBe(125050)
    expect(parseMoney('0.1', 'PKR')).toBe(10)
    expect(parseMoney('0.29', 'USD')).toBe(29) // 0.29 * 100 is 28.999… in floats
    expect(parseMoney('1.234', 'KWD')).toBe(1234)
    expect(parseMoney('500', 'JPY')).toBe(500)
  })

  it('rejects invalid input', () => {
    for (const bad of ['', 'abc', '-1', '1.234', '1e3', '1.2.3']) {
      expect(parseMoney(bad, 'PKR')).toBeNull()
    }
  })

  it('formats for inputs and display', () => {
    expect(toMajorString(125050, 'PKR')).toBe('1250.50')
    expect(toMajorString(5, 'PKR')).toBe('0.05')
    expect(toMajorString(500, 'JPY')).toBe('500')
    expect(formatMoney(125050, 'USD', 'en-US')).toBe('$1,250.50')
  })
})
