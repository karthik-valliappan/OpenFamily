import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { CreditCard, Pencil, Plus, Shield, Trash2 } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type {
  InsurancePayment,
  InsurancePolicy,
  PolicyStatus,
  PolicyType,
  PremiumFrequency,
  Visibility,
} from '../../types/finance'
import {
  POLICY_TYPE_LABELS,
  PREMIUM_FREQUENCY_LABELS,
  VISIBILITY_LABELS,
  annualizedPremium,
  daysUntil,
  isHealthPolicy,
  isLifePolicy,
  todayInput,
} from '../../lib/finance'
import { VisibilityFields } from './VisibilityFields'
import type { FinancesPanelProps } from './panelTypes'

const POLICY_TYPES = Object.keys(POLICY_TYPE_LABELS) as PolicyType[]
const PREMIUM_FREQUENCIES = Object.keys(
  PREMIUM_FREQUENCY_LABELS,
) as PremiumFrequency[]
const POLICY_STATUSES: PolicyStatus[] = [
  'active',
  'lapsed',
  'expired',
  'cancelled',
]

export function InsurancePanel({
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
  const [policies, setPolicies] = useState<InsurancePolicy[]>([])
  const [payments, setPayments] = useState<InsurancePayment[]>([])
  const [loading, setLoading] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [insurer, setInsurer] = useState('')
  const [policyName, setPolicyName] = useState('')
  const [policyType, setPolicyType] = useState<PolicyType>('term_life')
  const [policyNumber, setPolicyNumber] = useState('')
  const [policyholder, setPolicyholder] = useState('')
  const [coveredMembers, setCoveredMembers] = useState('')
  const [nominee, setNominee] = useState('')
  const [sumInsured, setSumInsured] = useState('')
  const [premiumAmount, setPremiumAmount] = useState('')
  const [premiumFrequency, setPremiumFrequency] =
    useState<PremiumFrequency>('yearly')
  const [startDate, setStartDate] = useState('')
  const [renewalDate, setRenewalDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [maturityDate, setMaturityDate] = useState('')
  const [status, setStatus] = useState<PolicyStatus>('active')
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE')
  const [visibleTo, setVisibleTo] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const [paymentPolicyId, setPaymentPolicyId] = useState<string | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(todayInput())
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [savingPayment, setSavingPayment] = useState(false)

  const load = useCallback(async () => {
    const backend = getBackend()
    const [policyRes, paymentRes] = await Promise.all([
      backend
        .from('insurance_policies')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false }),
      backend
        .from('insurance_payments')
        .select('*')
        .eq('family_id', familyId)
        .order('paid_on', { ascending: false }),
    ])
    if (policyRes.error) {
      setErrorMessage(policyRes.error.message)
      setPolicies([])
    } else {
      setPolicies((policyRes.data ?? []) as InsurancePolicy[])
    }
    if (paymentRes.error) {
      setErrorMessage(paymentRes.error.message)
      setPayments([])
    } else {
      setPayments((paymentRes.data ?? []) as InsurancePayment[])
    }
    setLoading(false)
  }, [familyId, setErrorMessage])

  useEffect(() => {
    setLoading(true)
    void load()
  }, [load])

  function resetForm() {
    setEditingId(null)
    setInsurer('')
    setPolicyName('')
    setPolicyType('term_life')
    setPolicyNumber('')
    setPolicyholder('')
    setCoveredMembers('')
    setNominee('')
    setSumInsured('')
    setPremiumAmount('')
    setPremiumFrequency('yearly')
    setStartDate('')
    setRenewalDate('')
    setExpiryDate('')
    setMaturityDate('')
    setStatus('active')
    setNotes('')
    setVisibility('PRIVATE')
    setVisibleTo([])
  }

  function startEdit(policy: InsurancePolicy) {
    setEditingId(policy.id)
    setInsurer(policy.insurer)
    setPolicyName(policy.policy_name)
    setPolicyType(policy.policy_type)
    setPolicyNumber(policy.policy_number ?? '')
    setPolicyholder(policy.policyholder)
    setCoveredMembers((policy.covered_members ?? []).join(', '))
    setNominee(policy.nominee ?? '')
    setSumInsured(
      policy.sum_insured === null ? '' : String(policy.sum_insured),
    )
    setPremiumAmount(String(policy.premium_amount))
    setPremiumFrequency(policy.premium_frequency)
    setStartDate(policy.start_date ?? '')
    setRenewalDate(policy.renewal_date ?? '')
    setExpiryDate(policy.expiry_date ?? '')
    setMaturityDate(policy.maturity_date ?? '')
    setStatus(policy.status)
    setNotes(policy.notes ?? '')
    setVisibility(policy.visibility)
    setVisibleTo(policy.visible_to_user_ids ?? [])
    setStatusMessage(null)
    setErrorMessage(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const premium = Number(premiumAmount)
    const cover = sumInsured.trim() === '' ? null : Number(sumInsured)
    if (
      !insurer.trim() ||
      !policyName.trim() ||
      !policyholder.trim() ||
      !Number.isFinite(premium) ||
      premium < 0 ||
      (cover !== null && (!Number.isFinite(cover) || cover < 0))
    ) {
      setErrorMessage(
        'Enter insurer, policy name, policyholder, and valid premium/cover amounts.',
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
        insurer: insurer.trim(),
        policy_name: policyName.trim(),
        policy_type: policyType,
        policy_number: policyNumber.trim() || null,
        policyholder: policyholder.trim(),
        covered_members: coveredMembers
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        nominee: nominee.trim() || null,
        sum_insured: cover,
        premium_amount: premium,
        premium_frequency: premiumFrequency,
        start_date: startDate || null,
        renewal_date: renewalDate || null,
        expiry_date: expiryDate || null,
        maturity_date: maturityDate || null,
        status,
        notes: notes.trim() || null,
        visibility,
        visible_to_user_ids:
          visibility === 'SELECTED_MEMBERS' ? visibleTo : [],
        updated_at: new Date().toISOString(),
      }
      const { error } = editingId
        ? await getBackend()
            .from('insurance_policies')
            .update(payload)
            .eq('id', editingId)
        : await getBackend().from('insurance_policies').insert(payload)
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage(editingId ? 'Insurance policy updated.' : 'Insurance policy added.')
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
      .from('insurance_policies')
      .delete()
      .eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Insurance policy removed.')
    if (editingId === id) resetForm()
    if (paymentPolicyId === id) setPaymentPolicyId(null)
    await load()
  }

  async function handleAddPayment(e: FormEvent, policyId: string) {
    e.preventDefault()
    setStatusMessage(null)
    setErrorMessage(null)
    const parsed = Number(paymentAmount)
    if (!Number.isFinite(parsed) || parsed <= 0 || !paymentDate) {
      setErrorMessage('Enter a positive payment amount and payment date.')
      return
    }
    setSavingPayment(true)
    try {
      const { error } = await getBackend().from('insurance_payments').insert({
        policy_id: policyId,
        family_id: familyId,
        amount: parsed,
        paid_on: paymentDate,
        method: paymentMethod.trim() || null,
        notes: paymentNotes.trim() || null,
      })
      if (error) {
        setErrorMessage(error.message)
        return
      }
      setStatusMessage('Insurance payment recorded.')
      setPaymentPolicyId(null)
      setPaymentAmount('')
      setPaymentDate(todayInput())
      setPaymentMethod('')
      setPaymentNotes('')
      await load()
    } finally {
      setSavingPayment(false)
    }
  }

  const paymentsByPolicy = useMemo(() => {
    const map = new Map<string, InsurancePayment[]>()
    for (const payment of payments) {
      const list = map.get(payment.policy_id) ?? []
      list.push(payment)
      map.set(payment.policy_id, list)
    }
    return map
  }, [payments])

  const annualPremiumTotal = useMemo(
    () =>
      policies
        .filter((policy) => policy.status === 'active')
        .reduce(
          (sum, policy) =>
            sum +
            annualizedPremium(
              Number(policy.premium_amount),
              policy.premium_frequency,
            ),
          0,
        ),
    [policies],
  )

  const lifeCoverTotal = useMemo(
    () =>
      policies
        .filter(
          (policy) => isLifePolicy(policy.policy_type) && policy.status === 'active',
        )
        .reduce((sum, policy) => sum + Number(policy.sum_insured ?? 0), 0),
    [policies],
  )

  const healthCoverTotal = useMemo(
    () =>
      policies
        .filter(
          (policy) =>
            isHealthPolicy(policy.policy_type) && policy.status === 'active',
        )
        .reduce((sum, policy) => sum + Number(policy.sum_insured ?? 0), 0),
    [policies],
  )

  const upcomingRenewals = policies.filter((policy) => {
    if (policy.status !== 'active') return false
    const days = daysUntil(policy.renewal_date)
    return days !== null && days >= 0 && days <= 30
  }).length

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Visible policies</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {policies.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            Annualized active premiums
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {formatCurrency(annualPremiumTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Life cover</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {formatCurrency(lifeCoverTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500">Term + life/savings</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">Health cover</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {formatCurrency(healthCoverTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-stone-500">
            Health + family floater
          </p>
        </div>
      </div>

      {upcomingRenewals > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          {upcomingRenewals} active{' '}
          {upcomingRenewals === 1 ? 'policy is' : 'policies are'} due for
          renewal within 30 days.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-amber-700" />
              <h2 className="text-base font-semibold text-stone-900">
                Insurance Policies
              </h2>
            </div>

            {canWrite && (
              <form
                onSubmit={handleSubmit}
                className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  {editingId ? 'Edit policy' : 'Add policy'}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Insurer
                    </label>
                    <input
                      type="text"
                      required
                      value={insurer}
                      onChange={(e) => setInsurer(e.target.value)}
                      placeholder="Family Mutual Insurance"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Policy name
                    </label>
                    <input
                      type="text"
                      required
                      value={policyName}
                      onChange={(e) => setPolicyName(e.target.value)}
                      placeholder="Family Term Life Plan"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Policy type
                    </label>
                    <select
                      value={policyType}
                      onChange={(e) =>
                        setPolicyType(e.target.value as PolicyType)
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    >
                      {POLICY_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {POLICY_TYPE_LABELS[type]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Policy number
                    </label>
                    <input
                      type="text"
                      value={policyNumber}
                      onChange={(e) => setPolicyNumber(e.target.value)}
                      placeholder="Sensitive · protected by visibility"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Policyholder
                    </label>
                    <input
                      type="text"
                      required
                      value={policyholder}
                      onChange={(e) => setPolicyholder(e.target.value)}
                      placeholder="Elena Rivera"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Covered members
                    </label>
                    <input
                      type="text"
                      value={coveredMembers}
                      onChange={(e) => setCoveredMembers(e.target.value)}
                      placeholder="Comma-separated names"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Nominee
                    </label>
                    <input
                      type="text"
                      value={nominee}
                      onChange={(e) => setNominee(e.target.value)}
                      placeholder="Nominee name"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Sum insured / cover ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sumInsured}
                      onChange={(e) => setSumInsured(e.target.value)}
                      placeholder="500000"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Premium amount ({currency})
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={premiumAmount}
                      onChange={(e) => setPremiumAmount(e.target.value)}
                      placeholder="1200"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Premium frequency
                    </label>
                    <select
                      value={premiumFrequency}
                      onChange={(e) =>
                        setPremiumFrequency(
                          e.target.value as PremiumFrequency,
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    >
                      {PREMIUM_FREQUENCIES.map((freq) => (
                        <option key={freq} value={freq}>
                          {PREMIUM_FREQUENCY_LABELS[freq]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as PolicyStatus)
                      }
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    >
                      {POLICY_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Start date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Renewal date
                    </label>
                    <input
                      type="date"
                      value={renewalDate}
                      onChange={(e) => setRenewalDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Expiry date
                    </label>
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Maturity date
                    </label>
                    <input
                      type="date"
                      value={maturityDate}
                      onChange={(e) => setMaturityDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Coverage notes / exclusions
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Waiting periods, exclusions, network notes..."
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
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
                        : 'Add Policy'}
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
                <p className="text-sm text-stone-500">
                  Loading insurance policies...
                </p>
              ) : policies.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No insurance policies yet. Insurance policies are private by
                  default until you choose to share them.
                </p>
              ) : (
                policies.map((policy) => {
                  const policyPayments =
                    paymentsByPolicy.get(policy.id) ?? []
                  const renewalDays = daysUntil(policy.renewal_date)
                  return (
                    <article
                      key={policy.id}
                      className="rounded-xl border border-stone-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-stone-900">
                              {policy.policy_name}
                            </p>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                              {POLICY_TYPE_LABELS[policy.policy_type]}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                policy.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-stone-100 text-stone-600'
                              }`}
                            >
                              {policy.status}
                            </span>
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                              {VISIBILITY_LABELS[policy.visibility]}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-stone-500">
                            {policy.insurer} · Policyholder:{' '}
                            {policy.policyholder}
                            {policy.policy_number
                              ? ` · #${policy.policy_number}`
                              : ''}
                          </p>
                          <p className="mt-1 text-xs text-stone-500">
                            Premium {formatCurrency(Number(policy.premium_amount))}{' '}
                            {PREMIUM_FREQUENCY_LABELS[policy.premium_frequency].toLowerCase()}
                            {policy.sum_insured !== null
                              ? ` · Cover ${formatCurrency(Number(policy.sum_insured))}`
                              : ''}
                          </p>
                          <p className="mt-1 text-xs text-stone-500">
                            {policy.renewal_date
                              ? `Renews ${formatDate(policy.renewal_date)}${
                                  renewalDays !== null &&
                                  renewalDays >= 0 &&
                                  renewalDays <= 30
                                    ? ` (in ${renewalDays}d)`
                                    : ''
                                }`
                              : 'No renewal date'}
                            {policy.nominee ? ` · Nominee: ${policy.nominee}` : ''}
                            {policy.covered_members.length > 0
                              ? ` · Covered: ${policy.covered_members.join(', ')}`
                              : ''}
                          </p>
                          {policy.notes && (
                            <p className="mt-1 text-xs text-stone-500">
                              Notes: {policy.notes}
                            </p>
                          )}
                        </div>
                        {canWrite && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${policy.policy_name}`}
                              onClick={() => startEdit(policy)}
                              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${policy.policy_name}`}
                              onClick={() => void handleDelete(policy.id)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 border-t border-stone-100 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Payment history ({policyPayments.length})
                          </p>
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() =>
                                setPaymentPolicyId(
                                  paymentPolicyId === policy.id
                                    ? null
                                    : policy.id,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              {paymentPolicyId === policy.id
                                ? 'Close'
                                : 'Record payment'}
                            </button>
                          )}
                        </div>

                        {policyPayments.length > 0 && (
                          <ul className="mt-2 space-y-1.5">
                            {policyPayments.map((payment) => (
                              <li
                                key={payment.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600"
                              >
                                <span>
                                  {formatDate(payment.paid_on)}
                                  {payment.method
                                    ? ` · ${payment.method}`
                                    : ''}
                                  {payment.notes ? ` · ${payment.notes}` : ''}
                                </span>
                                <span className="font-medium text-stone-800">
                                  {formatCurrency(Number(payment.amount))}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {canWrite && paymentPolicyId === policy.id && (
                          <form
                            onSubmit={(e) => void handleAddPayment(e, policy.id)}
                            className="mt-3 space-y-2 rounded-lg border border-stone-200 bg-stone-50/70 p-3"
                          >
                            <div className="grid gap-2 sm:grid-cols-3">
                              <input
                                type="number"
                                required
                                min="0.01"
                                step="0.01"
                                value={paymentAmount}
                                onChange={(e) =>
                                  setPaymentAmount(e.target.value)
                                }
                                placeholder={`${t('Amount')} (${currency})`}
                                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="date"
                                required
                                value={paymentDate}
                                onChange={(e) =>
                                  setPaymentDate(e.target.value)
                                }
                                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                value={paymentMethod}
                                onChange={(e) =>
                                  setPaymentMethod(e.target.value)
                                }
                                placeholder="Method (optional)"
                                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <input
                                type="text"
                                value={paymentNotes}
                                onChange={(e) =>
                                  setPaymentNotes(e.target.value)
                                }
                                placeholder="Notes (optional)"
                                className="min-w-[200px] flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                              />
                              <button
                                type="submit"
                                disabled={savingPayment}
                                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                              >
                                {savingPayment ? 'Saving...' : 'Save Payment'}
                              </button>
                            </div>
                          </form>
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
            Insurance policies default to private visibility. Policy numbers,
            nominee details, and coverage notes are only returned to members
            allowed by the backend's row-level security policies.
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5 text-xs text-stone-600">
            Life cover and health cover are summarized separately. Coverage
            amounts from unrelated policy types are never combined into a single
            total.
          </div>
        </aside>
      </div>
    </div>
  )
}
