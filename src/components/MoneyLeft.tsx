import { useApp } from '../app-context'
import { moneyLeft } from '../lib/calc'
import { addMonths, formatMonthName } from '../lib/dates'
import { PAID_FROM, TYPE_LABEL, type MonthKey } from '../lib/types'
import { TypeBadge } from './icons'

/** What remains of Allowance and Made, kept apart. */
export function MoneyLeft({ month }: { month: MonthKey }) {
  const { data, today, money } = useApp()
  const left = moneyLeft(data, month, today)
  return (
    <section className="card">
      <h2 className="mb-1 text-lg font-bold">Left from each</h2>
      <dl>
        {PAID_FROM.map((p) => (
          <div key={p} className="flex flex-wrap items-center gap-x-3 py-2">
            <TypeBadge type={p} />
            <dt className="font-medium">{TYPE_LABEL[p]} left</dt>
            <dd className={`num ml-auto text-xl font-semibold ${left[p] < 0 ? 'text-danger' : ''}`}>
              {(left[p] < 0 ? '−' : '') + money(Math.abs(left[p]))}
            </dd>
          </div>
        ))}
      </dl>
      {data.carryOver[month] && (
        <p className="mt-1 text-sm text-muted">Includes money carried over from {formatMonthName(addMonths(month, -1))}.</p>
      )}
      {left.unassigned > 0 && (
        <p className="mt-1 text-sm text-pretty text-muted">
          {money(left.unassigned)} of spending isn't taken off either one. Open those entries and choose Paid from to include it.
        </p>
      )}
    </section>
  )
}
