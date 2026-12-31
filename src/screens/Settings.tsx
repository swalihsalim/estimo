import { Download, FileJson, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useApp } from '../app-context'
import { Segmented } from '../components/Segmented'
import { Confirm } from '../components/Sheet'
import { changeCurrency, parseBackup, toBackup, toCsv } from '../lib/backup'
import { monthOf } from '../lib/dates'
import { CURRENCIES, decimalsOf, parseAmount, toDecimalString } from '../lib/money'
import { clearAll, replaceAll, update } from '../lib/store'
import { emptyData, type AppData, type Theme } from '../lib/types'

function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function GoalForm() {
  const { data, notify } = useApp()
  const { currency, savingsGoal } = data.settings
  const [text, setText] = useState(savingsGoal ? toDecimalString(savingsGoal, currency) : '')
  const [error, setError] = useState('')

  function save(e: FormEvent) {
    e.preventDefault()
    const parsed = parseAmount(text.trim() || '0', currency, { allowZero: true })
    if (!parsed.ok) return setError(parsed.error)
    setError('')
    update((d) => ({ ...d, settings: { ...d.settings, savingsGoal: parsed.amount } }))
    notify(parsed.amount ? 'Savings goal saved' : 'Savings goal removed')
  }

  return (
    <form noValidate onSubmit={save}>
      <label htmlFor="goal" className="font-bold">
        Monthly savings goal
      </label>
      <p id="goal-help" className="text-sm text-muted">
        Set aside before your daily budget is worked out.
      </p>
      <div className="mt-2 flex gap-2">
        <input
          id="goal"
          className="num field"
          inputMode={decimalsOf(currency) ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder={toDecimalString(0, currency)}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
          }}
          aria-invalid={!!error}
          aria-describedby={error ? 'goal-error' : 'goal-help'}
        />
        <button className="btn btn-quiet">Save</button>
      </div>
      {error && (
        <p id="goal-error" role="alert" className="mt-1 font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  )
}

type Pending = { kind: 'clear' } | { kind: 'currency'; currency: string } | { kind: 'restore'; data: AppData }

export function Settings() {
  const { data, today, notify } = useApp()
  const { currency, theme, savingsGoal } = data.settings
  const [pending, setPending] = useState<Pending | null>(null)
  const [restoreError, setRestoreError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function applyCurrency(next: string) {
    update((d) => changeCurrency(d, next))
    notify(`Currency set to ${next}`)
  }

  async function readFile(file: File) {
    const restored = parseBackup(await file.text().catch(() => ''))
    setRestoreError(restored ? '' : 'That file is not a valid Estimo backup. Nothing was changed.')
    if (restored) setPending({ kind: 'restore', data: restored })
  }

  const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`

  return (
    <>
      <h1 className="px-1 text-2xl font-semibold">Settings</h1>

      <section className="card grid gap-5">
        <label className="font-bold">
          Currency
          <select
            className="field mt-2 font-normal"
            value={currency}
            onChange={(e) =>
              data.entries.length || savingsGoal
                ? setPending({ kind: 'currency', currency: e.target.value })
                : applyCurrency(e.target.value)
            }
          >
            {Object.entries(CURRENCIES).map(([code, c]) => (
              <option key={code} value={code}>
                {code}, {c.name}
              </option>
            ))}
          </select>
        </label>
        <GoalForm key={`${currency}-${savingsGoal}`} />
        <div>
          <p className="mb-2 font-bold">Dark mode</p>
          <Segmented<Theme>
            legend="Dark mode"
            name="theme"
            value={theme}
            onChange={(t) => update((d) => ({ ...d, settings: { ...d.settings, theme: t } }))}
            options={[
              { value: 'system', label: 'Automatic' },
              { value: 'light', label: 'Off' },
              { value: 'dark', label: 'On' },
            ]}
          />
        </div>
      </section>

      <section className="card grid gap-3">
        <div>
          <h2 className="text-lg font-bold">Your data</h2>
          <p className="text-sm text-muted">
            Everything is stored only in this browser. Save a backup now and then so you can restore it if the browser is cleared.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-quiet justify-start"
          onClick={() => download(`estimo-backup-${today}.json`, 'application/json', toBackup(data))}
        >
          <FileJson className="size-5" aria-hidden />
          Save backup (JSON)
        </button>
        <button type="button" className="btn btn-quiet justify-start" onClick={() => fileRef.current?.click()}>
          <Upload className="size-5" aria-hidden />
          Restore backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="Backup file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void readFile(file)
          }}
        />
        {restoreError && (
          <p role="alert" className="font-medium text-danger">
            {restoreError}
          </p>
        )}
        <button
          type="button"
          className="btn btn-quiet justify-start disabled:opacity-50"
          disabled={data.entries.length === 0}
          // The byte order mark makes Excel read the file as UTF-8.
          onClick={() => download(`estimo-${today}.csv`, 'text/csv;charset=utf-8', '\ufeff' + toCsv(data))}
        >
          <Download className="size-5" aria-hidden />
          Export entries (CSV)
        </button>
        <button type="button" className="btn btn-quiet justify-start text-danger" onClick={() => setPending({ kind: 'clear' })}>
          <Trash2 className="size-5" aria-hidden />
          Clear all data
        </button>
      </section>

      {pending?.kind === 'clear' && (
        <Confirm
          title="Clear all data?"
          message={`This deletes ${count(data.entries.length)} and resets your settings. It cannot be undone.`}
          action="Clear all data"
          danger
          onClose={() => setPending(null)}
          onConfirm={() => {
            clearAll({ ...emptyData(), lastSeenMonth: monthOf(today) })
            notify('All data cleared')
          }}
        />
      )}
      {pending?.kind === 'currency' && (
        <Confirm
          title={`Switch to ${pending.currency}?`}
          message={`Your numbers stay the same and are not converted at an exchange rate.${
            decimalsOf(pending.currency) < decimalsOf(currency)
              ? ` Amounts are rounded, because ${pending.currency} uses fewer decimals.`
              : ''
          }`}
          action="Switch"
          onClose={() => setPending(null)}
          onConfirm={() => applyCurrency(pending.currency)}
        />
      )}
      {pending?.kind === 'restore' && (
        <Confirm
          title="Restore this backup?"
          message={`It has ${count(pending.data.entries.length)}. It replaces the ${count(data.entries.length)} and settings you have now.`}
          action="Restore"
          danger={data.entries.length > 0}
          onClose={() => setPending(null)}
          onConfirm={() => {
            replaceAll(pending.data)
            notify('Backup restored')
          }}
        />
      )}
    </>
  )
}
