import { Redo2, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { useApp } from '../app-context'
import type { MonthTotals } from '../lib/calc'
import { TypeBadge } from './icons'

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 py-2">
      {icon}
      <dt className="font-medium">{label}</dt>
      <dd className="num ml-auto text-xl font-semibold">{value}</dd>
    </div>
  )
}

const plainBadge = 'grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-ink'

/** Month totals written as a sum, so it is clear how the balance comes about. */
export function Ledger({ totals }: { totals: MonthTotals }) {
  const { money } = useApp()
  const { spent, made, allowance, carriedOver, balance } = totals
  return (
    <dl>
      <Row icon={<TypeBadge type="spent" />} label="Spent" value={(spent ? '−' : '') + money(spent)} />
      <Row icon={<TypeBadge type="made" />} label="Made" value={(made ? '+' : '') + money(made)} />
      <Row icon={<TypeBadge type="allowance" />} label="Allowance" value={(allowance ? '+' : '') + money(allowance)} />
      {carriedOver !== 0 && (
        <Row
          icon={
            <span className={plainBadge}>
              <Redo2 className="size-4.5" aria-hidden />
            </span>
          }
          label="Carried over"
          value={(carriedOver > 0 ? '+' : '−') + money(Math.abs(carriedOver))}
        />
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 border-t border-line pt-3">
        <span className={plainBadge}>
          <Scale className="size-4.5" aria-hidden />
        </span>
        <dt className="font-bold">Balance</dt>
        <dd className="num ml-auto text-2xl font-semibold tracking-tight">{(balance < 0 ? '−' : '') + money(Math.abs(balance))}</dd>
      </div>
    </dl>
  )
}
