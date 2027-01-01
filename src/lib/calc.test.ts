import { describe, expect, it } from 'vitest'
import {
  countedEntries,
  dailySpending,
  dailyTotals,
  filterEntries,
  firstMonth,
  groupByDay,
  highestSpendingDay,
  moneyLeft,
  monthTotals,
  spendingByCategory,
  summaryToShow,
  todayBudget,
} from './calc'
import { emptyData, type AppData, type Entry, type EntryType } from './types'

let n = 0
const entry = (type: EntryType, amount: number, date: string, category = 'Other'): Entry => ({
  id: String(++n),
  type,
  amount,
  date,
  category,
  createdAt: n,
})
const data = (entries: Entry[], extra: Partial<AppData> = {}): AppData => ({ ...emptyData(), entries, ...extra })

describe('month totals', () => {
  it('keeps Made and Allowance separate and works out the balance', () => {
    const d = data([
      entry('made', 100_00, '2026-04-01'),
      entry('allowance', 50_00, '2026-04-02'),
      entry('spent', 30_00, '2026-04-03'),
    ])
    expect(monthTotals(d, '2026-04', '2026-04-10')).toEqual({
      made: 100_00,
      allowance: 50_00,
      spent: 30_00,
      carriedOver: 0,
      moneyIn: 150_00,
      balance: 120_00,
    })
  })

  it('leaves out upcoming entries until their day comes', () => {
    const d = data([entry('made', 100, '2026-04-10'), entry('spent', 40, '2026-04-11')])
    expect(monthTotals(d, '2026-04', '2026-04-10').balance).toBe(100)
    expect(monthTotals(d, '2026-04', '2026-04-11').balance).toBe(60)
    expect(countedEntries(d.entries, '2026-04', '2026-04-10')).toHaveLength(1)
  })
})

describe('month changes', () => {
  it('starts each month at 0', () => {
    const d = data([entry('made', 500, '2026-01-31'), entry('spent', 200, '2026-01-31')])
    expect(monthTotals(d, '2026-01', '2026-01-31').balance).toBe(300)
    expect(monthTotals(d, '2026-02', '2026-02-01')).toMatchObject({ moneyIn: 0, spent: 0, balance: 0 })
    expect(todayBudget(d, 0, '2026-02-01').budget).toBe(0)
  })

  it('crosses the year boundary', () => {
    const d = data([entry('made', 310, '2026-12-31')], { carryOver: { '2027-01': true } })
    expect(monthTotals(d, '2027-01', '2027-01-01').carriedOver).toBe(310)
    expect(todayBudget(d, 0, '2027-01-01').budget).toBe(10)
  })

  it('shows last month once when a new month starts', () => {
    const d = data([entry('made', 5, '2026-12-10')], { lastSeenMonth: '2026-12' })
    expect(summaryToShow(d, '2026-12-31')).toBeNull()
    expect(summaryToShow(d, '2027-01-01')).toBe('2026-12')
    expect(summaryToShow({ ...d, lastSeenMonth: '2027-01' }, '2027-01-02')).toBeNull()
  })

  it('shows no summary on first use or for an empty month', () => {
    expect(summaryToShow(data([]), '2027-01-01')).toBeNull()
    expect(summaryToShow(data([], { lastSeenMonth: '2026-12' }), '2027-01-01')).toBeNull()
  })
})

describe('money left from each source', () => {
  const from = (paidFrom: 'made' | 'allowance', amount: number, date: string): Entry => ({ ...entry('spent', amount, date), paidFrom })

  it('takes spending off the money it was paid from', () => {
    const d = data([
      entry('allowance', 100, '2026-04-01'),
      entry('made', 50, '2026-04-01'),
      from('allowance', 30, '2026-04-02'),
      from('made', 70, '2026-04-02'),
      entry('spent', 5, '2026-04-03'),
      from('allowance', 9, '2026-04-20'), // upcoming
    ])
    expect(moneyLeft(d, '2026-04', '2026-04-10')).toEqual({ allowance: 70, made: -20, unassigned: 5 })
    expect(monthTotals(d, '2026-04', '2026-04-10').balance).toBe(70 - 20 - 5)
  })

  it('brings in earlier months only when they were carried over', () => {
    const entries = [
      entry('allowance', 100, '2026-12-01'),
      from('allowance', 40, '2026-12-05'),
      entry('spent', 3, '2026-12-06'),
      entry('made', 20, '2027-01-01'),
      from('allowance', 10, '2027-01-01'),
    ]
    const carried = data(entries, { carryOver: { '2027-01': true } })
    expect(moneyLeft(carried, '2027-01', '2027-01-01')).toEqual({ allowance: 50, made: 20, unassigned: 3 })
    expect(monthTotals(carried, '2027-01', '2027-01-01').balance).toBe(67)
    expect(moneyLeft(data(entries), '2027-01', '2027-01-01')).toEqual({ allowance: -10, made: 20, unassigned: 0 })
  })
})

describe("today's budget", () => {
  it('shares what is left over the days left, including today', () => {
    const d = data([
      entry('made', 300_00, '2026-04-01'),
      entry('spent', 90_00, '2026-04-20'),
      entry('spent', 5_00, '2026-04-21'),
    ])
    // (300 - 10 goal - 90) / 10 days = 20
    expect(todayBudget(d, 10_00, '2026-04-21')).toEqual({
      budget: 20_00,
      spentToday: 5_00,
      leftToday: 15_00,
      overMonth: 0,
      daysLeft: 10,
    })
  })

  it('rounds down to a whole smallest unit', () => {
    expect(todayBudget(data([entry('made', 100, '2026-04-28')]), 0, '2026-04-28').budget).toBe(33)
  })

  it('uses the whole amount on the last day', () => {
    expect(todayBudget(data([entry('made', 777, '2026-04-01')]), 0, '2026-04-30').budget).toBe(777)
  })

  it('counts 29 days in a leap February and 28 otherwise', () => {
    expect(todayBudget(data([entry('made', 2900, '2028-02-01')]), 0, '2028-02-01').budget).toBe(100)
    expect(todayBudget(data([entry('made', 2800, '2027-02-01')]), 0, '2027-02-01').budget).toBe(100)
    const leapDay = data([entry('made', 50, '2028-02-29')])
    expect(todayBudget(leapDay, 0, '2028-02-29')).toMatchObject({ budget: 50, daysLeft: 1 })
  })

  it('reports overspending today without calling the month over', () => {
    const d = data([entry('made', 1000, '2026-04-21'), entry('spent', 150, '2026-04-21')])
    expect(todayBudget(d, 0, '2026-04-21')).toMatchObject({ budget: 100, leftToday: -50, overMonth: 0 })
  })

  it('shows 0 and the amount over when the month is overspent', () => {
    const d = data([
      entry('made', 100, '2026-04-01'),
      entry('spent', 160, '2026-04-02'),
      entry('spent', 10, '2026-04-21'),
    ])
    expect(todayBudget(d, 0, '2026-04-21')).toMatchObject({ budget: 0, overMonth: 70 })
    expect(todayBudget(d, 30, '2026-04-21').overMonth).toBe(100)
  })

  it('handles no income', () => {
    expect(todayBudget(data([]), 0, '2026-04-21')).toMatchObject({ budget: 0, leftToday: 0, overMonth: 0 })
    const d = data([entry('spent', 25, '2026-04-21')])
    expect(todayBudget(d, 0, '2026-04-21')).toMatchObject({ budget: 0, leftToday: -25, overMonth: 25 })
  })

  it('ignores upcoming money and spending', () => {
    const d = data([
      entry('made', 1000, '2026-04-21'),
      entry('made', 9000, '2026-04-22'),
      entry('spent', 500, '2026-04-23'),
    ])
    expect(todayBudget(d, 0, '2026-04-21').budget).toBe(100)
  })
})

describe('carry-over', () => {
  const jan = [entry('made', 500, '2026-01-05'), entry('spent', 200, '2026-01-06')]

  it('adds the balance to Money in, but not to Made or Allowance', () => {
    const d = data([...jan, entry('made', 10, '2026-02-01')], { carryOver: { '2026-02': true } })
    expect(monthTotals(d, '2026-02', '2026-02-01')).toMatchObject({
      made: 10,
      allowance: 0,
      carriedOver: 300,
      moneyIn: 310,
      balance: 310,
    })
  })

  it('does nothing when declined or undecided', () => {
    expect(monthTotals(data(jan, { carryOver: { '2026-02': false } }), '2026-02', '2026-02-01').moneyIn).toBe(0)
    expect(monthTotals(data(jan), '2026-02', '2026-02-01').moneyIn).toBe(0)
  })

  it('chains over several months, including empty ones', () => {
    const d = data([...jan, entry('spent', 50, '2026-03-01')], {
      carryOver: { '2026-02': true, '2026-03': true },
    })
    expect(monthTotals(d, '2026-03', '2026-03-31')).toMatchObject({ carriedOver: 300, balance: 250 })
  })

  it('stops the chain at a month that was not carried', () => {
    const d = data([...jan, entry('made', 7, '2026-02-01')], { carryOver: { '2026-03': true } })
    expect(monthTotals(d, '2026-03', '2026-03-01').carriedOver).toBe(7)
  })

  it('carries a negative balance too', () => {
    const d = data([entry('spent', 80, '2026-01-01')], { carryOver: { '2026-02': true } })
    expect(monthTotals(d, '2026-02', '2026-02-01').balance).toBe(-80)
    expect(todayBudget(d, 0, '2026-02-01')).toMatchObject({ budget: 0, overMonth: 80 })
  })
})

describe('edited and deleted entries', () => {
  const pay = entry('made', 3000, '2026-04-01')
  const lunch = entry('spent', 300, '2026-04-01')

  it('updates totals and budget after an edit', () => {
    expect(todayBudget(data([pay, lunch]), 0, '2026-04-01').leftToday).toBe(-200)
    const edited = data([pay, { ...lunch, amount: 30 }])
    expect(todayBudget(edited, 0, '2026-04-01').leftToday).toBe(70)
  })

  it('moves an entry between months when its date changes', () => {
    const moved = data([pay, { ...lunch, date: '2026-03-31' }])
    expect(monthTotals(moved, '2026-04', '2026-04-01').spent).toBe(0)
    expect(monthTotals(moved, '2026-03', '2026-04-01').spent).toBe(300)
  })

  it('updates totals after a delete', () => {
    expect(monthTotals(data([pay]), '2026-04', '2026-04-01').balance).toBe(3000)
  })

  it('updates the carried-over amount when an old entry changes or goes', () => {
    const carryOver = { '2026-05': true }
    const carried = (entries: Entry[]) => monthTotals(data(entries, { carryOver }), '2026-05', '2026-05-01').carriedOver
    expect(carried([pay, lunch])).toBe(2700)
    expect(carried([pay, { ...lunch, amount: 1000 }])).toBe(2000)
    expect(carried([pay])).toBe(3000)
  })
})

describe('breakdowns', () => {
  const entries = [
    entry('spent', 10, '2026-04-02', 'Food'),
    entry('spent', 40, '2026-04-03', 'Bills'),
    entry('spent', 30, '2026-04-02', 'Food'),
    entry('made', 999, '2026-04-02', 'Other'),
    entry('spent', 1, '2026-04-02', 'Other'),
  ]

  it('totals spending by category, largest first', () => {
    expect(spendingByCategory(entries)).toEqual([
      { category: 'Bills', amount: 40 },
      { category: 'Food', amount: 40 },
      { category: 'Other', amount: 1 },
    ])
  })

  it('fills every day and finds the highest', () => {
    const days = dailySpending(entries, '2026-04')
    expect(days).toHaveLength(30)
    expect(days[1]).toEqual({ date: '2026-04-02', amount: 41 })
    expect(highestSpendingDay(days)?.date).toBe('2026-04-02')
    expect(highestSpendingDay(dailySpending([], '2026-04'))).toBeNull()
  })

  it('adds up each type per day and stops at today', () => {
    const days = dailyTotals(entries, '2026-04', '2026-04-03')
    expect(days.map((d) => d.date)).toEqual(['2026-04-01', '2026-04-02', '2026-04-03'])
    expect(days[0]).toEqual({ date: '2026-04-01', spent: 0, made: 0, allowance: 0 })
    expect(days[1]).toEqual({ date: '2026-04-02', spent: 41, made: 999, allowance: 0 })
    expect(dailyTotals(entries, '2026-04', '2026-05-10')).toHaveLength(30)
  })

  it('groups by day, newest first, with daily totals', () => {
    const groups = groupByDay(entries)
    expect(groups.map((g) => g.date)).toEqual(['2026-04-03', '2026-04-02'])
    expect(groups[1].totals).toEqual({ spent: 41, made: 999, allowance: 0 })
  })

  it('filters by type and category without mixing up shared names', () => {
    expect(filterEntries(entries, { type: 'made', category: null })).toHaveLength(1)
    expect(filterEntries(entries, { type: 'all', category: { type: 'spent', name: 'Other' } })).toHaveLength(1)
  })

  it('finds the first month but never a future one', () => {
    expect(firstMonth(entries, '2026-06-01')).toBe('2026-04')
    expect(firstMonth([entry('spent', 1, '2026-09-01')], '2026-06-01')).toBe('2026-06')
  })
})
