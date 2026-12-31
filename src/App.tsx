import { CalendarDays, ChartColumn, List, Plus, Settings as SettingsIcon, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Context, type AppContext } from './app-context'
import { EntryForm } from './components/EntryForm'
import { NewMonth } from './components/NewMonth'
import { useScreen, useTheme, useToday } from './hooks'
import { summaryToShow } from './lib/calc'
import { formatShortDay, monthOf } from './lib/dates'
import { formatMoney } from './lib/money'
import { update, useStore } from './lib/store'
import type { Entry, EntryType } from './lib/types'
import { History } from './screens/History'
import { Month } from './screens/Month'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'

const SCREENS = ['today', 'history', 'month', 'settings'] as const
type Screen = (typeof SCREENS)[number]

const NAV: Record<Screen, { label: string; icon: LucideIcon }> = {
  today: { label: 'Today', icon: CalendarDays },
  history: { label: 'History', icon: List },
  month: { label: 'Month', icon: ChartColumn },
  settings: { label: 'Settings', icon: SettingsIcon },
}

interface Toast {
  id: number
  message: string
  undo?: () => void
}

export function App() {
  const { data, problem } = useStore()
  const today = useToday()
  const screen = useScreen(SCREENS)
  const [form, setForm] = useState<{ entry?: Entry; type?: EntryType } | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  useTheme(data.settings.theme)

  const summaryMonth = summaryToShow(data, today)
  const currentMonth = monthOf(today)
  const markMonthSeen = () => update((d) => ({ ...d, lastSeenMonth: currentMonth }))

  // Nothing to show for a new month (or on first use): just remember that we are in it.
  useEffect(() => {
    if (!summaryMonth && (data.lastSeenMonth ?? '') < currentMonth) markMonthSeen()
  })

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.undo ? 8000 : 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const context = useMemo<AppContext>(() => {
    const notify: AppContext['notify'] = (message, undo) => setToast({ id: Date.now(), message, undo })
    return {
      data,
      today,
      money: (amount) => formatMoney(amount, data.settings.currency),
      addEntry: (type) => setForm({ type }),
      editEntry: (entry) => setForm({ entry }),
      deleteEntry: (entry) => {
        update((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== entry.id) }))
        notify(`${entry.category} entry deleted`, () =>
          update((d) => (d.entries.some((e) => e.id === entry.id) ? d : { ...d, entries: [...d.entries, entry] })),
        )
      },
      notify,
    }
  }, [data, today])

  function save(entry: Entry) {
    const editing = !!form?.entry
    update((d) => ({ ...d, entries: [...d.entries.filter((e) => e.id !== entry.id), entry] }))
    setForm(null)
    context.notify(
      editing ? 'Changes saved' : entry.date === today
          ? 'Entry added'
          : `${entry.date > today ? 'Upcoming entry' : 'Entry'} added for ${formatShortDay(entry.date)}`,
    )
  }

  const link = (s: Screen) => {
    const { label, icon: Icon } = NAV[s]
    const active = s === screen
    return (
      <a
        href={`#${s}`}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active ? 'text-ink' : 'text-muted'}`}
      >
        <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? 'text-accent' : ''}`}>
          <Icon className="size-5.5" aria-hidden />
        </span>
        {label}
      </a>
    )
  }

  return (
    <Context value={context}>
      <main className="mx-auto grid max-w-lg grid-cols-1 gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(10rem+env(safe-area-inset-bottom))]">
        {problem && (
          <p role="alert" className="card border-2 border-danger font-medium">
            {problem === 'damaged'
              ? 'Your saved data could not be read, so Estimo started empty. If you have a backup, restore it in Settings.'
              : 'Your browser is not saving data, so changes will be lost when you close Estimo. Free up space or leave private browsing.'}
          </p>
        )}
        {screen === 'today' && <Today />}
        {screen === 'history' && <History />}
        {screen === 'month' && <Month />}
        {screen === 'settings' && <Settings />}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10">
        <div role="status" className="mx-auto max-w-lg px-4 pb-6">
          {toast && (
            <div key={toast.id} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-ink pr-2 pl-4 text-surface">
              <span className="py-2 font-medium">{toast.message}</span>
              {toast.undo && (
                <button
                  type="button"
                  className="min-h-12 rounded-xl px-4 font-bold underline underline-offset-4"
                  onClick={() => {
                    toast.undo?.()
                    setToast(null)
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          )}
        </div>
        <nav aria-label="Main" className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-lg items-center">
            {link('today')}
            {link('history')}
            <button
              type="button"
              aria-label="Add entry"
              className="hero mx-2 grid size-14 shrink-0 place-items-center rounded-full text-on-hero"
              onClick={() => context.addEntry()}
            >
              <Plus className="size-7" />
            </button>
            {link('month')}
            {link('settings')}
          </div>
        </nav>
      </div>

      {form && <EntryForm entry={form.entry} initialType={form.type} onSave={save} onClose={() => setForm(null)} />}
      {summaryMonth && !form && <NewMonth month={summaryMonth} onDone={markMonthSeen} />}
    </Context>
  )
}
