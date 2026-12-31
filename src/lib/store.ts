import { useSyncExternalStore } from 'react'
import { readAppData } from './backup'
import { emptyData, type AppData } from './types'

const KEY = 'estimo'
const DAMAGED_KEY = 'estimo-damaged'

export type StorageProblem = 'damaged' | 'not-saved' | null
interface State {
  data: AppData
  problem: StorageProblem
}

function parse(raw: string | null): AppData | null {
  if (raw === null) return emptyData()
  try {
    return readAppData(JSON.parse(raw))
  } catch {
    return null
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    const data = parse(raw)
    if (data) return { data, problem: null }
    // Keep the unreadable copy so it is not lost when the next change is saved.
    localStorage.setItem(DAMAGED_KEY, raw!)
    return { data: emptyData(), problem: 'damaged' }
  } catch {
    return { data: emptyData(), problem: 'not-saved' }
  }
}

let state = load()
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  listeners.forEach((l) => l())
}

export function update(change: (data: AppData) => AppData): void {
  const data = change(state.data)
  if (data === state.data) return
  let problem: StorageProblem = state.problem === 'damaged' ? 'damaged' : null
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    problem = 'not-saved'
  }
  set({ data, problem })
}

/** Swaps in a whole new set of data (restore or clear). */
export function replaceAll(data: AppData): void {
  state = { ...state, problem: null }
  update(() => data)
}

/** Clears everything, including any unreadable copy kept by load(). */
export function clearAll(data: AppData): void {
  try {
    localStorage.removeItem(DAMAGED_KEY)
  } catch {
    // Storage is unavailable, so there is nothing to remove.
  }
  replaceAll(data)
}

// Keep several open tabs in step, so one never overwrites the other's changes.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY && e.key !== null) return
  const data = parse(e.key === null ? null : e.newValue)
  if (data) set({ ...state, data })
})

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}
