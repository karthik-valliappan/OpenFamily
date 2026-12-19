import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import { getBackend } from '../lib/backend'
import { captureRecord } from '../lib/captureRecord'
import { todayInput } from '../lib/finance'
import { parseSmartCapture, type CaptureDraft } from '../lib/smartCapture'
import { symbols, type Currency } from '../lib/regional'
import { useRegion } from './Region'

interface Props {
  currency: Currency
  familyId: string
  familyName: string
  onSaved: (kind: CaptureDraft['kind'], count: number) => void
}

export function FamilyCapture({ familyId, familyName, currency, onSaved }: Props) {
  const { locale, formatCurrency, formatDate, t } = useRegion(currency)
  const examples = [t('Memory: Our first picnic by the lake'), `Paid ${symbols[currency]}42 for groceries`, 'Dentist tomorrow at 3pm', 'Buy apples, bread and milk']
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<CaptureDraft | null>(null)
  const [visibility, setVisibility] = useState<'PRIVATE' | 'SHARED'>('PRIVATE')
  const [day, setDay] = useState(todayInput)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  function review(value: string) {
    const result = parseSmartCapture(value, new Date(), currency, locale)
    setText(value)
    setDraft(result)
    setDay(todayInput())
    setVisibility('PRIVATE')
    setError(result ? '' : `Check the text, amount, date or time. Enter one amount in ${currency}, e.g. ${symbols[currency]}42.`)
  }

  async function save() {
    if (!draft || saving) return
    const { table, rows } = captureRecord(draft, familyId, day, visibility)
    if (rows.some(row => row.title.length > 160)) {
      setError('Shorten each grocery item to 160 characters or fewer.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const result = await getBackend().from(table).insert<(typeof rows)[number]>(rows)
      if (result.error) setError(result.error.message)
      else if (mounted.current) onSaved(draft.kind, rows.length)
    } catch {
      setError('Could not confirm the save. Check your family space before retrying.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Wand2 size={17} /> {t('Smart Capture')}</h2>
      <p className="mt-1 text-xs text-stone-600">Turn a note into a memory, expense, event or grocery list. Previewed on this device.</p>
      <fieldset disabled={saving} className="mt-3 min-w-0 space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          {examples.map(example => (
            <button key={example} type="button" onClick={() => review(example)} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs hover:bg-amber-100">{example}</button>
          ))}
        </div>
        <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); review(text) }}>
          <input aria-label="Family note" required maxLength={2000} value={text} onChange={e => {
            setText(e.target.value)
            setDraft(null)
            setError('')
          }} placeholder={t('What happened today?')} className="min-w-0 flex-auto rounded-xl border border-stone-300 bg-white px-3 py-2" />
          <button className="rounded-xl bg-stone-900 px-4 py-2 text-white">{t('Preview')}</button>
        </form>
        {draft && (
          <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-amber-200">
            <p className="font-semibold wrap-anywhere">
              {draft.kind === 'expense' ? `${formatCurrency(draft.amount)} (${currency}) · ${draft.category}`
                : draft.kind === 'event' ? `${draft.title} · ${formatDate(draft.date)} · ${draft.time}` : draft.summary}
            </p>
            <p className="wrap-anywhere">{draft.kind === 'grocery' ? draft.items.join(' / ') :
              draft.kind === 'memory' ? draft.story : draft.kind === 'expense' ? `${draft.title} · Paid by you` : draft.category}</p>
            {(draft.kind === 'expense' || draft.kind === 'memory') && (
              <label className="block">{t('Date')} <input type="date" value={day} onChange={e => setDay(e.target.value)} /></label>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {draft.kind === 'grocery' ? <strong>Shared with {familyName}</strong> : (
                <select aria-label="Visibility" value={visibility} onChange={e => setVisibility(e.target.value === 'PRIVATE' ? 'PRIVATE' : 'SHARED')} className="max-w-full rounded-lg border border-stone-300 p-2">
                  <option value="PRIVATE">{t('Only me')}</option>
                  <option value="SHARED">{t('Share with family')} · {familyName}</option>
                </select>
              )}
              <button type="button" disabled={!day} onClick={save} className="rounded-xl bg-emerald-800 px-4 py-2 text-white disabled:opacity-60">{saving ? t('Please wait...') : t('Confirm & Save')}</button>
              <button type="button" onClick={() => { setDraft(null); setError('') }}>{t('Discard')}</button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </fieldset>
    </section>
  )
}
