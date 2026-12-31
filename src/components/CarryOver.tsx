import { useApp } from '../app-context'
import { monthTotals } from '../lib/calc'
import { addMonths, formatMonthName } from '../lib/dates'
import { update } from '../lib/store'
import type { MonthKey } from '../lib/types'

export const setCarryOver = (month: MonthKey, choice: boolean) =>
  update((d) => ({ ...d, carryOver: { ...d.carryOver, [month]: choice } }))

/** Previous month's balance and the choice to bring it into `month`. */
export function CarryOver({ month, onlyIfUndecided }: { month: MonthKey; onlyIfUndecided?: boolean }) {
  const { data, today, money } = useApp()
  const previous = addMonths(month, -1)
  const { balance } = monthTotals(data, previous, today)
  const choice = data.carryOver[month]
  if (balance === 0 || (onlyIfUndecided && choice !== undefined)) return null

  const name = formatMonthName(previous)
  const option = (value: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={choice === value}
      className={`btn ${choice === value || (choice === undefined && value) ? 'btn-primary' : 'btn-quiet'}`}
      onClick={() => setCarryOver(month, value)}
    >
      {label}
    </button>
  )
  return (
    <section className="card grid gap-3">
      <div>
        <h2 className="font-bold">
          {name} ended {money(Math.abs(balance))} {balance > 0 ? 'ahead' : 'over'}
        </h2>
        <p className="text-muted">
          {choice === undefined
            ? `Carry it over into ${formatMonthName(month)}?`
            : choice
              ? `Carried over into ${formatMonthName(month)}.`
              : `Not carried over into ${formatMonthName(month)}.`}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {option(true, 'Carry over')}
        {option(false, 'Start at zero')}
      </div>
    </section>
  )
}
