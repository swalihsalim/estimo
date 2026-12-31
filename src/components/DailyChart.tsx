import { useState } from 'react'
import { useApp } from '../app-context'
import { highestSpendingDay, type DaySpending } from '../lib/calc'
import { dayOf, formatShortDay } from '../lib/dates'
import { decimalsOf, formatAxis } from '../lib/money'

/** The next round number (1, 2 or 5 times a power of ten) at or above the value. */
function niceMax(amount: number, unit: number): number {
  const value = amount / unit
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 5, 10].find((s) => s * power >= value) ?? 10
  return step * power * unit
}

export function DailyChart({ days }: { days: DaySpending[] }) {
  const { data, money } = useApp()
  const { currency } = data.settings
  const highest = highestSpendingDay(days)
  const [picked, setPicked] = useState<number | null>(null)
  if (!highest) return null

  const max = niceMax(highest.amount, 10 ** decimalsOf(currency))
  const active = picked ?? dayOf(highest.date) - 1
  const shown = days[active]

  function pickAt(clientX: number, el: HTMLElement) {
    const box = el.getBoundingClientRect()
    const i = Math.floor(((clientX - box.left) / box.width) * days.length)
    setPicked(Math.min(days.length - 1, Math.max(0, i)))
  }

  return (
    <div>
      <p className="num flex items-baseline justify-between gap-3">
        <span className="text-muted">{formatShortDay(shown.date)}</span>
        <span className="text-xl font-semibold">{money(shown.amount)}</span>
      </p>
      <div className="mt-3 flex gap-2">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Spending per day"
          aria-valuemin={1}
          aria-valuemax={days.length}
          aria-valuenow={active + 1}
          aria-valuetext={`${formatShortDay(shown.date)}, ${money(shown.amount)}`}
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
              End: days.length - 1,
            }[e.key]
            if (next === undefined) return
            e.preventDefault()
            setPicked(Math.min(days.length - 1, Math.max(0, next)))
          }}
        >
          <div className="absolute inset-x-0 top-0 border-t border-line" />
          <div className="absolute inset-x-0 top-1/2 border-t border-line" />
          <div className="absolute inset-x-0 bottom-0 border-t border-edge" />
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <div key={d.date} className={`flex h-full min-w-0 flex-1 items-end justify-center px-px ${i === active ? 'bg-sunken' : ''}`}>
                {d.amount > 0 && (
                  <div
                    className="w-full max-w-6 rounded-t-sm bg-spent"
                    style={{ height: `max(2px, ${(d.amount / max) * 100}%)` }}
                  />
                )}
              </div>
            ))}
          </div>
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
        <table className="num w-full">
          <thead className="text-left text-sm text-muted">
            <tr>
              <th className="py-1 font-semibold">Day</th>
              <th className="text-right font-semibold">Spent</th>
            </tr>
          </thead>
          <tbody>
            {days
              .filter((d) => d.amount > 0)
              .map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="py-1.5">{formatShortDay(d.date)}</td>
                  <td className="text-right">{money(d.amount)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
