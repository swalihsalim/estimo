import { useState } from 'react'
import { useApp } from '../app-context'
import { EntryRow } from '../components/EntryRow'
import { filterEntries, groupByDay, type Filter } from '../lib/calc'
import { formatDay } from '../lib/dates'
import { CATEGORIES, ENTRY_TYPES, TYPE_LABEL, type EntryType } from '../lib/types'

const ALL: Filter = { type: 'all', category: null }

export function History() {
  const { data, today, money, addEntry, deleteEntry } = useApp()
  const [filter, setFilter] = useState<Filter>(ALL)
  const groups = groupByDay(filterEntries(data.entries, filter))
  const types = filter.type === 'all' ? ENTRY_TYPES : [filter.type]

  return (
    <>
      <h1 className="px-1 text-2xl font-semibold">History</h1>

      {data.entries.length === 0 ? (
        <section className="card grid gap-3">
          <p>Everything you add shows up here, grouped by day.</p>
          <button type="button" className="btn btn-primary" onClick={() => addEntry()}>
            Add your first entry
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold text-muted">
            Type
            <select
              className="field mt-1"
              value={filter.type}
              onChange={(e) => setFilter({ type: e.target.value as Filter['type'], category: null })}
            >
              <option value="all">All types</option>
              {ENTRY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-muted">
            Category
            <select
              className="field mt-1"
              value={filter.category ? `${filter.category.type}:${filter.category.name}` : ''}
              onChange={(e) => {
                const [type, name] = e.target.value.split(':')
                setFilter({ ...filter, category: name ? { type: type as EntryType, name } : null })
              }}
            >
              <option value="">All categories</option>
              {types.map((t) => (
                <optgroup key={t} label={TYPE_LABEL[t]}>
                  {CATEGORIES[t].map((c) => (
                    <option key={c} value={`${t}:${c}`}>
                      {c}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
      )}

      {data.entries.length > 0 && groups.length === 0 && (
        <section className="card grid gap-3">
          <p>No entries match these filters.</p>
          <button type="button" className="btn btn-quiet" onClick={() => setFilter(ALL)}>
            Clear filters
          </button>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.date} className="card">
          <header className="border-b border-line pb-2">
            <h2 className="font-bold">
              {g.date === today ? 'Today, ' : ''}
              {formatDay(g.date)}
              {g.date.slice(0, 4) !== today.slice(0, 4) && `, ${g.date.slice(0, 4)}`}
            </h2>
            <p className="num flex flex-wrap gap-x-4 text-sm text-muted">
              {ENTRY_TYPES.filter((t) => g.totals[t] > 0).map((t) => (
                <span key={t}>
                  {TYPE_LABEL[t]} {money(g.totals[t])}
                </span>
              ))}
              {g.date > today && <span>Upcoming, not counted yet</span>}
            </p>
          </header>
          <ul className="divide-y divide-line">
            {g.entries.map((e) => (
              <EntryRow key={e.id} entry={e} onDelete={deleteEntry} />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
