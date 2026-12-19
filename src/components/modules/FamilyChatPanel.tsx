import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  CheckCheck,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  Smile,
  Trash2,
} from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { useRegion } from '../Region'
import type { FamilyMemberRow, FamilyNote, UserProfile } from '../../types/family'

export const CHAT_NOTE_TITLE = '__chat__'

interface FamilyChatPanelProps {
  familyId: string
  familyName: string
  userId: string
  members: FamilyMemberRow[]
  memberProfiles: Record<string, UserProfile>
  canWrite: boolean
  isAdmin: boolean
  onError: (msg: string) => void
}

const SENDER_COLORS = [
  'text-amber-800',
  'text-emerald-800',
  'text-sky-800',
  'text-violet-800',
  'text-rose-800',
]

const QUICK_REPLIES = [
  'On my way home!',
  'Need anything from the store?',
  'Dinner at 7:30 PM works for me',
  'Added a new memory to Our Journey!',
]

const QUICK_EMOJIS = ['❤️', '😂', '👍', '🙏', '🎉', '🏡', '🍽️', '✨']

function senderColorFor(userId: string): string {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0
  }
  return SENDER_COLORS[hash % SENDER_COLORS.length]
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'FM'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatTime(iso: string, locale: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
}

function formatDateLabel(iso: string, locale: string, t: ReturnType<typeof useRegion>['t']): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return t('Today')
  if (d.toDateString() === yesterday.toDateString()) return t('Yesterday')
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function FamilyChatPanel({
  familyId,
  familyName,
  userId,
  members,
  memberProfiles,
  canWrite,
  isAdmin,
  onError,
}: FamilyChatPanelProps) {
  const { t, locale } = useRegion()
  const [messages, setMessages] = useState<FamilyNote[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [showEmojis, setShowEmojis] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const loadMessages = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      const { data, error } = await getBackend()
        .from('family_notes')
        .select('*')
        .eq('family_id', familyId)
        .eq('title', CHAT_NOTE_TITLE)
        .eq('visibility', 'SHARED')
        .order('created_at', { ascending: true })
        .limit(200)
      if (error) {
        if (!silent) onError(error.message)
      } else {
        setMessages((data ?? []) as FamilyNote[])
      }
      setLoading(false)
      setRefreshing(false)
    },
    [familyId, onError],
  )

  useEffect(() => {
    void loadMessages(false)
    const timer = window.setInterval(() => {
      void loadMessages(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [loadMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  const grouped = useMemo(() => {
    const out: { label: string; items: FamilyNote[] }[] = []
    for (const msg of messages) {
      const label = formatDateLabel(msg.created_at, locale, t)
      const last = out[out.length - 1]
      if (!last || last.label !== label) {
        out.push({ label, items: [msg] })
      } else {
        last.items.push(msg)
      }
    }
    return out
  }, [messages, locale, t])

  async function handleSend(text: string) {
    const body = text.trim()
    if (!body || !canWrite || sending) return
    setSending(true)
    setShowEmojis(false)
    const { error } = await getBackend().from('family_notes').insert({
      family_id: familyId,
      title: CHAT_NOTE_TITLE,
      body,
      visibility: 'SHARED',
    })
    setSending(false)
    if (error) {
      onError(error.message)
      return
    }
    setDraft('')
    await loadMessages(true)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    void handleSend(draft)
  }

  async function handleDelete(id: string) {
    const { error } = await getBackend()
      .from('family_notes')
      .delete()
      .eq('id', id)
    if (error) {
      onError(error.message)
      return
    }
    await loadMessages(true)
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-200px)] min-h-[520px] max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-md">
      {/* WhatsApp-style Group Header */}
      <div className="flex items-center justify-between gap-3 bg-[#1C2520] px-5 py-3.5 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">
            {initialsFor(familyName)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold leading-tight">
              {familyName} — {t('Family Chat')}
            </h2>
            <p className="truncate text-[11px] text-emerald-200/90">
              {members.length} family member{members.length === 1 ? '' : 's'} ·
              Auto-syncs every 5s · RLS private group
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-emerald-200 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected
          </span>
          <button
            type="button"
            onClick={() => void loadMessages(false)}
            aria-label="Refresh messages"
            className="rounded-lg border border-white/20 p-1.5 text-stone-200 transition hover:bg-white/10 hover:text-white"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Chat Wallpaper Message Feed */}
      <div className="bg-heirloom-grid flex-1 space-y-4 overflow-y-auto bg-[#F4EFE6] px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[11px] text-amber-950 shadow-xs">
          <Lock className="mr-1 inline h-3 w-3 text-amber-700" />
          Messages are restricted to active members of <strong>{familyName}</strong>{' '}
          via PostgreSQL Row-Level Security.
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-stone-500">
            Loading family conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto max-w-sm rounded-2xl border border-dashed border-stone-300 bg-white/80 p-6 text-center text-xs text-stone-600">
            No messages yet. Say hello to your family below!
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="space-y-2.5">
              <div className="flex justify-center">
                <span className="rounded-full bg-white/90 px-3 py-0.5 text-[10px] font-semibold text-stone-600 shadow-xs ring-1 ring-stone-200/70">
                  {group.label}
                </span>
              </div>

              {group.items.map((msg) => {
                const isMine = msg.created_by === userId
                const profile = memberProfiles[msg.created_by]
                const senderName =
                  profile?.display_name || profile?.email?.split('@')[0] || 'Family Member'
                const canDelete = canWrite && (isMine || isAdmin)

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMine && (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-stone-700 shadow-xs ring-1 ring-stone-200">
                        {initialsFor(senderName)}
                      </span>
                    )}

                    <div
                      className={`group relative max-w-[82%] rounded-2xl px-3.5 py-2 text-xs shadow-xs sm:max-w-[70%] ${
                        isMine
                          ? 'rounded-br-sm bg-[#D9F2D9] text-stone-900'
                          : 'rounded-bl-sm bg-white text-stone-900 ring-1 ring-stone-200/70'
                      }`}
                    >
                      {!isMine && (
                        <p className={`mb-0.5 text-[11px] font-bold ${senderColorFor(msg.created_by)}`}>
                          {senderName}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words leading-relaxed">
                        {msg.body}
                      </p>
                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-stone-500">
                        <span>{formatTime(msg.created_at, locale)}</span>
                        {isMine && <CheckCheck className="h-3.5 w-3.5 text-sky-600" />}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(msg.id)}
                            aria-label="Delete message"
                            className="ml-1 hidden text-stone-400 hover:text-red-700 group-hover:inline-flex"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      {canWrite ? (
        <div className="border-t border-stone-200 bg-stone-50 px-4 py-3">
          {showEmojis && (
            <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white p-2">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => `${d}${em}`)}
                  className="rounded-lg px-2 py-1 text-base transition hover:bg-amber-50"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_REPLIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void handleSend(q)}
                className="shrink-0 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-950"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEmojis((v) => !v)}
              aria-label="Toggle emoji bar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 hover:bg-amber-50 hover:text-amber-800"
            >
              <Smile className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message your family..."
              className="h-10 flex-1 rounded-full border border-stone-300 bg-white px-4 text-xs focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white shadow-xs transition hover:bg-emerald-900 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="border-t border-stone-200 bg-stone-100 px-4 py-3 text-center text-xs text-stone-600">
          <Lock className="mr-1 inline h-3.5 w-3.5 text-stone-500" />
          Viewer access — you can read the family chat, but only admins and
          adult members can send messages.
        </div>
      )}
    </div>
  )
}
