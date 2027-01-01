import { Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useApp } from '../app-context'
import { addDays, isValidDateKey } from '../lib/dates'
import { decimalsOf, parseAmount, toDecimalString } from '../lib/money'
import { CATEGORIES, ENTRY_TYPES, PAID_FROM, TYPE_LABEL, type Entry, type EntryType } from '../lib/types'
import { CategoryIcon, TYPE_ICON, TYPE_TEXT } from './icons'
import { Segmented } from './Segmented'
import { Sheet } from './Sheet'

interface Props {
  entry?: Entry
  initialType?: EntryType
  onSave: (entry: Entry) => void
  onClose: () => void
}

/** The entry added last for this type; its choices are reused so repeat entries need fewer taps. */
function lastEntry(entries: Entry[], type: EntryType): Entry | undefined {
  let latest: Entry | undefined
  for (const e of entries) if (e.type === type && (!latest || e.createdAt > latest.createdAt)) latest = e
  return latest
}

const lastCategory = (entries: Entry[], type: EntryType): string => lastEntry(entries, type)?.category ?? CATEGORIES[type][0]

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function EntryForm({ entry, initialType = 'spent', onSave, onClose }: Props) {
  const { data, today, deleteEntry } = useApp()
  const { currency } = data.settings
  const [type, setType] = useState<EntryType>(entry?.type ?? initialType)
  const [amount, setAmount] = useState(entry ? toDecimalString(entry.amount, currency) : '')
  const [category, setCategory] = useState(entry?.category ?? lastCategory(data.entries, type))
  // An existing Spent entry without a choice stays that way until the user picks one.
  const [paidFrom, setPaidFrom] = useState(entry?.type === 'spent' ? entry.paidFrom : lastEntry(data.entries, 'spent')?.paidFrom)
  const [date, setDate] = useState(entry?.date ?? today)
  const [note, setNote] = useState(entry?.note ?? '')
  const [errors, setErrors] = useState<{ amount?: string; date?: string }>({})
  const amountRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  function changeType(next: EntryType) {
    setType(next)
    setCategory(entry?.type === next ? entry.category : lastCategory(data.entries, next))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const parsed = parseAmount(amount, currency)
    const dateError = isValidDateKey(date) ? undefined : 'Choose a date.'
    setErrors({ amount: parsed.ok ? undefined : parsed.error, date: dateError })
    if (!parsed.ok) return amountRef.current?.focus()
    if (dateError) return dateRef.current?.focus()
    const trimmed = note.trim()
    onSave({
      id: entry?.id ?? newId(),
      type,
      amount: parsed.amount,
      date,
      category,
      createdAt: entry?.createdAt ?? Date.now(),
      ...(trimmed ? { note: trimmed } : {}),
      ...(type === 'spent' && paidFrom ? { paidFrom } : {}),
    })
  }

  return (
    <Sheet title={entry ? 'Edit entry' : 'Add entry'} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="grid grid-cols-1 gap-4 overflow-y-auto px-5 pt-2 pb-4">
          <Segmented
            legend="Type"
            name="type"
            value={type}
            onChange={changeType}
            options={ENTRY_TYPES.map((t) => {
              const Icon = TYPE_ICON[t]
              return {
                value: t,
                label: (
                  <span className="flex flex-col items-center gap-0.5 py-1 min-[23rem]:flex-row min-[23rem]:gap-1.5">
                    <Icon className={`size-4 shrink-0 ${TYPE_TEXT[t]}`} aria-hidden />
                    {TYPE_LABEL[t]}
                  </span>
                ),
              }
            })}
          />

          <div>
            <label htmlFor="amount" className="text-sm font-semibold text-muted">
              Amount in {currency}
            </label>
            <input
              id="amount"
              ref={amountRef}
              data-autofocus
              className="num field mt-1 min-h-16 text-4xl font-medium tracking-tight"
              inputMode={decimalsOf(currency) ? 'decimal' : 'numeric'}
              autoComplete="off"
              placeholder={toDecimalString(0, currency)}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setErrors((x) => ({ ...x, amount: undefined }))
              }}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? 'amount-error' : undefined}
            />
            {errors.amount && (
              <p id="amount-error" role="alert" className="mt-1 font-medium text-danger">
                {errors.amount}
              </p>
            )}
          </div>

          {type === 'spent' && (
            <fieldset>
              <legend className="mb-1 text-sm font-semibold text-muted">Paid from (optional)</legend>
              <div className="grid grid-cols-2 gap-2">
                {PAID_FROM.map((p) => {
                  const Icon = TYPE_ICON[p]
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={p === paidFrom}
                      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${
                        p === paidFrom ? 'bg-accent text-surface' : 'bg-surface text-ink'
                      }`}
                      onClick={() => setPaidFrom(p === paidFrom ? undefined : p)}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {TYPE_LABEL[p]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-muted">Category</legend>
            <div className="grid grid-cols-2 gap-2 min-[25rem]:grid-cols-4">
              {CATEGORIES[type].map((c) => (
                <label
                  key={c}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-1 text-sm font-semibold min-[25rem]:flex-col min-[25rem]:gap-1 min-[25rem]:py-2 ${
                    c === category ? 'bg-accent text-surface' : 'bg-surface text-ink'
                  }`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name="category"
                    checked={c === category}
                    onChange={() => setCategory(c)}
                  />
                  <CategoryIcon name={c} className="size-5" />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4">
            <div className="min-w-0">
              <label htmlFor="date" className="text-sm font-semibold text-muted">
                Date
              </label>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {[
                  { label: 'Yesterday', value: addDays(today, -1) },
                  { label: 'Today', value: today },
                  { label: 'Tomorrow', value: addDays(today, 1) },
                ].map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    aria-pressed={date === d.value}
                    className={`min-h-12 rounded-xl text-sm font-semibold ${date === d.value ? 'bg-accent text-surface' : 'bg-surface text-ink'}`}
                    onClick={() => {
                      setDate(d.value)
                      setErrors((x) => ({ ...x, date: undefined }))
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <input
                id="date"
                ref={dateRef}
                type="date"
                className="field mt-2"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setErrors((x) => ({ ...x, date: undefined }))
                }}
                aria-invalid={!!errors.date}
                aria-describedby="date-help"
              />
              <p id="date-help" role="status" className={`text-sm ${errors.date ? 'font-medium text-danger' : 'text-muted'}`}>
                {errors.date ?? (date > today ? 'Upcoming: not counted until this day.' : 'Or pick any past or future day.')}
              </p>
            </div>
            <div className="min-w-0">
              <label htmlFor="note" className="text-sm font-semibold text-muted">
                Note (optional)
              </label>
              <input
                id="note"
                className="field mt-1"
                autoComplete="off"
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {entry && (
            <button
              type="button"
              className="btn btn-quiet text-danger"
              onClick={() => {
                onClose()
                deleteEntry(entry)
              }}
            >
              <Trash2 className="size-5" aria-hidden />
              Delete
            </button>
          )}
          <button className="btn btn-primary flex-1 text-lg">{entry ? 'Save changes' : `Save ${TYPE_LABEL[type]}`}</button>
        </div>
      </form>
    </Sheet>
  )
}
