import type {
  PremiumFrequency,
  PolicyType,
  Visibility,
} from '../types/finance'

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Housing',
  'Utilities',
  'Transport',
  'Healthcare',
  'Education',
  'Dining',
  'Entertainment',
  'Savings',
  'General',
]

export const POLICY_TYPE_LABELS: Record<PolicyType, string> = {
  term_life: 'Term Life',
  life_savings: 'Life / Savings',
  health: 'Health',
  family_floater: 'Family Floater Health',
  vehicle: 'Vehicle',
  home: 'Home',
  other: 'Other',
}

export const PREMIUM_FREQUENCY_LABELS: Record<PremiumFrequency, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  half_yearly: 'Half-yearly',
  yearly: 'Yearly',
  single: 'Single premium',
}

export const VISIBILITY_LABELS: Record<Visibility, string> = {
  PRIVATE: 'Private (only me)',
  SHARED: 'Shared with family',
  SELECTED_MEMBERS: 'Selected members',
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatMonth(value: string): string {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 7)}-01T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
  })
}

export function currentMonthInput(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}`
}

export function todayInput(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function annualizedPremium(
  amount: number,
  frequency: PremiumFrequency,
): number {
  switch (frequency) {
    case 'monthly':
      return amount * 12
    case 'quarterly':
      return amount * 4
    case 'half_yearly':
      return amount * 2
    case 'yearly':
      return amount
    case 'single':
      return 0
  }
}

export function daysUntil(dateValue: string | null): number | null {
  if (!dateValue) return null
  const target = new Date(`${dateValue.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  const today = new Date()
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  )
  return Math.round((target.getTime() - start.getTime()) / 86400000)
}

export function isLifePolicy(type: PolicyType): boolean {
  return type === 'term_life' || type === 'life_savings'
}

export function isHealthPolicy(type: PolicyType): boolean {
  return type === 'health' || type === 'family_floater'
}
