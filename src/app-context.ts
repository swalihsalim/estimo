import { createContext, useContext } from 'react'
import type { AppData, DateKey, Entry, EntryType } from './lib/types'

export interface AppContext {
  data: AppData
  today: DateKey
  money: (amount: number) => string
  addEntry: (type?: EntryType) => void
  editEntry: (entry: Entry) => void
  deleteEntry: (entry: Entry) => void
  notify: (message: string, undo?: () => void) => void
}

export const Context = createContext<AppContext | null>(null)

export function useApp(): AppContext {
  const value = useContext(Context)
  if (!value) throw new Error('useApp must be used inside the app')
  return value
}
