import { Plus } from 'lucide-react'
import { useApp } from '../app-context'
import { CarryOver } from '../components/CarryOver'
import { EntryRow } from '../components/EntryRow'
import { TYPE_BG, TYPE_ICON } from '../components/icons'
import { Ledger } from '../components/Ledger'
import { groupByDay, monthTotals, todayBudget } from '../lib/calc'
import { formatDay, formatMonthName, monthOf } from '../lib/dates'
import { TYPE_LABEL, type EntryType } from '../lib/types'

function Hero() {
  const { data, today, money } = useApp()
  const { savingsGoal } = data.settings
  const { budget, spentToday, leftToday, overMonth, daysLeft } = todayBudget(data, savingsGoal, today)
  const { moneyIn } = monthTotals(data, monthOf(today), today)
  const figure = money(Math.max(0, leftToday))
  const days = daysLeft === 1 ? 'last day of the month' : `${daysLeft} days left this month`

  let message: string
  if (overMonth > 0) {
    message = `You are ${money(overMonth)} over for the month${savingsGoal ? `, after setting aside ${money(savingsGoal)} for savings` : ''}.`
  } else if (leftToday < 0) message = `You are ${money(-leftToday)} over today's budget of ${money(budget)}.`
  else if (moneyIn === 0) message = 'Add money you made or were given to get a daily budget.'
  else message = `of ${money(budget)} for today, ${days}`

  return (
    <section className="rounded-3xl bg-hero p-5 text-white">
      <h2 className="font-semibold text-hero-muted">Left today</h2>
      <div className="@container">
        <p
          className="num leading-tight font-bold tracking-tight whitespace-nowrap"
          style={{ fontSize: `min(4rem, ${165 / figure.length}cqw)` }}
        >
          {figure}
        </p>
      </div>
      <p className={leftToday < 0 || overMonth > 0 ? 'font-semibold' : 'text-hero-muted'}>{message}</p>
      {budget > 0 && (
        <div className="mt-4" aria-hidden>
          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (spentToday / budget) * 100)}%` }} />
          </div>
        </div>
      )}
      {spentToday > 0 && <p className="num mt-2 text-sm text-hero-muted">{money(spentToday)} spent today</p>}
    </section>
  )
}

function FirstUse() {
  const { addEntry } = useApp()
  const button = (type: EntryType, label: string) => {
    const Icon = TYPE_ICON[type]
    return (
      <button type="button" className={`btn justify-start text-on-type ${TYPE_BG[type]}`} onClick={() => addEntry(type)}>
        <Icon className="size-5" aria-hidden />
        {TYPE_LABEL[type]}
        <span className="font-normal">{label}</span>
      </button>
    )
  }
  return (
    <section className="card grid gap-3">
      <div>
        <h2 className="text-lg font-bold">Start with the money you have</h2>
        <p className="text-muted">
          Estimo spreads it over the rest of the month. You can change the currency in Settings first.
        </p>
      </div>
      {button('made', 'money you earned')}
      {button('allowance', 'money you were given')}
      {button('spent', 'money going out')}
    </section>
  )
}

export function Today() {
  const { data, today, addEntry } = useApp()
  const month = monthOf(today)
  const entries = groupByDay(data.entries.filter((e) => e.date === today))[0]?.entries ?? []

  return (
    <>
      <header className="px-1">
        <p className="text-sm font-semibold text-muted">Estimo</p>
        <h1 className="text-2xl font-bold">{formatDay(today)}</h1>
      </header>
      <Hero />
      {data.entries.length === 0 ? (
        <FirstUse />
      ) : (
        <>
          <CarryOver month={month} onlyIfUndecided />
          <section className="card">
            <h2 className="mb-1 text-lg font-bold">Today's entries</h2>
            {entries.length ? (
              <ul className="divide-y divide-line">
                {entries.map((e) => (
                  <EntryRow key={e.id} entry={e} />
                ))}
              </ul>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted">Nothing added yet today.</p>
                <button type="button" className="btn btn-quiet" onClick={() => addEntry()}>
                  <Plus className="size-5" aria-hidden />
                  Add entry
                </button>
              </div>
            )}
          </section>
          <section className="card">
            <h2 className="mb-1 text-lg font-bold">{formatMonthName(month)} so far</h2>
            <Ledger totals={monthTotals(data, month, today)} />
          </section>
        </>
      )}
    </>
  )
}
