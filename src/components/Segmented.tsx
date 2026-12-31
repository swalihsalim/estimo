import type { ReactNode } from 'react'

interface Props<T extends string> {
  legend: string
  name: string
  value: T
  options: { value: T; label: ReactNode; activeClass?: string }[]
  onChange: (value: T) => void
}

/** Radio buttons shown as one joined control. */
export function Segmented<T extends string>({ legend, name, value, options, onChange }: Props<T>) {
  return (
    <fieldset className="flex gap-1 rounded-2xl bg-sunken p-1">
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-1 text-[0.9375rem] font-semibold ${
            o.value === value ? (o.activeClass ?? 'bg-surface text-ink') : 'text-muted'
          }`}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={o.value === value}
            onChange={() => onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  )
}
