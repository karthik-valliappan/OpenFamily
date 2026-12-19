import { useEffect, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { getBackend } from '../lib/backend'
import { daysUntil, todayInput } from '../lib/finance'
import { useRegion } from './Region'

type Destination = 'bills' | 'insurance'
interface Reminder {
  id: string
  label: string
  date: string
  destination: Destination
}

export function FamilyReminders({ familyId, onOpen }: { familyId: string; onOpen: (tab: Destination) => void }) {
  const { t, formatDate } = useRegion()
  const [items, setItems] = useState<Reminder[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [day, setDay] = useState(todayInput)
  useEffect(() => {
    const timer = setInterval(() => setDay(todayInput()), 60000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    let active = true
    const end = new Date(`${day}T12:00:00`)
    end.setDate(end.getDate() + 30)
    const until = todayInput(end)
    const db = getBackend()
    Promise.all([
      db.from('recurring_bills').select('id,name,next_due_date,auto_pay').eq('family_id', familyId)
        .lte('next_due_date', until).order('next_due_date'),
      db.from('insurance_policies').select('id,policy_name,renewal_date').eq('family_id', familyId)
        .eq('status', 'active').lte('renewal_date', until).order('renewal_date'),
    ]).then(([bills, policies]) => {
      if (!active) return
      if (bills.error || policies.error) {
        setState('failed')
        return
      }
      const reminders: Reminder[] = [
        ...(bills.data ?? []).map(b => ({
          id: b.id, label: `${b.name}${b.auto_pay ? ' (auto-pay)' : ''}`, date: b.next_due_date, destination: 'bills' as const,
        })),
        ...(policies.data ?? []).map(p => ({
          id: p.id, label: `${p.policy_name} renewal`, date: p.renewal_date, destination: 'insurance' as const,
        })),
      ]
      setItems(reminders.sort((a, b) => a.date.localeCompare(b.date)))
      setState('ready')
    }).catch(() => { if (active) setState('failed') })
    return () => { active = false }
  }, [familyId, day])

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock size={17} /> Bills &amp; renewals</h2>
      <p className="mt-1 text-xs text-stone-600">Past dates and the next 30 days</p>
      {state === 'loading' ? <p role="status">Checking dates...</p> : state === 'failed' ? (
        <p role="alert" className="mt-3 text-xs text-red-800">Could not load reminders. Check Finances.</p>
      ) : !items.length ? (
        <p className="mt-3 text-xs text-stone-600">No upcoming bills or policy renewals on file.</p>
      ) : (
        <div className="mt-3 max-h-72 space-y-2 overflow-auto">
          {items.map(item => {
            const days = daysUntil(item.date) ?? 0
            return (
              <button key={item.id} type="button" onClick={() => onOpen(item.destination)}
                className="block w-full rounded-xl bg-white p-3 text-left text-xs shadow-xs hover:bg-amber-100">
                <strong className="block wrap-anywhere">{item.label}</strong>
                <span className={days < 0 ? 'text-red-800' : 'text-stone-600'}>
                  {formatDate(item.date)} · {days < 0 ? `${-days}d ago` : days === 0 ? t('Today') : `In ${days}d`}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
