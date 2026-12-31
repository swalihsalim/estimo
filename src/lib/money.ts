/** Supported currencies with their number of decimal places (ISO 4217). */
export const CURRENCIES: Record<string, { name: string; decimals: number }> = {
  AED: { name: 'UAE Dirham', decimals: 2 },
  AUD: { name: 'Australian Dollar', decimals: 2 },
  BDT: { name: 'Bangladeshi Taka', decimals: 2 },
  BHD: { name: 'Bahraini Dinar', decimals: 3 },
  BRL: { name: 'Brazilian Real', decimals: 2 },
  CAD: { name: 'Canadian Dollar', decimals: 2 },
  CHF: { name: 'Swiss Franc', decimals: 2 },
  CNY: { name: 'Chinese Yuan', decimals: 2 },
  DKK: { name: 'Danish Krone', decimals: 2 },
  EGP: { name: 'Egyptian Pound', decimals: 2 },
  EUR: { name: 'Euro', decimals: 2 },
  GBP: { name: 'British Pound', decimals: 2 },
  GHS: { name: 'Ghanaian Cedi', decimals: 2 },
  IDR: { name: 'Indonesian Rupiah', decimals: 2 },
  INR: { name: 'Indian Rupee', decimals: 2 },
  JPY: { name: 'Japanese Yen', decimals: 0 },
  KES: { name: 'Kenyan Shilling', decimals: 2 },
  KRW: { name: 'South Korean Won', decimals: 0 },
  KWD: { name: 'Kuwaiti Dinar', decimals: 3 },
  LKR: { name: 'Sri Lankan Rupee', decimals: 2 },
  MXN: { name: 'Mexican Peso', decimals: 2 },
  MYR: { name: 'Malaysian Ringgit', decimals: 2 },
  NGN: { name: 'Nigerian Naira', decimals: 2 },
  NOK: { name: 'Norwegian Krone', decimals: 2 },
  NZD: { name: 'New Zealand Dollar', decimals: 2 },
  OMR: { name: 'Omani Rial', decimals: 3 },
  PHP: { name: 'Philippine Peso', decimals: 2 },
  PKR: { name: 'Pakistani Rupee', decimals: 2 },
  PLN: { name: 'Polish Zloty', decimals: 2 },
  QAR: { name: 'Qatari Riyal', decimals: 2 },
  SAR: { name: 'Saudi Riyal', decimals: 2 },
  SEK: { name: 'Swedish Krona', decimals: 2 },
  SGD: { name: 'Singapore Dollar', decimals: 2 },
  THB: { name: 'Thai Baht', decimals: 2 },
  TRY: { name: 'Turkish Lira', decimals: 2 },
  USD: { name: 'US Dollar', decimals: 2 },
  VND: { name: 'Vietnamese Dong', decimals: 0 },
  ZAR: { name: 'South African Rand', decimals: 2 },
}

export const decimalsOf = (currency: string): number => CURRENCIES[currency]?.decimals ?? 2

/** Largest single amount, in smallest units. Keeps every total well inside safe integers. */
export const MAX_AMOUNT = 1_000_000_000_000

export type ParseResult = { ok: true; amount: number } | { ok: false; error: string }

/**
 * Turns typed text into an integer number of smallest units, without floating-point maths.
 * Accepts "1234.5", "1234,50", "1,234.50" and "1.234,50".
 */
export function parseAmount(input: string, currency: string, opts: { allowZero?: boolean } = {}): ParseResult {
  const decimals = decimalsOf(currency)
  const fail = (error: string): ParseResult => ({ ok: false, error })
  let s = input.replace(/[\s\u00a0\u202f]/g, '')

  if (s === '') return fail('Enter an amount.')
  const negative = /^[-\u2212]/.test(s)
  if (negative) s = s.slice(1)

  const grouped = (sep: string) => new RegExp(`^\\d{1,3}(\\${sep}\\d{3})+$`)
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  let whole = s
  let fraction = ''

  if (lastComma >= 0 && lastDot >= 0) {
    // Both present: the last one is the decimal point, the other groups thousands.
    const [group, at] = lastComma > lastDot ? ['.', lastComma] : [',', lastDot]
    whole = s.slice(0, at)
    fraction = s.slice(at + 1)
    if (!grouped(group).test(whole)) return fail('Enter a number, like 12.50.')
    whole = whole.split(group).join('')
  } else if (grouped(',').test(s)) {
    whole = s.split(',').join('')
  } else if (lastComma >= 0 || lastDot >= 0) {
    const at = Math.max(lastComma, lastDot)
    whole = s.slice(0, at)
    fraction = s.slice(at + 1)
    if (whole === '' && fraction === '') return fail('Enter a number, like 12.50.')
  }

  if (!/^\d*$/.test(whole) || !/^\d*$/.test(fraction) || whole + fraction === '') {
    return fail(decimals ? 'Enter a number, like 12.50.' : 'Enter a number, like 1200.')
  }
  if (fraction.length > decimals && /[1-9]/.test(fraction.slice(decimals))) {
    return fail(
      decimals === 0
        ? `${currency} has no decimals. Enter a whole number.`
        : `Use at most ${decimals} decimal places.`,
    )
  }

  const amount = Number((whole || '0') + fraction.slice(0, decimals).padEnd(decimals, '0'))
  if (negative && amount !== 0) return fail('Enter an amount above zero, without a minus sign.')
  if (amount === 0 && !opts.allowZero) return fail('Enter an amount above zero.')
  if (amount > MAX_AMOUNT) return fail('That amount is too large.')
  return { ok: true, amount }
}

/** Plain decimal text such as "1234.50", for form fields and CSV. */
export function toDecimalString(amount: number, currency: string): string {
  const decimals = decimalsOf(currency)
  const digits = String(Math.abs(amount)).padStart(decimals + 1, '0')
  const sign = amount < 0 ? '-' : ''
  return decimals === 0 ? sign + digits : `${sign}${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`
}

export function formatMoney(amount: number, currency: string): string {
  const decimals = decimalsOf(currency)
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount / 10 ** decimals)
}

/** Short axis label such as "1.2K", without a currency symbol. */
export function formatAxis(amount: number, currency: string): string {
  const value = amount / 10 ** decimalsOf(currency)
  return new Intl.NumberFormat(undefined, {
    notation: value >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 10_000 ? 1 : 2,
  }).format(value)
}

/** Keeps the number the user sees when moving between currencies with different decimals. */
export function rescaleAmount(amount: number, from: string, to: string): number {
  const shift = decimalsOf(to) - decimalsOf(from)
  if (shift >= 0) return amount * 10 ** shift
  return Math.round(amount / 10 ** -shift)
}
