import { useApp } from '../app-context'
import { monthTotals } from '../lib/calc'
import { addMonths, formatMonthName } from '../lib/dates'
import type { MonthKey } from '../lib/types'
import { setCarryOver } from './CarryOver'
import { MonthReport } from './MonthReport'
import { Sheet } from './Sheet'

/** Greets the user with last month's final summary the first time they open the app in a new month. */
export function NewMonth({ month, onDone }: { month: MonthKey; onDone: () => void }) {
  const { data, today, money } = useApp()
  const next = addMonths(month, 1)
  const { balance } = monthTotals(data, month, today)
  const undecided = balance !== 0 && data.carryOver[next] === undefined

  const choose = (choice: boolean) => {
    setCarryOver(next, choice)
    onDone()
  }

  return (
    <Sheet title={`${formatMonthName(month)} is complete`} onClose={onDone}>
      <div className="grid min-h-0 grid-cols-1 gap-4 overflow-y-auto px-4 pt-2 pb-4" tabIndex={0} role="region" aria-label="Summary">
        <MonthReport month={month} />
      </div>
      <div className="border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {undecided ? (
          <>
            <p className="mb-2 font-medium">
              Carry {balance < 0 ? 'the ' : ''}
              {money(Math.abs(balance))} {balance < 0 ? 'you were over ' : ''}into {formatMonthName(next)}?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-primary" onClick={() => choose(true)}>
                Carry over
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => choose(false)}>
                Start at zero
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="btn btn-primary w-full" onClick={onDone}>
            Start {formatMonthName(next)}
          </button>
        )}
      </div>
    </Sheet>
  )
}
