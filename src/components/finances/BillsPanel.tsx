import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type {
  BillFrequency,
  RecurringBill,
  Visibility,
} from '../../types/finance'
import {
  EXPENSE_CATEGORIES,
  VISIBILITY_LABELS,
  daysUntil,
  todayInput,
} from '../../lib/finance'
import { VisibilityFields } from './VisibilityFields'
import type { FinancesPanelProps } from './panelTypes'

const FREQUENCY_OPTIONS: BillFrequency[] = [
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
]

export function BillsPanel({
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
  const [bills, setBills] = useState<RecurringBill[]>([])
  const [loading, setLoading] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Utilities')
  const [frequency, setFrequency] = useState<BillFrequency>('monthly')
  const [nextDueDate, setNextDueDate] = useState(todayInput())
  const [autoPay, setAutoPay] = useState(false)
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [visibleTo, setVisibleTo] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await getBackend()
      .from('recurring_bills')
      .select('*')
      .eq('family_id', familyId)
      .order('next_due_date', { ascending: true })
    if (error) {
      setErrorMessage(error.message)
      setBills([])
    } else {
      setBills((data ?? []) as RecurringBill[])
    }
    setLoading(false)
  }, [familyId, setErrorMessage])

  useEffect(() => {
    setLoading(true)
    void load()
  }, [load])

  function resetForm() {
    setEditingId(null)
    setName('')
    setAmount('')
    setCategory('Utilities')
    setFrequency('monthly')
    setNextDueDate(todayInput())
    setAutoPay(false)
    setNotes('')
    setVisibility('SHARED')
    setVisibleTo([])
  }

  function startEdit(bill: RecurringBill) {
    setEditingId(bill.id)
    setName(bill.name)
    setAmount(String(bill.amount))
    setCategory(bill.category)
    setFrequency(bill.frequency)
    setNextDueDate(bill.next_due_date)
    setAutoPay(bill.auto_pay)
    setNotes(bill.notes ?? '')
    setVisibility(bill.visibility)
    setVisibleTo(bill.visible_to_user_ids ?? [])
    setStatusMessage(null)
    setErrorMessage(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const parsedAmount = Number(amount)
    if (
      !name.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      !nextDueDate
    ) {
      setErrorMessage('Enter a bill name, positive amount, and next due date.')
      return
    }
    if (visibility === 'SELECTED_MEMBERS' && visibleTo.length === 0) {
      setErrorMessage('Select at least one family member for this visibility.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        family_id: familyId,
        name: name.trim(),
        amount: parsedAmount,
        category: category.trim() || 'Bills',
        frequency,
        next_due_date: nextDueDate,
        auto_pay: autoPay,
        notes: notes.trim() || null,
        visibility,
        visible_to_user_ids:
          visibility === 'SELECTED_MEMBERS' ? visibleTo : [],
        updated_at: new Date().toISOString(),
      }
      const { error } = editingId
        ? await getBackend()
            .from('recurring_bills')
            .update(payload)
            .eq('id', editingId)
        : await getBackend().from('recurring_bills').insert(payload)
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage(editingId ? 'Recurring bill updated.' : 'Recurring bill added.')
      resetForm()
      await load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setStatusMessage(null)
    setErrorMessage(null)
    const { error } = await getBackend()
      .from('recurring_bills')
      .delete()
      .eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Recurring bill removed.')
    if (editingId === id) resetForm()
    await load()
  }

  const estimatedMonthly = useMemo(
    () =>
      bills.reduce((sum, bill) => {
        const amountValue = Number(bill.amount)
        switch (bill.frequency) {
          case 'weekly':
            return sum + (amountValue * 52) / 12
          case 'monthly':
            return sum + amountValue
          case 'quarterly':
            return sum + amountValue / 3
          case 'yearly':
            return sum + amountValue / 12
        }
      }, 0),
    [bills],
  )

  const dueSoonCount = bills.filter((bill) => {
    const days = daysUntil(bill.next_due_date)
    return days !== null && days <= 30
  }).length

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 lg:col-span-2">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Estimated monthly bills
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {formatCurrency(estimatedMonthly)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Recurring bills
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {bills.length}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-xs font-medium text-stone-500">
              Due within 30 days
            </p>
            <p className="mt-1 text-2xl font-bold text-stone-900">
              {dueSoonCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-amber-700" />
            <h2 className="text-base font-semibold text-stone-900">
              Recurring Bills
            </h2>
          </div>

          {canWrite && (
            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {editingId ? 'Edit recurring bill' : 'Add recurring bill'}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Bill name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Electricity bill"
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
                    placeholder="120.00"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Category
                  </label>
                  <input
                    type="text"
                    list="bill-category-options"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <datalist id="bill-category-options">
                    {EXPENSE_CATEGORIES.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency(e.target.value as BillFrequency)
                    }
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  >
                    {FREQUENCY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Next due date
                  </label>
                  <input
                    type="date"
                    required
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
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
              <label className="flex items-center gap-2 text-xs text-stone-700">
                <input
                  type="checkbox"
                  checked={autoPay}
                  onChange={(e) => setAutoPay(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Auto-pay enabled
              </label>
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
                      : 'Add Bill'}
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
              <p className="text-sm text-stone-500">Loading bills...</p>
            ) : bills.length === 0 ? (
              <p className="text-sm text-stone-500">
                No recurring bills yet. Add rent, utilities, or subscriptions to
                see upcoming due dates.
              </p>
            ) : (
              bills.map((bill) => {
                const days = daysUntil(bill.next_due_date)
                const dueSoon = days !== null && days <= 7
                return (
                  <article
                    key={bill.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-stone-200 p-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-stone-900">
                          {bill.name}
                        </p>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          {bill.category} · {bill.frequency}
                        </span>
                        {bill.auto_pay && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                            Auto-pay
                          </span>
                        )}
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                          {VISIBILITY_LABELS[bill.visibility]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500">
                        Next due {formatDate(bill.next_due_date)}
                        {days !== null
                          ? days < 0
                            ? ` · ${Math.abs(days)}d overdue`
                            : days === 0
                              ? ' · due today'
                              : ` · in ${days}d`
                          : ''}
                        {bill.notes ? ` · ${bill.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-sm font-bold ${dueSoon ? 'text-red-700' : 'text-stone-900'}`}
                      >
                        {formatCurrency(Number(bill.amount))}
                      </span>
                      {canWrite && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${bill.name}`}
                            onClick={() => startEdit(bill)}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${bill.name}`}
                            onClick={() => void handleDelete(bill.id)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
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
          Recurring bills track payment schedules and upcoming due dates. The
          estimated monthly total converts weekly, quarterly, and yearly bills
          into a comparable monthly figure.
        </div>
      </aside>
    </div>
  )
}
