import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { Pencil, Plus, Receipt, Trash2 } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type { Expense, Visibility } from '../../types/finance'
import {
  EXPENSE_CATEGORIES,
  VISIBILITY_LABELS,
  currentMonthInput,
  todayInput,
} from '../../lib/finance'
import { VisibilityFields } from './VisibilityFields'
import { memberLabel, type FinancesPanelProps } from './panelTypes'

export function ExpensesPanel({
  currency,
  familyId,
  user,
  members,
  memberProfiles,
  canWrite,
  setStatusMessage,
  setErrorMessage,
}: FinancesPanelProps) {
  const { formatCurrency, formatDate, t } = useRegion(currency)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Groceries')
  const [paidBy, setPaidBy] = useState(user.id)
  const [spentOn, setSpentOn] = useState(todayInput())
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [visibleTo, setVisibleTo] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await getBackend()
      .from('expenses')
      .select('*')
      .eq('family_id', familyId)
      .order('spent_on', { ascending: false })
    if (error) {
      setErrorMessage(error.message)
      setExpenses([])
    } else {
      setExpenses((data ?? []) as Expense[])
    }
    setLoading(false)
  }, [familyId, setErrorMessage])

  useEffect(() => {
    setLoading(true)
    void load()
  }, [load])

  function resetForm() {
    setEditingId(null)
    setTitle('')
    setAmount('')
    setCategory('Groceries')
    setPaidBy(user.id)
    setSpentOn(todayInput())
    setNotes('')
    setVisibility('SHARED')
    setVisibleTo([])
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.id)
    setTitle(expense.title)
    setAmount(String(expense.amount))
    setCategory(expense.category)
    setPaidBy(expense.paid_by)
    setSpentOn(expense.spent_on)
    setNotes(expense.notes ?? '')
    setVisibility(expense.visibility)
    setVisibleTo(expense.visible_to_user_ids ?? [])
    setStatusMessage(null)
    setErrorMessage(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const parsedAmount = Number(amount)
    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMessage('Enter a title and a positive expense amount.')
      return
    }
    if (visibility === 'SELECTED_MEMBERS' && visibleTo.length === 0) {
      setErrorMessage('Select at least one family member for this visibility.')
      return
    }

    setSaving(true)
    try {
      const backend = getBackend()
      const payload = {
        family_id: familyId,
        title: title.trim(),
        amount: parsedAmount,
        category: category.trim() || 'General',
        paid_by: paidBy,
        spent_on: spentOn,
        notes: notes.trim() || null,
        visibility,
        visible_to_user_ids:
          visibility === 'SELECTED_MEMBERS' ? visibleTo : [],
        updated_at: new Date().toISOString(),
      }

      const { error } = editingId
        ? await backend.from('expenses').update(payload).eq('id', editingId)
        : await backend.from('expenses').insert(payload)

      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage(editingId ? 'Expense updated.' : 'Expense added.')
      resetForm()
      await load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setStatusMessage(null)
    setErrorMessage(null)
    const { error } = await getBackend().from('expenses').delete().eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Expense deleted.')
    if (editingId === id) resetForm()
    await load()
  }

  const currentMonth = currentMonthInput()
  const monthlyTotal = useMemo(
    () =>
      expenses
        .filter((expense) => expense.spent_on.slice(0, 7) === currentMonth)
        .reduce((sum, expense) => sum + Number(expense.amount), 0),
    [expenses, currentMonth],
  )

  const categoryTotals = useMemo(() => {
    const totals = new Map<string, number>()
    for (const expense of expenses) {
      if (expense.spent_on.slice(0, 7) !== currentMonth) continue
      totals.set(
        expense.category,
        (totals.get(expense.category) ?? 0) + Number(expense.amount),
      )
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1])
  }, [expenses, currentMonth])

  const maxCategory = categoryTotals[0]?.[1] ?? 0

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 lg:col-span-2">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              This month's spending
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {formatCurrency(monthlyTotal)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">Expenses logged</p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {expenses.length}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Visible categories
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {categoryTotals.length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-amber-700" />
            <h2 className="text-base font-semibold text-stone-900">
              Expenses
            </h2>
          </div>

          {canWrite && (
            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {editingId ? 'Edit expense' : 'Add expense'}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Weekly grocery run"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    {t('Amount')} ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="84.50"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Category
                  </label>
                  <input
                    type="text"
                    list="expense-category-options"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <datalist id="expense-category-options">
                    {EXPENSE_CATEGORIES.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Paid by
                  </label>
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  >
                    {members.map((member) => (
                      <option key={member.id} value={member.user_id}>
                        {memberLabel(member.user_id, memberProfiles)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Spent on
                  </label>
                  <input
                    type="date"
                    required
                    value={spentOn}
                    onChange={(e) => setSpentOn(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional details"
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
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Save Changes'
                      : 'Add Expense'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="mt-4 space-y-2.5">
            {loading ? (
              <p className="text-sm text-stone-500">Loading expenses...</p>
            ) : expenses.length === 0 ? (
              <p className="text-sm text-stone-500">
                No expenses yet. Add your first household expense to get
                started.
              </p>
            ) : (
              expenses.map((expense) => (
                <article
                  key={expense.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-stone-200 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-stone-900">
                        {expense.title}
                      </p>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                        {expense.category}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                        {VISIBILITY_LABELS[expense.visibility]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {formatDate(expense.spent_on)} · Paid by{' '}
                      {memberLabel(expense.paid_by, memberProfiles)}
                      {expense.notes ? ` · ${expense.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-stone-900">
                      {formatCurrency(Number(expense.amount))}
                    </span>
                    {canWrite && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${expense.title}`}
                          onClick={() => startEdit(expense)}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${expense.title}`}
                          onClick={() => void handleDelete(expense.id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      <aside className="space-y-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-stone-900">
            This Month by Category
          </h2>
          {categoryTotals.length === 0 ? (
            <p className="mt-2 text-xs text-stone-500">
              Add an expense to see category insights.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {categoryTotals.map(([cat, total]) => (
                <li key={cat}>
                  <div className="flex items-center justify-between text-xs text-stone-700">
                    <span>{cat}</span>
                    <span className="font-medium">{formatCurrency(total)}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-amber-700"
                      style={{
                        width: `${maxCategory > 0 ? Math.round((total / maxCategory) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-xs text-amber-950">
          Private expenses are only visible to the member who created them.
          Selected-member records are enforced by PostgreSQL row-level security.
        </div>
      </aside>
    </div>
  )
}
