import { addMonths, dateInMonth, dayOf, daysInMonth, daysLeft, monthOf } from './dates'
import type { AppData, DateKey, Entry, EntryType, MonthKey } from './types'

export interface Totals {
  spent: number
  made: number
  allowance: number
}

export interface MonthTotals extends Totals {
  /** Balance brought in from the previous month; 0 unless the user chose to carry it over. */
  carriedOver: number
  moneyIn: number
  balance: number
}

type Ledger = Pick<AppData, 'entries' | 'carryOver'>

export const isUpcoming = (entry: Entry, today: DateKey): boolean => entry.date > today

export function sumByType(entries: Entry[]): Totals {
  const totals: Totals = { spent: 0, made: 0, allowance: 0 }
  for (const e of entries) totals[e.type] += e.amount
  return totals
}

/** Entries in the month that count, i.e. dated up to today. */
export function countedEntries(entries: Entry[], month: MonthKey, today: DateKey): Entry[] {
  return entries.filter((e) => monthOf(e.date) === month && !isUpcoming(e, today))
}

/** The first month of the unbroken carry-over chain that leads into `month`. */
function chainStart(carryOver: AppData['carryOver'], month: MonthKey): MonthKey {
  let start = month
  while (carryOver[start]) start = addMonths(start, -1)
  return start
}

export function monthTotals(data: Ledger, month: MonthKey, today: DateKey): MonthTotals {
  // Start at the first month of the carry-over chain, then add up forwards.
  const start = chainStart(data.carryOver, month)

  const byMonth = new Map<MonthKey, Totals>()
  for (const e of data.entries) {
    const m = monthOf(e.date)
    if (m < start || m > month || isUpcoming(e, today)) continue
    const t = byMonth.get(m) ?? { spent: 0, made: 0, allowance: 0 }
    t[e.type] += e.amount
    byMonth.set(m, t)
  }

  let carriedOver = 0
  for (let m = start; ; m = addMonths(m, 1)) {
    const t = byMonth.get(m) ?? { spent: 0, made: 0, allowance: 0 }
    const moneyIn = t.made + t.allowance + carriedOver
    const balance = moneyIn - t.spent
    if (m >= month) return { ...t, carriedOver, moneyIn, balance }
    carriedOver = balance
  }
}

export interface MoneyLeft {
  /** Money in minus the spending marked as paid from it; negative when more was spent than came in. */
  allowance: number
  made: number
  /** Spending with no "paid from" choice, so it is in neither amount above. */
  unassigned: number
}

/** What is left of each kind of money, including earlier months that were carried over. allowance + made - unassigned = balance. */
export function moneyLeft(data: Ledger, month: MonthKey, today: DateKey): MoneyLeft {
  const start = chainStart(data.carryOver, month)
  const left: MoneyLeft = { allowance: 0, made: 0, unassigned: 0 }
  for (const e of data.entries) {
    const m = monthOf(e.date)
    if (m < start || m > month || isUpcoming(e, today)) continue
    if (e.type !== 'spent') left[e.type] += e.amount
    else if (e.paidFrom) left[e.paidFrom] -= e.amount
    else left.unassigned += e.amount
  }
  return left
}

export interface TodayBudget {
  /** What today started with; never below 0. Rounded down so it is never too generous. */
  budget: number
  spentToday: number
  /** budget - spentToday; negative when today is overspent. */
  leftToday: number
  /** How much the whole month is over (including the savings goal), or 0. */
  overMonth: number
  daysLeft: number
}

export function todayBudget(data: Ledger, savingsGoal: number, today: DateKey): TodayBudget {
  const month = monthOf(today)
  const { moneyIn, spent } = monthTotals(data, month, today)
  const spentToday = sumByType(data.entries.filter((e) => e.date === today)).spent
  const available = moneyIn - savingsGoal - (spent - spentToday)
  const left = daysLeft(today)
  const budget = available > 0 ? Math.floor(available / left) : 0
  return {
    budget,
    spentToday,
    leftToday: budget - spentToday,
    overMonth: Math.max(0, spentToday - available),
    daysLeft: left,
  }
}

export interface CategoryTotal {
  category: string
  amount: number
}

export function spendingByCategory(counted: Entry[]): CategoryTotal[] {
  const totals = new Map<string, number>()
  for (const e of counted) {
    if (e.type === 'spent') totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount)
  }
  return [...totals]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category))
}

export interface DaySpending {
  date: DateKey
  amount: number
}

/** One item for every day of the month, including days with no spending. */
export function dailySpending(counted: Entry[], month: MonthKey): DaySpending[] {
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => ({
    date: dateInMonth(month, i + 1),
    amount: 0,
  }))
  for (const e of counted) {
    if (e.type === 'spent' && monthOf(e.date) === month) days[dayOf(e.date) - 1].amount += e.amount
  }
  return days
}

export interface DayTotals extends Totals {
  date: DateKey
}

/** Spent, Made and Allowance for each day of the month, stopping at today because later days have not happened yet. */
export function dailyTotals(counted: Entry[], month: MonthKey, today: DateKey): DayTotals[] {
  const days: DayTotals[] = Array.from({ length: daysInMonth(month) }, (_, i) => ({
    date: dateInMonth(month, i + 1),
    spent: 0,
    made: 0,
    allowance: 0,
  }))
  for (const e of counted) if (monthOf(e.date) === month) days[dayOf(e.date) - 1][e.type] += e.amount
  return days.filter((d) => d.date <= today)
}

/** The day with the most spending (the earliest one on a tie), or null if nothing was spent. */
export function highestSpendingDay(days: DaySpending[]): DaySpending | null {
  let best: DaySpending | null = null
  for (const d of days) if (d.amount > (best?.amount ?? 0)) best = d
  return best
}

export interface DayGroup {
  date: DateKey
  entries: Entry[]
  totals: Totals
}

/** Newest day first; newest entry first within a day. */
export function groupByDay(entries: Entry[]): DayGroup[] {
  const groups = new Map<DateKey, Entry[]>()
  for (const e of entries) {
    const list = groups.get(e.date)
    if (list) list.push(e)
    else groups.set(e.date, [e])
  }
  return [...groups]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, list]) => ({
      date,
      entries: list.sort((a, b) => b.createdAt - a.createdAt),
      totals: sumByType(list),
    }))
}

export interface Filter {
  type: EntryType | 'all'
  /** A category together with its type, because names such as "Other" exist in all three. */
  category: { type: EntryType; name: string } | null
}

export function filterEntries(entries: Entry[], { type, category }: Filter): Entry[] {
  return entries.filter(
    (e) =>
      (type === 'all' || e.type === type) &&
      (!category || (e.type === category.type && e.category === category.name)),
  )
}

/** The first month with an entry, capped at the current month. */
export function firstMonth(entries: Entry[], today: DateKey): MonthKey {
  return entries.reduce((min, e) => (monthOf(e.date) < min ? monthOf(e.date) : min), monthOf(today))
}

export function monthHasActivity(data: Ledger, month: MonthKey, today: DateKey): boolean {
  return countedEntries(data.entries, month, today).length > 0 || monthTotals(data, month, today).carriedOver !== 0
}

/** The month whose final summary should greet the user, or null. */
export function summaryToShow(data: AppData, today: DateKey): MonthKey | null {
  const current = monthOf(today)
  if (!data.lastSeenMonth || data.lastSeenMonth >= current) return null
  const previous = addMonths(current, -1)
  return monthHasActivity(data, previous, today) ? previous : null
}
