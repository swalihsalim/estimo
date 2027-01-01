import { useApp } from '../app-context'
import {
  countedEntries,
  dailySpending,
  highestSpendingDay,
  monthHasActivity,
  monthTotals,
  spendingByCategory,
} from '../lib/calc'
import { addMonths, formatDay, formatMonthName, monthOf } from '../lib/dates'
import type { MonthKey } from '../lib/types'
import { DailyChart } from './DailyChart'
import { CategoryIcon } from './icons'
import { Ledger } from './Ledger'
import { MoneyLeft } from './MoneyLeft'

function Comparison({ month }: { month: MonthKey }) {
  const { data, today, money } = useApp()
  const previous = addMonths(month, -1)
  const name = formatMonthName(previous)
  const now = monthTotals(data, month, today)
  const before = monthTotals(data, previous, today)

  return (
    <section className="card">
      <h2 className="text-lg font-bold">Compared with {name}</h2>
      {monthHasActivity(data, previous, today) ? (
        <>
          {month === monthOf(today) && <p className="text-sm text-muted">So far this month, against all of {name}.</p>}
          <dl className="mt-1 divide-y divide-line">
            {(
              [
                ['Spent', now.spent, before.spent],
                ['Made', now.made, before.made],
                ['Allowance', now.allowance, before.allowance],
                ['Balance', now.balance, before.balance],
              ] as const
            ).map(([label, a, b]) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                <dt className="font-medium">{label}</dt>
                <dd className="num ml-auto text-right">
                  <span className="block font-semibold">
                    {a === b ? 'Same' : `${money(Math.abs(a - b))} ${a > b ? 'more' : 'less'}`}
                  </span>
                  <span className="block text-sm text-muted">
                    {money(a)}, was {money(b)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-muted">Nothing was recorded in {name}.</p>
      )}
    </section>
  )
}

export function MonthReport({ month }: { month: MonthKey }) {
  const { data, today, money } = useApp()
  const totals = monthTotals(data, month, today)
  const counted = countedEntries(data.entries, month, today)
  const categories = spendingByCategory(counted)
  const days = dailySpending(counted, month)
  const highest = highestSpendingDay(days)

  return (
    <>
      <section className="card">
        <h2 className="mb-1 text-lg font-bold">Totals</h2>
        <Ledger totals={totals} />
      </section>
      <MoneyLeft month={month} />

      {highest ? (
        <>
          <section className="card">
            <h2 className="mb-2 text-lg font-bold">Spending by category</h2>
            <ul className="grid gap-3">
              {categories.map((c) => (
                <li key={c.category}>
                  <div className="flex flex-wrap items-center gap-x-2">
                    <CategoryIcon name={c.category} className="size-5 text-muted" />
                    <span className="font-medium">{c.category}</span>
                    <span className="num ml-auto font-semibold">{money(c.amount)}</span>
                  </div>
                  <div
                    className="mt-1 h-2 min-w-1 rounded-r-sm bg-spent"
                    style={{ width: `${(c.amount / categories[0].amount) * 100}%` }}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h2 className="mb-2 text-lg font-bold">Daily spending</h2>
            <DailyChart key={month} days={days} />
          </section>

          <section className="card flex flex-wrap items-baseline justify-between gap-x-4">
            <div>
              <h2 className="text-lg font-bold">Highest-spending day</h2>
              <p className="text-muted">{formatDay(highest.date)}</p>
            </div>
            <p className="num ml-auto text-2xl font-semibold tracking-tight">{money(highest.amount)}</p>
          </section>
        </>
      ) : (
        <section className="card">
          <p className="text-muted">No spending in {formatMonthName(month)}. Charts appear once you add some.</p>
        </section>
      )}

      <Comparison month={month} />
    </>
  )
}
