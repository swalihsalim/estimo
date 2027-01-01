import { ChartColumn, ChartLine } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../app-context'
import { highestSpendingDay, type DaySpending, type DayTotals } from '../lib/calc'
import { dayOf, formatShortDay } from '../lib/dates'
import { decimalsOf, formatAxis } from '../lib/money'
import { ENTRY_TYPES, TYPE_LABEL, type EntryType, type MonthKey } from '../lib/types'
import { Segmented } from './Segmented'

type View = 'bars' | 'lines'

/** Written out in full so Tailwind can find the class names. */
const STROKE: Record<EntryType, string> = { spent: 'stroke-spent', made: 'stroke-made', allowance: 'stroke-allowance' }
const FILL: Record<EntryType, string> = { spent: 'bg-spent', made: 'bg-made', allowance: 'bg-allowance' }
/** Spent is drawn last so it stays visible where lines meet. */
const DRAW_ORDER: EntryType[] = ['allowance', 'made', 'spent']

/** The next round number (1, 2 or 5 times a power of ten) at or above the value. */
function niceMax(amount: number, unit: number): number {
  const value = amount / unit
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 5, 10].find((s) => s * power >= value) ?? 10
  return step * power * unit
}

interface Props {
  days: DaySpending[]
  /** One item per day up to today, for the line graph. */
  totals: DayTotals[]
}

export function DailyChart({ month, ...props }: Props & { month: MonthKey }) {
  const [view, setView] = useState<View>('bars')
  return (
    <>
      <h2 className="mb-2 text-lg font-bold">{view === 'bars' ? 'Daily spending' : 'Spent, made and allowance by day'}</h2>
      <div className="mb-3">
        <Segmented
          legend="Chart type"
          name="chart-type"
          value={view}
          onChange={setView}
          options={[
            { value: 'bars', label: <><ChartColumn className="size-4 shrink-0" aria-hidden />Bars</> },
            { value: 'lines', label: <><ChartLine className="size-4 shrink-0" aria-hidden />Lines</> },
          ]}
        />
      </div>
      <Plot key={`${month} ${view}`} view={view} {...props} />
    </>
  )
}

function Plot({ view, days, totals }: Props & { view: View }) {
  const { data, money } = useApp()
  const { currency } = data.settings
  const highest = highestSpendingDay(days)
  const [picked, setPicked] = useState<number | null>(null)
  if (!highest) return null

  const lines = view === 'lines'
  const top = lines ? Math.max(...totals.flatMap((d) => ENTRY_TYPES.map((t) => d[t]))) : highest.amount
  const max = niceMax(top, 10 ** decimalsOf(currency))
  const last = (lines ? totals.length : days.length) - 1
  const columns: EntryType[] = lines ? ENTRY_TYPES : ['spent']
  const fromTop = (amount: number) => 100 - (amount / max) * 100
  const active = picked ?? dayOf(highest.date) - 1
  const shown = days[active]
  const shownText = lines
    ? ENTRY_TYPES.map((t) => `${TYPE_LABEL[t]} ${money(totals[active][t])}`).join(', ')
    : money(shown.amount)

  function pickAt(clientX: number, el: HTMLElement) {
    const box = el.getBoundingClientRect()
    const i = Math.floor(((clientX - box.left) / box.width) * days.length)
    setPicked(Math.min(last, Math.max(0, i)))
  }

  return (
    <div>
      <p className="num flex items-baseline justify-between gap-3">
        <span className="text-muted">{formatShortDay(shown.date)}</span>
        {!lines && <span className="text-xl font-semibold">{money(shown.amount)}</span>}
      </p>
      {lines && (
        <dl className="num mt-1">
          {ENTRY_TYPES.map((t) => (
            <div key={t} className="flex items-center gap-2">
              <span className={`h-0.5 w-4 shrink-0 rounded-full ${FILL[t]}`} aria-hidden />
              <dt className="text-sm text-muted">{TYPE_LABEL[t]}</dt>
              <dd className="ml-auto font-semibold">{money(totals[active][t])}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-3 flex gap-2">
        <div
          role="slider"
          tabIndex={0}
          aria-label={lines ? 'Spent, made and allowance per day' : 'Spending per day'}
          aria-valuemin={1}
          aria-valuemax={last + 1}
          aria-valuenow={active + 1}
          aria-valuetext={`${formatShortDay(shown.date)}, ${shownText}`}
          className="relative h-36 min-w-0 flex-1 touch-pan-y rounded-sm"
          onPointerMove={(e) => pickAt(e.clientX, e.currentTarget)}
          onPointerDown={(e) => pickAt(e.clientX, e.currentTarget)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={(e) => {
            const next = {
              ArrowLeft: active - 1,
              ArrowDown: active - 1,
              ArrowRight: active + 1,
              ArrowUp: active + 1,
              Home: 0,
              End: last,
            }[e.key]
            if (next === undefined) return
            e.preventDefault()
            setPicked(Math.min(last, Math.max(0, next)))
          }}
        >
          <div className="absolute inset-x-0 top-0 border-t border-line" />
          <div className="absolute inset-x-0 top-1/2 border-t border-line" />
          <div className="absolute inset-x-0 bottom-0 border-t border-edge" />
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <div key={d.date} className={`flex h-full min-w-0 flex-1 items-end justify-center px-px ${i === active ? 'bg-sunken' : ''}`}>
                {!lines && d.amount > 0 && (
                  <div
                    className="w-full max-w-6 rounded-t-sm bg-spent"
                    style={{ height: `max(2px, ${(d.amount / max) * 100}%)` }}
                  />
                )}
              </div>
            ))}
          </div>
          {lines && (
            <>
              <svg
                className="absolute inset-0 size-full overflow-visible"
                viewBox={`0 0 ${days.length} 100`}
                preserveAspectRatio="none"
                aria-hidden
              >
                {DRAW_ORDER.map((t) => (
                  <polyline
                    key={t}
                    className={`fill-none stroke-2 ${STROKE[t]}`}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    points={totals.map((d, i) => `${i + 0.5},${fromTop(d[t])}`).join(' ')}
                  />
                ))}
              </svg>
              {DRAW_ORDER.map((t) => (
                <span
                  key={t}
                  className={`absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface ${FILL[t]}`}
                  style={{ left: `${((active + 0.5) / days.length) * 100}%`, top: `${fromTop(totals[active][t])}%` }}
                  aria-hidden
                />
              ))}
            </>
          )}
        </div>
        <div className="num relative w-12 text-xs text-muted" aria-hidden>
          <span className="absolute top-0 -translate-y-1/2">{formatAxis(max, currency)}</span>
          <span className="absolute top-1/2 -translate-y-1/2">{formatAxis(max / 2, currency)}</span>
          <span className="absolute bottom-0 translate-y-1/2">0</span>
        </div>
      </div>
      <div className="num mt-1 mr-14 flex text-xs text-muted" aria-hidden>
        {days.map((d, i) => (
          <span key={d.date} className="flex min-w-0 flex-1 justify-center">
            {i % 7 === 0 && i + 1}
          </span>
        ))}
      </div>
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-muted">Show as a table</summary>
        <div className="overflow-x-auto">
          <table className={`num w-full ${lines ? 'text-sm' : ''}`}>
            <thead className="text-left text-sm text-muted">
              <tr>
                <th className="py-1 font-semibold">Day</th>
                {columns.map((t) => (
                  <th key={t} className="pl-2 text-right font-semibold">
                    {TYPE_LABEL[t]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {totals
                .filter((d) => columns.some((t) => d[t] > 0))
                .map((d) => (
                  <tr key={d.date} className="border-t border-line">
                    <td className="py-1.5 whitespace-nowrap">{formatShortDay(d.date)}</td>
                    {columns.map((t) => (
                      <td key={t} className="pl-2 text-right whitespace-nowrap">
                        {money(d[t])}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
