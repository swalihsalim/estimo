import { Trash2 } from 'lucide-react'
import { useApp } from '../app-context'
import { isUpcoming } from '../lib/calc'
import { TYPE_LABEL, type Entry } from '../lib/types'
import { TypeBadge } from './icons'

export function EntryRow({ entry, onDelete }: { entry: Entry; onDelete?: (entry: Entry) => void }) {
  const { money, today, editEntry } = useApp()
  return (
    <li className="flex items-center">
      <button
        type="button"
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-xl py-2 text-left"
        onClick={() => editEntry(entry)}
      >
        <TypeBadge type={entry.type} />
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <span className="min-w-0 flex-[1_1_4rem]">
            <span className="block font-semibold">
              {entry.category}
              {isUpcoming(entry, today) && (
                <span className="ml-2 rounded-md bg-sunken px-1.5 py-0.5 text-xs font-semibold text-muted">Upcoming</span>
              )}
            </span>
            <span className="block truncate text-sm text-muted">
              {TYPE_LABEL[entry.type]}
              {entry.paidFrom && ` from ${TYPE_LABEL[entry.paidFrom]}`}
              {entry.note && `, ${entry.note}`}
            </span>
          </span>
          <span className="num ml-auto text-lg font-semibold">
            {entry.type === 'spent' ? '−' : '+'}
            {money(entry.amount)}
          </span>
        </span>
        <span className="sr-only">, edit</span>
      </button>
      {onDelete && (
        <button
          type="button"
          className="icon-btn -mr-2"
          aria-label={`Delete ${entry.category}, ${money(entry.amount)}`}
          onClick={() => onDelete(entry)}
        >
          <Trash2 className="size-5" />
        </button>
      )}
    </li>
  )
}
