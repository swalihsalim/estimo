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
export const TYPE_BG: Record<EntryType, string> = {
  spent: 'bg-spent',
  made: 'bg-made',
  allowance: 'bg-allowance',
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
    <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-on-type ${TYPE_BG[type]}`}>
      <Icon className="size-4.5" aria-hidden />
    </span>
  )
}
