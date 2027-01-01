export type EntryType = 'spent' | 'made' | 'allowance'
/** The money a Spent entry was paid from. */
export type PaidFrom = Exclude<EntryType, 'spent'>

/** Calendar day in the device's local time, "YYYY-MM-DD". */
export type DateKey = string
/** Calendar month, "YYYY-MM". */
export type MonthKey = string

export interface Entry {
  id: string
  type: EntryType
  /** Positive integer in the currency's smallest unit. */
  amount: number
  date: DateKey
  category: string
  note?: string
  /** Only on Spent entries, and missing when the user did not say. It decides what is left of each, never the balance. */
  paidFrom?: PaidFrom
  /** When the entry was added, used to order entries within a day. */
  createdAt: number
}

export type Theme = 'system' | 'light' | 'dark'

export interface Settings {
  currency: string
  /** Monthly savings goal in the currency's smallest unit. */
  savingsGoal: number
  theme: Theme
}

export interface AppData {
  entries: Entry[]
  settings: Settings
  /** Per month: true = last month's balance was carried in, false = declined, missing = not decided. */
  carryOver: Record<MonthKey, boolean>
  /** Latest month whose opening the user has already been greeted for. */
  lastSeenMonth: MonthKey | null
}

export const ENTRY_TYPES: EntryType[] = ['spent', 'made', 'allowance']

export const PAID_FROM: PaidFrom[] = ['allowance', 'made']

export const TYPE_LABEL: Record<EntryType, string> = {
  spent: 'Spent',
  made: 'Made',
  allowance: 'Allowance',
}

export const CATEGORIES: Record<EntryType, string[]> = {
  spent: ['Food', 'Transport', 'Bills', 'Shopping', 'Health', 'Education', 'Fun', 'Other'],
  made: ['Salary', 'Freelance', 'Sales', 'Other'],
  allowance: ['Family', 'School', 'Work', 'Other'],
}

export const emptyData = (): AppData => ({
  entries: [],
  settings: { currency: 'USD', savingsGoal: 0, theme: 'system' },
  carryOver: {},
  lastSeenMonth: null,
})
