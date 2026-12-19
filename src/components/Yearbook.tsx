import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Printer, X } from 'lucide-react'
import { useRegion } from './Region'
import { WritingDesk } from './WritingDesk'
import type { StorySource } from '../lib/storytelling'

interface Props {
  family: string
  familyId?: string
  entries: StorySource[]
  canWrite: boolean
}

export function Yearbook({ family, familyId, entries, canWrite }: Props) {
  const { t, formatDate } = useRegion()
  const [year, setYear] = useState('')
  const [dedication, setDedication] = useState('')
  const [introductions, setIntroductions] = useState<Record<string, string>>({})
  const introduction = introductions[year] ?? ''
  function setIntroduction(text: string) {
    setIntroductions(prev => ({ ...prev, [year]: text }))
  }
  const dialog = useRef<HTMLDialogElement>(null)
  const shared = entries.filter(item => item.visibility === 'SHARED')
  const years = [...new Set(shared.map(item => item.date.slice(0, 4)))].sort().reverse()
  const stories = shared.filter(item => item.date.startsWith(`${year}-`))
    .sort((a, b) => a.date.localeCompare(b.date))

  useEffect(() => {
    if (year && !dialog.current?.open) dialog.current?.showModal()
  }, [year])

  if (!years.length) return null
  return (
    <>
      <button type="button" onClick={() => setYear(years[0])} className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
        <BookOpen size={16} /> {t('Family yearbook')}
      </button>
      {year && createPortal(
        <dialog ref={dialog} className="yearbook m-auto max-h-[92dvh] w-[94vw] max-w-2xl rounded-3xl bg-[#fffbf1] text-stone-900 backdrop:bg-stone-950/70"
          aria-label={t('Family yearbook')} onClose={() => setYear('')}>
          <div className="no-print flex flex-wrap items-center gap-3 border-b border-amber-200 bg-white p-4">
            <select aria-label="Year" value={year} onChange={e => setYear(e.target.value)} className="rounded-xl border border-stone-300 p-2">
              {years.map(y => <option key={y}>{y}</option>)}
            </select>
            <button type="button" onClick={() => window.print()} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-white">
              <Printer size={15} /> {t('Print / Save PDF')}
            </button>
            <button type="button" aria-label={t('Close')} onClick={() => dialog.current?.close()}><X size={20} /></button>
            <input value={dedication} onChange={e => setDedication(e.target.value)} maxLength={160} placeholder={t('Add a dedication (optional)')} aria-label={t('Add a dedication (optional)')} className="w-full rounded-xl border border-stone-300 p-2 text-sm" />
            <p className="text-xs text-stone-600">{t('Only shared memories from this year are included. Private stories and letters stay out.')}</p>
            {canWrite && (
              <>
                <WritingDesk kind="yearbook" familyId={familyId} entries={stories} original={introduction} onApply={setIntroduction} />
                {introduction && <button type="button" className="text-xs underline" onClick={() => setIntroduction('')}>Remove introduction</button>}
                <p className="text-xs text-stone-600">The introduction is for this print or PDF only. It does not change saved memories.</p>
              </>
            )}
          </div>
          <div className="mx-5 my-7 border-y border-amber-500 py-9 text-center wrap-anywhere">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">{t('Our year together')}</p>
            <h2 className="font-display mt-4 text-4xl font-semibold text-emerald-950">{family}</h2>
            <p className="font-display mt-2 text-5xl italic text-amber-800">{year}</p>
            {dedication && <p className="font-display mt-5 italic">{dedication}</p>}
          </div>
          <div className="space-y-6 px-7 pb-9 sm:px-12">
            {canWrite && introduction && <p className="font-display whitespace-pre-line wrap-anywhere text-lg italic text-emerald-950">{introduction}</p>}
            {stories.map(item => (
              <article key={item.id} className="break-inside-avoid wrap-anywhere">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">{formatDate(item.date)}</p>
                <h3 className="font-display my-2 text-2xl font-semibold">{item.title}</h3>
                {item.story.trim() !== item.title.trim() && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700">{item.story}</p>
                )}
              </article>
            ))}
          </div>
        </dialog>, document.body,
      )}
    </>
  )
}
