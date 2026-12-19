import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Feather, X } from 'lucide-react'
import { getBackend } from '../lib/backend'
import { languages, type Language } from '../lib/regional'
import { localDraft, selectedStories, type StorySource, type WritingTask } from '../lib/storytelling'
import { useRegion } from './Region'

interface Props {
  kind: 'memory' | 'yearbook' | 'letter'
  familyId?: string
  original: string
  entries?: StorySource[]
  onApply: (text: string) => void
}

export function WritingDesk(props: Props) {
  const [open, setOpen] = useState(false)
  const { t } = useRegion()
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="no-print inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100">
        <Feather size={15} /> {props.kind === 'yearbook' ? t('Write an introduction') : t('Writing desk')}
      </button>
      {open && createPortal(<Editor {...props} close={() => setOpen(false)} />, document.body)}
    </>
  )
}

function Editor({ kind, familyId, original, entries = [], onApply, close }: Props & { close: () => void }) {
  const { t, language, formatDate } = useRegion()
  const dialog = useRef<HTMLDialogElement>(null)
  const result = useRef<HTMLTextAreaElement>(null)
  const request = useRef<AbortController | null>(null)
  const [available, setAvailable] = useState(false)
  const [cloud, setCloud] = useState(false)
  const [task, setTask] = useState<WritingTask>(kind)
  const [target, setTarget] = useState<Language>(language)
  const [notes, setNotes] = useState(original)
  const [selected, setSelected] = useState<string[]>([])
  const [consent, setConsent] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fromYearbook = kind === 'yearbook' && task !== 'translate'
  const source = fromYearbook ? selectedStories(entries, selected) : notes
  const limit = 5000
  const ready = source.length <= limit && (!cloud || consent) &&
    (source.trim().length > 0 || (!cloud && task === 'reflect'))

  useEffect(() => {
    dialog.current?.showModal()
    const check = new AbortController()
    if (familyId) {
      fetch('/api/storytelling', { signal: check.signal, cache: 'no-store' })
        .then(res => res.ok ? res.json() : null)
        .then(data => setAvailable(data?.enabled === true))
        .catch(() => setAvailable(false))
    }
    return () => { check.abort(); request.current?.abort() }
  }, [familyId])

  function reset() {
    setDraft(null)
    setConsent(false)
    setError('')
  }

  async function generate() {
    if (!ready || loading) return
    setError('')
    if (!cloud) {
      if (task !== 'translate') setDraft(localDraft(task, target, source))
      return
    }
    if (!familyId || !available) return
    setLoading(true)
    const controller = new AbortController()
    request.current = controller
    try {
      const { data } = await getBackend().auth.getSession()
      if (!data.session?.access_token) {
        setError('Please sign in again before requesting a draft.')
        return
      }
      const res = await fetch('/api/storytelling', {
        method: 'POST', signal: controller.signal, redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ familyId, task, language: target, source, consent }),
      })
      const answer = await res.json()
      if (!res.ok || typeof answer.text !== 'string') {
        setError(answer.error || 'No draft received. Try again or use the local template.')
        return
      }
      setDraft(answer.text)
    } catch {
      setError('Could not reach the writing service. Your source text is unchanged.')
    } finally {
      setLoading(false)
      setConsent(false)
    }
  }

  const hasResult = draft !== null
  useEffect(() => {
    if (hasResult) result.current?.focus()
  }, [hasResult])

  const field = 'mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2.5 text-sm font-normal'
  return (
    <dialog ref={dialog} onClose={close} aria-label={t('Writing desk')}
      className="no-print m-auto max-h-[92dvh] w-[94vw] max-w-xl rounded-3xl bg-[#fffbf1] text-stone-900 shadow-xl backdrop:bg-stone-950/60">
      <div className="sticky top-0 flex items-center justify-between border-b border-amber-200 bg-[#fffbf1] px-5 py-4">
        <h2 className="font-display flex items-center gap-2 text-xl font-semibold"><Feather size={19} /> {t('Writing desk')}</h2>
        <button type="button" aria-label={t('Close')} onClick={() => dialog.current?.close()} className="p-2"><X size={18} /></button>
      </div>
      <div className="space-y-4 p-5 text-sm">
        <fieldset disabled={loading} className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[false, true].map(ai => (
              <button type="button" key={String(ai)} disabled={ai && !available} aria-pressed={cloud === ai}
                className="rounded-full border border-stone-300 px-3 py-2 text-xs font-semibold aria-pressed:bg-emerald-950 aria-pressed:text-white disabled:opacity-50"
                onClick={() => { if (cloud !== ai) { reset(); setTask(kind); setCloud(ai) } }}>
                {ai ? 'Amazon Bedrock' : t('On this device')}
              </button>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            {cloud ? 'Only the text below, writing task and language go to Amazon Bedrock. Check for private details first. Up to 10 attempts per day, resetting at midnight UTC.'
              : t('Local templates add structure without translating your words. Nothing is sent.')}
            {!available && (familyId ? ' Bedrock is unavailable.' : ' Demo mode is local only.')}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">{t('Writing task')}
              <select value={task} className={field} onChange={e => { reset(); setTask(e.target.value as WritingTask) }}>
                <option value={kind}>{kind === 'letter' ? t('Time capsule letter') : kind === 'yearbook' ? t('Yearbook introduction') : t('Family memory')}</option>
                {kind !== 'yearbook' && <option value="reflect">{t('Reflection questions')}</option>}
                {cloud && (kind !== 'yearbook' || original) && <option value="translate">{t('Translate')}</option>}
              </select>
            </label>
            <label className="text-xs font-semibold">{t('Language')}
              <select value={target} className={field} onChange={e => { reset(); setTarget(e.target.value as Language) }}>
                {Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </div>
          {fromYearbook && (
            <div className="max-h-40 space-y-2 overflow-auto rounded-xl border border-amber-200 bg-white p-3">
              {entries.filter(entry => entry.visibility === 'SHARED').map(entry => (
                <label key={entry.id} className="flex items-start gap-2 text-xs wrap-anywhere">
                  <input type="checkbox" checked={selected.includes(entry.id)} onChange={e => {
                    reset()
                    setSelected(e.target.checked ? [...selected, entry.id] : selected.filter(id => id !== entry.id))
                  }} />
                  {formatDate(entry.date)} · {entry.title}
                </label>
              ))}
            </div>
          )}
          <label className="block text-xs font-semibold">{cloud ? t('Text to send') : t('Your notes')}
            <textarea rows={4} className={field} value={source} readOnly={fromYearbook}
              placeholder={fromYearbook ? 'Select shared memories above.' : 'A sound, a place, a line someone said...'}
              onChange={e => { reset(); setNotes(e.target.value) }} />
            <span className={source.length > limit ? 'text-red-800' : 'text-stone-500'}>{source.length} / {limit}</span>
          </label>
          {cloud && (
            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
              {t('I agree to send this text to Amazon Bedrock for this draft.')}
            </label>
          )}
          <button type="button" disabled={!ready} onClick={generate} className="rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {loading ? t('Please wait...') : cloud ? t('Generate draft') : t('Preview template')}
          </button>
        </fieldset>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        {draft !== null && (
          <div className="space-y-3 border-t border-amber-200 pt-4">
            <label className="block text-xs font-semibold">{t('Review and edit')}
              <textarea ref={result} rows={6} className={field} value={draft} onChange={e => setDraft(e.target.value)} />
            </label>
            <p className="text-xs text-stone-600">
              {task === 'reflect' ? 'Questions will be appended to your notes.' : 'This replaces the current draft, not a saved record.'}
              {' '}Check the wording and facts before you save or print.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={loading || !draft.trim() || (kind === 'letter' && (task === 'reflect' ? notes.length + 2 : 0) + draft.length > limit)}
                onClick={() => { onApply(task === 'reflect' ? [notes.trim(), draft.trim()].filter(Boolean).join('\n\n') : draft.trim()); close() }}
                className="rounded-xl bg-amber-800 px-4 py-2 font-semibold text-white disabled:opacity-50">{t('Use draft')}</button>
              <button type="button" onClick={reset} disabled={loading}>{t('Discard')}</button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
