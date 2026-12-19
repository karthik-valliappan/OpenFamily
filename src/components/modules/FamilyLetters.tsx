import { useEffect, useState } from 'react'
import { getBackend } from '../../lib/backend'
import type { UserProfile } from '../../types/family'
import { TimeCapsuleSection, type TimeCapsule } from './TimeCapsuleSection'

interface Props {
  familyId: string
  userId: string
  canWrite: boolean
  memberProfiles: Record<string, UserProfile>
}

interface Envelope {
  id: string
  created_by: string
  title: string
  recipient: string
  unlock_date: string
}

export function FamilyLetters({ familyId, userId, canWrite, memberProfiles }: Props) {
  const [capsules, setCapsules] = useState<TimeCapsule[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    async function load() {
      setState('loading')
      const { data, error } = await getBackend().from('family_capsules')
        .select('id,created_by,title,recipient,unlock_date')
        .eq('family_id', familyId).order('unlock_date')
      if (!current) return
      if (error) {
        setState('error')
        return
      }
      setCapsules(((data ?? []) as Envelope[]).map(row => ({
        id: row.id, title: row.title, recipient: row.recipient,
        author: row.created_by === userId ? 'You' : memberProfiles[row.created_by]?.display_name || 'Family member',
        unlockDate: row.unlock_date, message: '', opened: false, sealEmoji: '💌',
      })))
      setState('ready')
    }
    void load().catch(() => { if (current) setState('error') })
    return () => { current = false }
  }, [familyId, userId, memberProfiles, attempt])

  if (state === 'loading') return <p role="status">Loading family letters...</p>
  if (state === 'error') return (
    <p role="alert">Could not load time capsules. <button className="underline" onClick={() => setAttempt(n => n + 1)}>Retry</button></p>
  )
  return (
    <TimeCapsuleSection familyId={familyId} canWrite={canWrite} capsules={capsules} setCapsules={setCapsules}
      storage={{
        async seal({ title, recipient, unlockDate, message }) {
          const { data, error } = await getBackend().rpc('seal_family_capsule', {
            p_family_id: familyId, p_title: title, p_recipient: recipient,
            p_unlock_date: unlockDate, p_message: message,
          })
          if (error || typeof data !== 'string') throw new Error('Could not seal letter')
          return { id: data, title, recipient, unlockDate, author: 'You', message: '', opened: false, sealEmoji: '💌' }
        },
        async read(id) {
          const { data, error } = await getBackend().from('family_capsule_letters')
            .select('message').eq('capsule_id', id).single()
          if (error || !data?.message) throw new Error('Letter unavailable')
          return data.message
        },
      }}
    />
  )
}
