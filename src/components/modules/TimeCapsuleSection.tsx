import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { Gift, Lock, Plus, Sparkles, Unlock } from 'lucide-react'
import { daysUntil, todayInput } from '../../lib/finance'
import { useRegion } from '../Region'
import { WritingDesk } from '../WritingDesk'

export interface TimeCapsule {
  id: string
  title: string
  recipient: string
  author: string
  unlockDate: string
  message: string
  opened: boolean
  sealEmoji: string
}

interface TimeCapsuleSectionProps {
  familyId?: string
  canWrite: boolean
  capsules: TimeCapsule[]
  setCapsules: Dispatch<SetStateAction<TimeCapsule[]>>
  storage?: {
    seal: (letter: Pick<TimeCapsule, 'title' | 'recipient' | 'unlockDate' | 'message'>) => Promise<TimeCapsule>
    read: (id: string) => Promise<string>
  }
}

export function TimeCapsuleSection({
  familyId,
  canWrite,
  capsules,
  setCapsules,
  storage,
}: TimeCapsuleSectionProps) {
  const { formatDate } = useRegion()
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [recipient, setRecipient] = useState('Future Us')
  const [unlockDate, setUnlockDate] = useState(() => {
    const next = new Date()
    next.setFullYear(next.getFullYear() + 1)
    return todayInput(next)
  })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])
  const today = storage ? now.toISOString().slice(0, 10) : todayInput(now)

  async function handleSeal(e: FormEvent) {
    e.preventDefault()
    if (busy || !title.trim() || !message.trim()) return
    setError('')
    setBusy(true)
    const letter = { title: title.trim(), recipient: recipient.trim() || 'Future Us', unlockDate, message: message.trim() }
    try {
      const saved = storage ? await storage.seal(letter) : {
        ...letter, id: `cap-${Date.now()}`, author: 'Elena Rivera', opened: false, sealEmoji: '💌',
      }
      setCapsules(prev => [saved, ...prev])
      setTitle('')
      setMessage('')
      setShowForm(false)
    } catch {
      setError('Could not confirm the seal. Check your letters before trying again.')
    } finally {
      setBusy(false)
    }
  }

  async function openLetter(cap: TimeCapsule) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const body = storage ? await storage.read(cap.id) : cap.message
      setCapsules(prev => prev.map(c => c.id === cap.id ? { ...c, opened: true, message: body } : c))
    } catch {
      setError('This letter is not available yet. Check the unlock date or refresh the page.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="no-print space-y-4 rounded-3xl border border-amber-200/90 bg-gradient-to-br from-[#FFFDF9] via-amber-50/50 to-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-950">
            <Gift className="h-3 w-3 text-amber-700" />
            Personal Expression · Family Time Capsules
          </span>
          <h3 className="font-display mt-1.5 text-xl font-semibold text-[#1C2520]">
            Sealed Letters for Tomorrow
          </h3>
          <p className="text-xs text-stone-600">
            Write a note today and lock it until a future birthday, anniversary,
            or milestone. {storage ? 'All family members see the envelope now and can read the letter from midnight UTC on the chosen date. The recipient is a dedication, not an access limit. Sealed letters cannot be edited.' : 'Demo letters last until you refresh or leave the demo.'}
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setShowForm((v) => !v)}
            className="no-print inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <Plus className="h-3.5 w-3.5" />
            {showForm ? 'Close' : 'Seal New Capsule'}
          </button>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {showForm && canWrite && (
        <form
          onSubmit={handleSeal}
          className="no-print space-y-3 rounded-2xl border border-amber-200 bg-white p-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              disabled={busy}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Capsule title (e.g. For Our 10th Year)"
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              value={recipient}
              disabled={busy}
              maxLength={100}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="To (e.g. Future Us, Nora)"
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              required
              type="date"
              disabled={busy}
              min={today}
              aria-label="Unlock date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <textarea
            required
            rows={2}
            disabled={busy}
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write something heartfelt to open on that day..."
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
          />
          {!busy && <div><WritingDesk kind="letter" familyId={familyId} original={message} onApply={setMessage} /></div>}
          <button
            type="submit"
            disabled={busy || !title.trim() || !message.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Lock className="h-3.5 w-3.5" />
            Seal Until {formatDate(unlockDate)}
          </button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {capsules.map((cap) => {
          const remaining = storage
            ? (Date.parse(cap.unlockDate) - Date.parse(today)) / 86400000
            : daysUntil(cap.unlockDate)
          const ready = remaining !== null && remaining <= 0

          return (
            <div
              key={cap.id}
              className={`rounded-2xl border p-5 text-xs transition ${
                cap.opened
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : ready
                    ? 'border-amber-400 bg-amber-50/90 shadow-sm'
                    : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-base shadow-xs ring-1 ring-amber-200">
                    {cap.sealEmoji}
                  </span>
                  <div>
                    <h4 className="font-bold text-stone-900">{cap.title}</h4>
                    <p className="text-[11px] text-stone-500">
                      To <strong>{cap.recipient}</strong> · From {cap.author}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    cap.opened
                      ? 'bg-emerald-100 text-emerald-900'
                      : ready
                        ? 'bg-amber-700 text-white'
                        : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {cap.opened ? (
                    <>
                      <Unlock className="h-3 w-3" /> Opened
                    </>
                  ) : ready ? (
                    <>
                      <Sparkles className="h-3 w-3" /> Ready!
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" /> {remaining}d left
                    </>
                  )}
                </span>
              </div>

              {cap.opened ? (
                <p className="mt-3 whitespace-pre-line rounded-xl bg-white p-3.5 text-xs italic leading-relaxed text-stone-700 ring-1 ring-emerald-200/70">
                  “{cap.message}”
                </p>
              ) : ready ? (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/90 p-3 ring-1 ring-amber-300">
                  <span className="text-[11px] font-medium text-amber-950">
                    Unlock date reached ({formatDate(cap.unlockDate)}).
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void openLetter(cap)}
                    className="rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
                  >
                    Break Seal &amp; Read
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-[11px] text-stone-500 ring-1 ring-stone-200/70">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                  Sealed safely until <strong>{formatDate(cap.unlockDate)}</strong>.
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
