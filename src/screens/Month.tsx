import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../app-context'
import { CarryOver } from '../components/CarryOver'
import { MonthReport } from '../components/MonthReport'
import { firstMonth, monthHasActivity } from '../lib/calc'
import { addMonths, formatMonth, formatMonthName, monthOf } from '../lib/dates'
import type { MonthKey } from '../lib/types'

export function Month() {
  const { data, today, addEntry } = useApp()
  const current = monthOf(today)
  const first = firstMonth(data.entries, today)
  const [chosen, setChosen] = useState<MonthKey | null>(null)
  const month = chosen && chosen >= first && chosen <= current ? chosen : current

  const months: MonthKey[] = []
  for (let m = current; m >= first; m = addMonths(m, -1)) months.push(m)

  return (
    <>
      <h1 className="sr-only">Month summary</h1>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="icon-btn"
          aria-label="Previous month"
          disabled={month <= first}
          onClick={() => setChosen(addMonths(month, -1))}
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Month"
          className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent text-center text-xl font-semibold tracking-tight text-ink [text-align-last:center]"
          value={month}
          onChange={(e) => setChosen(e.target.value)}
        >
          {months.map((m) => (
            <option key={m} value={m} className="bg-surface">
              {formatMonth(m)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="icon-btn"
          aria-label="Next month"
          disabled={month >= current}
          onClick={() => setChosen(addMonths(month, 1))}
        >
          <ChevronRight />
        </button>
      </div>

      <CarryOver month={month} />
      {monthHasActivity(data, month, today) ? (
        <MonthReport month={month} />
      ) : (
        <section className="card grid gap-3">
          <p>Nothing recorded in {formatMonthName(month)} yet. Your totals and charts will appear here.</p>
          <button type="button" className="btn btn-primary" onClick={() => addEntry()}>
            Add entry
          </button>
        </section>
      )}
    </>
  )
}
