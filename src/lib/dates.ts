import type { DateKey, MonthKey } from './types'

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

/** The device's local calendar day (never UTC). */
export function toDateKey(d: Date): DateKey {
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const monthOf = (date: DateKey): MonthKey => date.slice(0, 7)
export const dayOf = (date: DateKey): number => Number(date.slice(8, 10))

export function daysInMonth(month: MonthKey): number {
  const [y, m] = month.split('-').map(Number)
  if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28
  return [4, 6, 9, 11].includes(m) ? 30 : 31
}

export function addMonths(month: MonthKey, delta: number): MonthKey {
  const [y, m] = month.split('-').map(Number)
  const total = y * 12 + (m - 1) + delta
  return `${pad(Math.floor(total / 12), 4)}-${pad((total % 12) + 1)}`
}

export function addDays(date: DateKey, delta: number): DateKey {
  const [y, m, d] = date.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + delta))
}

export const dateInMonth = (month: MonthKey, day: number): DateKey => `${month}-${pad(day)}`

/** Days left in the month, including today. */
export const daysLeft = (today: DateKey): number => daysInMonth(monthOf(today)) - dayOf(today) + 1

export function isValidMonthKey(s: unknown): s is MonthKey {
  return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
}

export function isValidDateKey(s: unknown): s is DateKey {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const month = monthOf(s)
  return isValidMonthKey(month) && dayOf(s) >= 1 && dayOf(s) <= daysInMonth(month)
}

function toLocalDate(date: DateKey): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatMonth(month: MonthKey): string {
  return toLocalDate(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

export function formatMonthName(month: MonthKey): string {
  return toLocalDate(`${month}-01`).toLocaleDateString(undefined, { month: 'long' })
}

export function formatDay(date: DateKey): string {
  return toLocalDate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

export function formatShortDay(date: DateKey): string {
  return toLocalDate(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
