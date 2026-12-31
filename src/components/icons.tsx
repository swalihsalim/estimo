import {
  ArrowUpRight,
  Briefcase,
  Bus,
  Ellipsis,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Laptop,
  PartyPopper,
  ReceiptText,
  School,
  ShoppingBag,
  Tag,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { EntryType } from '../lib/types'

export const TYPE_ICON: Record<EntryType, LucideIcon> = { spent: ArrowUpRight, made: Briefcase, allowance: Gift }

/** Written out in full so Tailwind can find the class names. */
export const TYPE_TEXT: Record<EntryType, string> = {
  spent: 'text-spent',
  made: 'text-made',
  allowance: 'text-allowance',
}

const TYPE_TINT: Record<EntryType, string> = {
  spent: 'bg-spent/12 text-spent',
  made: 'bg-made/12 text-made',
  allowance: 'bg-allowance/12 text-allowance',
}

const CATEGORY_ICON: Record<string, LucideIcon> = {
  Food: Utensils,
  Transport: Bus,
  Bills: ReceiptText,
  Shopping: ShoppingBag,
  Health: HeartPulse,
  Education: GraduationCap,
  Fun: PartyPopper,
  Salary: Wallet,
  Freelance: Laptop,
  Sales: Tag,
  Family: House,
  School: School,
  Work: Briefcase,
}

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICON[name] ?? Ellipsis
  return <Icon className={className} aria-hidden />
}

export function TypeBadge({ type }: { type: EntryType }) {
  const Icon = TYPE_ICON[type]
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-full ${TYPE_TINT[type]}`}>
      <Icon className="size-4.5" aria-hidden />
    </span>
  )
}
