import { useState } from 'react'
import {
  CalendarClock,
  PiggyBank,
  Receipt,
  Shield,
  Target,
} from 'lucide-react'
import { BillsPanel } from './BillsPanel'
import { useRegion } from '../Region'
import { BudgetsPanel } from './BudgetsPanel'
import { ExpensesPanel } from './ExpensesPanel'
import { InsurancePanel } from './InsurancePanel'
import { SavingsGoalsPanel } from './SavingsGoalsPanel'
import type { FinancesPanelProps } from './panelTypes'

type FinanceTab = 'expenses' | 'budgets' | 'goals' | 'bills' | 'insurance'

const TABS: {
  id: FinanceTab
  label: 'Expenses' | 'Budgets' | 'Savings Goals' | 'Recurring Bills' | 'Insurance'
  icon: typeof Receipt
}[] = [
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'goals', label: 'Savings Goals', icon: PiggyBank },
  { id: 'bills', label: 'Recurring Bills', icon: CalendarClock },
  { id: 'insurance', label: 'Insurance', icon: Shield },
]

export function FinancesView({ initialTab, ...props }: FinancesPanelProps & { initialTab?: FinanceTab }) {
  const { t } = useRegion()
  const [tab, setTab] = useState<FinanceTab>(initialTab ?? 'expenses')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-stone-900">
            {t('Finances & Insurance')} · {props.currency}
          </h1>
          <p className="text-xs text-stone-500">
            Household spending, budgets, savings, recurring bills, and family
            protection policies.
          </p>
        </div>
        {!props.canWrite && (
          <span className="rounded-full bg-stone-200/70 px-2.5 py-1 text-xs font-medium text-stone-600">
            Viewer access · read-only
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white p-1.5">
        {TABS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-amber-700 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(item.label)}
            </button>
          )
        })}
      </div>

      {tab === 'expenses' && <ExpensesPanel {...props} />}
      {tab === 'budgets' && <BudgetsPanel {...props} />}
      {tab === 'goals' && <SavingsGoalsPanel {...props} />}
      {tab === 'bills' && <BillsPanel {...props} />}
      {tab === 'insurance' && <InsurancePanel {...props} />}
    </div>
  )
}
