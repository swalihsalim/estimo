import { Plus } from 'lucide-react'
import { useApp } from '../app-context'
import { CarryOver } from '../components/CarryOver'
import { EntryRow } from '../components/EntryRow'
import { TypeBadge } from '../components/icons'
import { Ledger } from '../components/Ledger'
import { MoneyLeft } from '../components/MoneyLeft'
import { groupByDay, monthTotals, todayBudget } from '../lib/calc'
import { formatDay, formatMonthName, monthOf } from '../lib/dates'
import { TYPE_LABEL, type EntryType } from '../lib/types'

function Hero() {
  const { data, today, money } = useApp()
  const { savingsGoal } = data.settings
  const { budget, spentToday, leftToday, overMonth, daysLeft } = todayBudget(data, savingsGoal, today)
  const { moneyIn } = monthTotals(data, monthOf(today), today)
  const spent = money(spentToday)
  const days = daysLeft === 1 ? 'last day of the month' : `${daysLeft} days left this month`

  let message: string
  if (overMonth > 0) {
    message = `You are ${money(overMonth)} over for the month${savingsGoal ? `, after setting aside ${money(savingsGoal)} for savings` : ''}.`
  } else if (leftToday < 0) message = `You are ${money(-leftToday)} over today's budget of ${money(budget)}.`
  else if (moneyIn === 0) message = 'Add money you made or were given to get a daily budget.'
  else message = `of ${money(budget)} for today, ${days}`

  return (
    <section className="hero rounded-3xl p-6 text-on-hero">
      <h2 className="font-medium text-hero-muted">Money spent today</h2>
      <div className="@container">
        <p
          className="num mt-1 leading-tight font-medium tracking-[-0.04em] whitespace-nowrap"
          style={{ fontSize: `min(4rem, ${165 / spent.length}cqw)` }}
        >
          {spent}
        </p>
      </div>
      {budget > 0 && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden>
          <div className="h-full rounded-full bg-on-hero" style={{ width: `${Math.min(100, (spentToday / budget) * 100)}%` }} />
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-medium text-hero-muted">Money left</h2>
        <p className="num text-3xl font-medium tracking-tight">{money(Math.max(0, leftToday))}</p>
      </div>
      <p className={`mt-1 text-pretty ${leftToday < 0 || overMonth > 0 ? 'font-semibold' : 'text-hero-muted'}`}>{message}</p>
    </section>
  )
}

function FirstUse() {
  const { addEntry } = useApp()
  const button = (type: EntryType, label: string) => (
    <button type="button" className="flex min-h-16 w-full items-center gap-3 text-left" onClick={() => addEntry(type)}>
      <TypeBadge type={type} />
      <span className="flex-1">
        <span className="block font-semibold">{TYPE_LABEL[type]}</span>
        <span className="block text-sm text-muted">{label}</span>
      </span>
      <Plus className="size-5 text-muted" aria-hidden />
    </button>
  )
  return (
    <section className="card grid gap-3">
      <div>
        <h2 className="text-lg font-bold">Start with the money you have</h2>
        <p className="text-muted">Estimo spreads it over the rest of the month. You can change the currency in Settings first.</p>
      </div>
      <div className="divide-y divide-line">
        {button('made', 'Money you earned')}
        {button('allowance', 'Money given to you')}
        {button('spent', 'Money going out')}
      </div>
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
        <p className="mb-1 font-semibold tracking-tight text-accent">Estimo</p>
        <h1 className="text-2xl font-semibold">{formatDay(today)}</h1>
      </header>
      <Hero />
      {data.entries.length === 0 ? (
        <FirstUse />
      ) : (
        <>
          <CarryOver month={month} onlyIfUndecided />
          <MoneyLeft month={month} />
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
