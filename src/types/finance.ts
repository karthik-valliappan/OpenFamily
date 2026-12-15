export type Visibility = 'PRIVATE' | 'SHARED' | 'SELECTED_MEMBERS'

export interface VisibilityFields {
  visibility: Visibility
  visible_to_user_ids: string[]
}

export interface Expense extends VisibilityFields {
  id: string
  family_id: string
  created_by: string
  title: string
  amount: number
  category: string
  paid_by: string
  spent_on: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Budget extends VisibilityFields {
  id: string
  family_id: string
  created_by: string
  category: string
  month: string
  monthly_limit: number
  created_at: string
  updated_at: string
}

export interface SavingsGoal extends VisibilityFields {
  id: string
  family_id: string
  created_by: string
  name: string
  target_amount: number
  current_amount: number
  target_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type BillFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export interface RecurringBill extends VisibilityFields {
  id: string
  family_id: string
  created_by: string
  name: string
  amount: number
  category: string
  frequency: BillFrequency
  next_due_date: string
  auto_pay: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type PolicyType =
  | 'term_life'
  | 'life_savings'
  | 'health'
  | 'family_floater'
  | 'vehicle'
  | 'home'
  | 'other'

export type PremiumFrequency =
  | 'monthly'
  | 'quarterly'
  | 'half_yearly'
  | 'yearly'
  | 'single'

export type PolicyStatus = 'active' | 'lapsed' | 'expired' | 'cancelled'

export interface InsurancePolicy extends VisibilityFields {
  id: string
  family_id: string
  created_by: string
  insurer: string
  policy_name: string
  policy_type: PolicyType
  policy_number: string | null
  policyholder: string
  covered_members: string[]
  nominee: string | null
  sum_insured: number | null
  premium_amount: number
  premium_frequency: PremiumFrequency
  start_date: string | null
  renewal_date: string | null
  expiry_date: string | null
  maturity_date: string | null
  status: PolicyStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface InsurancePayment {
  id: string
  policy_id: string
  family_id: string
  created_by: string
  amount: number
  paid_on: string
  method: string | null
  notes: string | null
  created_at: string
}
