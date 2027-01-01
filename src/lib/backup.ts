import { isValidDateKey, isValidMonthKey } from './dates'
import { CURRENCIES, MAX_AMOUNT, rescaleAmount, toDecimalString } from './money'
import { CATEGORIES, PAID_FROM, TYPE_LABEL, type AppData, type Entry, type EntryType } from './types'

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isAmount = (v: unknown, min: number): v is number =>
  Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= MAX_AMOUNT

function readEntry(v: unknown): Entry | null {
  if (!isObject(v)) return null
  const { id, type, amount, date, category, note, paidFrom, createdAt } = v
  if (typeof id !== 'string' || id === '') return null
  if (typeof type !== 'string' || !Object.hasOwn(CATEGORIES, type)) return null
  if (typeof category !== 'string' || !CATEGORIES[type as EntryType].includes(category)) return null
  if (!isAmount(amount, 1) || !isValidDateKey(date)) return null
  if (note !== undefined && typeof note !== 'string') return null
  const source = PAID_FROM.find((p) => p === paidFrom)
  if (paidFrom !== undefined && (type !== 'spent' || !source)) return null
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) return null
  return {
    id,
    type: type as EntryType,
    amount,
    date,
    category,
    createdAt,
    ...(note ? { note } : {}),
    ...(source ? { paidFrom: source } : {}),
  }
}

/** Checks unknown data field by field. Returns null if anything is wrong. */
export function readAppData(v: unknown): AppData | null {
  if (!isObject(v) || !Array.isArray(v.entries) || !isObject(v.settings) || !isObject(v.carryOver)) return null

  const entries: Entry[] = []
  const ids = new Set<string>()
  for (const raw of v.entries) {
    const entry = readEntry(raw)
    if (!entry || ids.has(entry.id)) return null
    ids.add(entry.id)
    entries.push(entry)
  }

  const { currency, savingsGoal, theme } = v.settings
  if (typeof currency !== 'string' || !Object.hasOwn(CURRENCIES, currency)) return null
  if (!isAmount(savingsGoal, 0)) return null
  if (theme !== 'system' && theme !== 'light' && theme !== 'dark') return null

  const carryOver: AppData['carryOver'] = {}
  for (const [month, choice] of Object.entries(v.carryOver)) {
    if (!isValidMonthKey(month) || typeof choice !== 'boolean') return null
    carryOver[month] = choice
  }

  const { lastSeenMonth } = v
  if (lastSeenMonth !== null && !isValidMonthKey(lastSeenMonth)) return null
  return { entries, settings: { currency, savingsGoal, theme }, carryOver, lastSeenMonth }
}

export function toBackup(data: AppData): string {
  return JSON.stringify({ app: 'estimo', version: 1, data }, null, 2)
}

export function parseBackup(text: string): AppData | null {
  try {
    const parsed: unknown = JSON.parse(text)
    if (!isObject(parsed) || parsed.app !== 'estimo' || parsed.version !== 1) return null
    return readAppData(parsed.data)
  } catch {
    return null
  }
}

function csvCell(text: string): string {
  // A leading apostrophe stops spreadsheets from running a note as a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function toCsv({ entries, settings }: AppData): string {
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((e) => [
      e.date,
      TYPE_LABEL[e.type],
      e.category,
      toDecimalString(e.amount, settings.currency),
      settings.currency,
      csvCell(e.note ?? ''),
      e.paidFrom ? TYPE_LABEL[e.paidFrom] : '',
    ])
  const header = ['Date', 'Type', 'Category', 'Amount', 'Currency', 'Note', 'Paid from']
  return [header, ...rows].map((r) => r.join(',')).join('\r\n')
}

/** Switches currency, keeping the numbers the user typed (no exchange rate is applied). */
export function changeCurrency(data: AppData, currency: string): AppData {
  const from = data.settings.currency
  return {
    ...data,
    entries: data.entries.map((e) => ({
      ...e,
      amount: Math.min(MAX_AMOUNT, Math.max(1, rescaleAmount(e.amount, from, currency))),
    })),
    settings: {
      ...data.settings,
      currency,
      savingsGoal: Math.min(MAX_AMOUNT, rescaleAmount(data.settings.savingsGoal, from, currency)),
    },
  }
}
