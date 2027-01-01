import { describe, expect, it } from 'vitest'
import { changeCurrency, parseBackup, readAppData, toBackup, toCsv } from './backup'
import { addDays, addMonths, daysInMonth, daysLeft, isValidDateKey, toDateKey } from './dates'
import { parseAmount, toDecimalString } from './money'
import { emptyData, type AppData } from './types'

describe('dates', () => {
  it('uses the local day, not UTC', () => {
    expect(toDateKey(new Date(2026, 0, 31, 23, 59))).toBe('2026-01-31')
    expect(toDateKey(new Date(2026, 1, 1, 0, 0))).toBe('2026-02-01')
  })
  it('handles leap years', () => {
    expect(['2024-02', '2026-02', '2000-02', '2100-02'].map(daysInMonth)).toEqual([29, 28, 29, 28])
    expect(isValidDateKey('2028-02-29')).toBe(true)
    expect(isValidDateKey('2027-02-29')).toBe(false)
  })
  it('finds yesterday and tomorrow across months, years and leap days', () => {
    expect([addDays('2026-12-31', 1), addDays('2027-01-01', -1)]).toEqual(['2027-01-01', '2026-12-31'])
    expect([addDays('2028-02-28', 1), addDays('2027-03-01', -1)]).toEqual(['2028-02-29', '2027-02-28'])
  })
  it('moves across years and counts days left', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(daysLeft('2026-12-31')).toBe(1)
    expect(daysLeft('2026-12-01')).toBe(31)
  })
})

describe('parseAmount', () => {
  const amount = (s: string, c = 'USD') => {
    const r = parseAmount(s, c)
    return r.ok ? r.amount : r.error
  }
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12,50', 1250],
    ['.5', 50],
    ['12.', 1200],
    ['0.29', 29],
    ['1.10', 110],
    ['1,234.56', 123456],
    ['1.234,56', 123456],
    ['1,234', 123400],
    ['1 234.5', 123450],
    ['5.000', 500],
  ])('reads %s', (input, expected) => expect(amount(input)).toBe(expected))

  it.each(['', '   ', '0', '0.00', '-5', '-0', 'abc', '12abc', '1.2.3', '1e5', '.', '-', '1.234', '99999999999999', 'Infinity', '$5'])(
    'rejects "%s" with a message',
    (input) => expect(amount(input)).toEqual(expect.any(String)),
  )
  it('follows the decimals of the currency', () => {
    expect(amount('1200', 'JPY')).toBe(1200)
    expect(amount('12.5', 'JPY')).toMatch(/whole number/)
    expect(amount('1.234', 'KWD')).toBe(1234)
  })
  it('allows zero only for the savings goal', () => {
    expect(parseAmount('0', 'USD', { allowZero: true })).toEqual({ ok: true, amount: 0 })
  })
  it('writes plain decimals back', () => {
    expect([toDecimalString(5, 'USD'), toDecimalString(-1250, 'USD'), toDecimalString(7, 'JPY')]).toEqual(['0.05', '-12.50', '7'])
  })
})

describe('backup and export', () => {
  const sample: AppData = {
    entries: [
      { id: 'b', type: 'spent', amount: 1250, date: '2026-04-02', category: 'Food', note: 'Tea, "large"', paidFrom: 'allowance', createdAt: 2 },
      { id: 'a', type: 'made', amount: 5, date: '2026-04-01', category: 'Sales', note: '=1+1', createdAt: 1 },
    ],
    settings: { currency: 'USD', savingsGoal: 100, theme: 'dark' },
    carryOver: { '2026-04': true },
    lastSeenMonth: '2026-04',
  }

  it('restores exactly what was backed up', () => expect(parseBackup(toBackup(sample))).toEqual(sample))

  it('rejects damaged or foreign files', () => {
    expect(parseBackup('nope')).toBeNull()
    expect(parseBackup('{"app":"other","version":1}')).toBeNull()
    const broken = (patch: object) => readAppData({ ...sample, entries: [{ ...sample.entries[0], ...patch }] })
    expect(broken({})).not.toBeNull()
    for (const patch of [{ amount: 1.5 }, { amount: -1 }, { amount: '5' }, { date: '2026-02-30' }, { type: 'gift' }, { category: 'Salary' }, { paidFrom: 'spent' }, { paidFrom: 'gift' }]) {
      expect(broken(patch)).toBeNull()
    }
    expect(readAppData({ ...sample, entries: [sample.entries[0], sample.entries[0]] })).toBeNull()
    expect(readAppData({ ...sample, entries: [{ ...sample.entries[1], paidFrom: 'made' }] })).toBeNull()
    expect(readAppData({ ...emptyData(), settings: { currency: 'XXX', savingsGoal: 0, theme: 'dark' } })).toBeNull()
  })

  it('still reads Spent entries saved before "paid from" existed', () => {
    const { paidFrom: _, ...old } = sample.entries[0]
    expect(readAppData({ ...sample, entries: [old] })?.entries).toEqual([old])
  })

  it('writes CSV in date order, quoted and safe for spreadsheets', () => {
    expect(toCsv(sample).split('\r\n')).toEqual([
      'Date,Type,Category,Amount,Currency,Note,Paid from',
      "2026-04-01,Made,Sales,0.05,USD,'=1+1,",
      '2026-04-02,Spent,Food,12.50,USD,"Tea, ""large""",Allowance',
    ])
  })

  it('keeps the typed numbers when the currency changes', () => {
    const yen = changeCurrency(sample, 'JPY')
    expect(yen.entries.map((e) => e.amount)).toEqual([13, 1])
    expect(changeCurrency(sample, 'KWD').entries[0].amount).toBe(12500)
  })
})
