import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { Plus, Target, Trash2 } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type { Budget, Expense, Visibility } from '../../types/finance'
import {
  EXPENSE_CATEGORIES,
  VISIBILITY_LABELS,
  currentMonthInput,
} from '../../lib/finance'
import { VisibilityFields } from './VisibilityFields'
import type { FinancesPanelProps } from './panelTypes'

export function BudgetsPanel({
  currency,
  familyId,
  user,
  members,
  memberProfiles,
  canWrite,
  setStatusMessage,
  setErrorMessage,
}: FinancesPanelProps) {
  const { formatCurrency, formatMonth } = useRegion(currency)
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)

  const [category, setCategory] = useState('Groceries')
  const [month, setMonth] = useState(currentMonthInput())
  const [monthlyLimit, setMonthlyLimit] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [visibleTo, setVisibleTo] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const backend = getBackend()
    const [budgetRes, expenseRes] = await Promise.all([
      backend
        .from('budgets')
        .select('*')
        .eq('family_id', familyId)
        .order('month', { ascending: false }),
      backend.from('expenses').select('*').eq('family_id', familyId),
    ])
    if (budgetRes.error) {
      setErrorMessage(budgetRes.error.message)
      setBudgets([])
    } else {
      setBudgets((budgetRes.data ?? []) as Budget[])
    }
    if (expenseRes.error) {
      setErrorMessage(expenseRes.error.message)
      setExpenses([])
    } else {
      setExpenses((expenseRes.data ?? []) as Expense[])
    }
    setLoading(false)
  }, [familyId, setErrorMessage])

  useEffect(() => {
    setLoading(true)
    void load()
  }, [load])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const limit = Number(monthlyLimit)
    if (!category.trim() || !month || !Number.isFinite(limit) || limit <= 0) {
      setErrorMessage('Choose a category, month, and positive budget limit.')
      return
    }
    if (visibility === 'SELECTED_MEMBERS' && visibleTo.length === 0) {
      setErrorMessage('Select at least one family member for this visibility.')
      return
    }

    setSaving(true)
    try {
      const { error } = await getBackend().from('budgets').insert({
        family_id: familyId,
        category: category.trim(),
        month: `${month}-01`,
        monthly_limit: limit,
        visibility,
        visible_to_user_ids:
          visibility === 'SELECTED_MEMBERS' ? visibleTo : [],
      })
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage('Monthly budget saved.')
      setMonthlyLimit('')
      setVisibility('SHARED')
      setVisibleTo([])
      await load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setStatusMessage(null)
    setErrorMessage(null)
    const { error } = await getBackend().from('budgets').delete().eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Budget removed.')
    await load()
  }

  const spentForBudget = useMemo(() => {
    const map = new Map<string, number>()
    for (const budget of budgets) {
      const monthPrefix = budget.month.slice(0, 7)
      const total = expenses
        .filter(
          (expense) =>
            expense.category === budget.category &&
            expense.spent_on.slice(0, 7) === monthPrefix,
        )
        .reduce((sum, expense) => sum + Number(expense.amount), 0)
      map.set(budget.id, total)
    }
    return map
  }, [budgets, expenses])

  const activeMonth = currentMonthInput()
  const monthlyBudgetTotal = budgets
    .filter((budget) => budget.month.slice(0, 7) === activeMonth)
    .reduce((sum, budget) => sum + Number(budget.monthly_limit), 0)
  const monthlySpentTotal = budgets
    .filter((budget) => budget.month.slice(0, 7) === activeMonth)
    .reduce((sum, budget) => sum + (spentForBudget.get(budget.id) ?? 0), 0)

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 lg:col-span-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Budgeted this month
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {formatCurrency(monthlyBudgetTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Spent against budgets
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {formatCurrency(monthlySpentTotal)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-amber-700" />
            <h2 className="text-base font-semibold text-stone-900">
              Monthly Budgets
            </h2>
          </div>

          {canWrite && (
            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Category
                  </label>
                  <input
                    type="text"
                    list="budget-category-options"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <datalist id="budget-category-options">
                    {EXPENSE_CATEGORIES.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Month
                  </label>
                  <input
                    type="month"
                    required
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Monthly limit ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={monthlyLimit}
                    onChange={(e) => setMonthlyLimit(e.target.value)}
                    placeholder="600.00"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <VisibilityFields
                visibility={visibility}
                onVisibilityChange={setVisibility}
                visibleTo={visibleTo}
                onVisibleToChange={setVisibleTo}
                members={members}
                memberProfiles={memberProfiles}
                currentUserId={user.id}
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Add Budget'}
              </button>
            </form>
          )}

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-sm text-stone-500">Loading budgets...</p>
            ) : budgets.length === 0 ? (
              <p className="text-sm text-stone-500">
                No budgets yet. Set a monthly category budget to track spending.
              </p>
            ) : (
              budgets.map((budget) => {
                const spent = spentForBudget.get(budget.id) ?? 0
                const pct =
                  Number(budget.monthly_limit) > 0
                    ? Math.round((spent / Number(budget.monthly_limit)) * 100)
                    : 0
                return (
                  <article
                    key={budget.id}
                    className="rounded-xl border border-stone-200 p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-stone-900">
                            {budget.category}
                          </p>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                            {formatMonth(budget.month)}
                          </span>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                            {VISIBILITY_LABELS[budget.visibility]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-500">
                          {formatCurrency(spent)} spent of{' '}
                          {formatCurrency(Number(budget.monthly_limit))} ({pct}
                          %)
                        </p>
                      </div>
                      {canWrite && (
                        <button
                          type="button"
                          aria-label={`Delete ${budget.category} budget`}
                          onClick={() => void handleDelete(budget.id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className={`h-full rounded-full ${pct > 100 ? 'bg-red-600' : 'bg-emerald-600'}`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </article>
                )
              })
            )}
          </div>
        </div>
      </section>

      <aside className="space-y-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 text-xs text-stone-600">
          Budgets compare visible household expenses for the same category and
          month. Private expenses remain private and are not counted for other
          members.
        </div>
      </aside>
    </div>
  )
}
