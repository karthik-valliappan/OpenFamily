import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type { SavingsGoal, Visibility } from '../../types/finance'
import {
  VISIBILITY_LABELS,
} from '../../lib/finance'
import { VisibilityFields } from './VisibilityFields'
import type { FinancesPanelProps } from './panelTypes'

export function SavingsGoalsPanel({
  currency,
  familyId,
  user,
  members,
  memberProfiles,
  canWrite,
  setStatusMessage,
  setErrorMessage,
}: FinancesPanelProps) {
  const { formatCurrency, formatDate } = useRegion(currency)
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [loading, setLoading] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('0')
  const [targetDate, setTargetDate] = useState('')
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [visibleTo, setVisibleTo] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await getBackend()
      .from('savings_goals')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
    if (error) {
      setErrorMessage(error.message)
      setGoals([])
    } else {
      setGoals((data ?? []) as SavingsGoal[])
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
    setTargetAmount('')
    setCurrentAmount('0')
    setTargetDate('')
    setNotes('')
    setVisibility('SHARED')
    setVisibleTo([])
  }

  function startEdit(goal: SavingsGoal) {
    setEditingId(goal.id)
    setName(goal.name)
    setTargetAmount(String(goal.target_amount))
    setCurrentAmount(String(goal.current_amount))
    setTargetDate(goal.target_date ?? '')
    setNotes(goal.notes ?? '')
    setVisibility(goal.visibility)
    setVisibleTo(goal.visible_to_user_ids ?? [])
    setStatusMessage(null)
    setErrorMessage(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const target = Number(targetAmount)
    const current = Number(currentAmount)
    if (
      !name.trim() ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !Number.isFinite(current) ||
      current < 0
    ) {
      setErrorMessage(
        'Enter a goal name, positive target, and non-negative saved amount.',
      )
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
        target_amount: target,
        current_amount: current,
        target_date: targetDate || null,
        notes: notes.trim() || null,
        visibility,
        visible_to_user_ids:
          visibility === 'SELECTED_MEMBERS' ? visibleTo : [],
        updated_at: new Date().toISOString(),
      }
      const { error } = editingId
        ? await getBackend()
            .from('savings_goals')
            .update(payload)
            .eq('id', editingId)
        : await getBackend().from('savings_goals').insert(payload)
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage(editingId ? 'Savings goal updated.' : 'Savings goal added.')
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
      .from('savings_goals')
      .delete()
      .eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Savings goal removed.')
    if (editingId === id) resetForm()
    await load()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-5 lg:col-span-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-amber-700" />
            <h2 className="text-base font-semibold text-stone-900">
              Savings Goals
            </h2>
          </div>

          {canWrite && (
            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {editingId ? 'Edit savings goal' : 'Add savings goal'}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Goal name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Family emergency fund"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Target date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Target amount ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="10000"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Saved so far ({currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-700">
                    Notes
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional plan or purpose"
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
                      : 'Add Goal'}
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

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-sm text-stone-500">Loading savings goals...</p>
            ) : goals.length === 0 ? (
              <p className="text-sm text-stone-500">
                No savings goals yet. Create a goal to track family progress.
              </p>
            ) : (
              goals.map((goal) => {
                const target = Number(goal.target_amount)
                const current = Number(goal.current_amount)
                const pct = target > 0 ? Math.round((current / target) * 100) : 0
                return (
                  <article
                    key={goal.id}
                    className="rounded-xl border border-stone-200 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-stone-900">
                            {goal.name}
                          </p>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                            {VISIBILITY_LABELS[goal.visibility]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-500">
                          {formatCurrency(current)} of {formatCurrency(target)}
                          {goal.target_date
                            ? ` · Target ${formatDate(goal.target_date)}`
                            : ''}
                          {goal.notes ? ` · ${goal.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-stone-900">
                          {pct}%
                        </span>
                        {canWrite && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${goal.name}`}
                              onClick={() => startEdit(goal)}
                              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${goal.name}`}
                              onClick={() => void handleDelete(goal.id)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }}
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
          Track shared family goals such as an emergency fund, a home repair, or
          a trip. Progress is visible according to each goal's privacy setting.
        </div>
      </aside>
    </div>
  )
}
