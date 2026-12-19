import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Bell,
  BookHeart,
  Calendar,
  Check,
  Copy,
  FolderLock,
  Home,
  LogOut,
  MessageCircle,
  Plus,
  Settings,
  Shield,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react'
import { getBackend } from '../lib/backend'
import type { Currency } from '../lib/regional'
import { CurrencyField, RegionPicker, useRegion } from './Region'
import { FamilyCapture } from './FamilyCapture'
import { FamilyReminders } from './FamilyReminders'
import { FinancesView } from './finances/FinancesView'
import { CalendarTasksPanel } from './modules/CalendarTasksPanel'
import { FamilyChatPanel } from './modules/FamilyChatPanel'
import { FamilyLetters } from './modules/FamilyLetters'
import { JourneyPanel } from './modules/JourneyPanel'
import { VaultPanel } from './modules/VaultPanel'
import type {
  CreatedInvitation,
  Family,
  FamilyInvitationRow,
  FamilyMemberRow,
  FamilyNotification,
  FamilyRole,
  UserProfile,
} from '../types/family'

interface SessionUser {
  id: string
  email: string
  name?: string | null
}

interface FamilyDashboardProps {
  user: SessionUser
  initialInviteToken: string | null
  onClearInviteToken: () => void
  onSignedOut: () => void
}

export function FamilyDashboard({
  user,
  initialInviteToken,
  onClearInviteToken,
  onSignedOut,
}: FamilyDashboardProps) {
  const { t } = useRegion()
  const [tab, setTab] = useState<
    'home' | 'journey' | 'chat' | 'finances' | 'calendar' | 'vault' | 'settings'
  >('home')
  const [financeStart, setFinanceStart] = useState<'bills' | 'insurance' | 'expenses'>('expenses')
  function openFinances(start: typeof financeStart = 'expenses') {
    setFinanceStart(start)
    setTab('finances')
  }
  const [loading, setLoading] = useState(true)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [displayNameInput, setDisplayNameInput] = useState(user.name || '')
  const [bioInput, setBioInput] = useState('')

  const [families, setFamilies] = useState<Family[]>([])
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMemberRow[]>([])
  const [memberProfiles, setMemberProfiles] = useState<
    Record<string, UserProfile>
  >({})
  const [invitations, setInvitations] = useState<FamilyInvitationRow[]>([])
  const [notifications, setNotifications] = useState<FamilyNotification[]>([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [homeCounts, setHomeCounts] = useState({
    memories: 0,
    events: 0,
    pendingTasks: 0,
    documents: 0,
  })

  const [newFamilyName, setNewFamilyName] = useState('')
  const [newFamilyTagline, setNewFamilyTagline] = useState('')
  const [newCurrency, setNewCurrency] = useState<Currency>('USD')
  const [creatingFamily, setCreatingFamily] = useState(false)

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<FamilyRole>('adult_member')
  const [issuedInvite, setIssuedInvite] = useState<CreatedInvitation | null>(
    null,
  )
  const [copiedInvite, setCopiedInvite] = useState(false)

  const [manualToken, setManualToken] = useState(initialInviteToken ?? '')

  const selectedFamily =
    families.find((f) => f.id === selectedFamilyId) ?? families[0] ?? null

  const myMembership = members.find(
    (m) => m.user_id === user.id && m.status === 'active',
  )
  const isAdmin = myMembership?.role === 'family_admin'
  const canWriteFinance =
    isAdmin || myMembership?.role === 'adult_member'

  const loadFamilyDetails = useCallback(async (familyId: string) => {
    const backend = getBackend()
    const { data: memData, error: memErr } = await backend
      .from('family_members')
      .select('*')
      .eq('family_id', familyId)
      .eq('status', 'active')
      .order('joined_at', { ascending: true })

    if (memErr) {
      setErrorMessage(memErr.message)
      return
    }

    const activeMembers = (memData ?? []) as FamilyMemberRow[]
    setMembers(activeMembers)

    const userIds = activeMembers.map((m) => m.user_id)
    if (userIds.length > 0) {
      const { data: profData } = await backend
        .from('user_profiles')
        .select('*')
        .in('id', userIds)
      const map: Record<string, UserProfile> = {}
      for (const p of (profData ?? []) as UserProfile[]) {
        map[p.id] = p
      }
      setMemberProfiles(map)
    } else {
      setMemberProfiles({})
    }

    const [invRes, notifRes, memCountRes, evtCountRes, taskCountRes, docCountRes] =
      await Promise.all([
        backend
          .from('family_invitations')
          .select('*')
          .eq('family_id', familyId)
          .order('created_at', { ascending: false }),
        backend
          .from('family_notifications')
          .select('*')
          .eq('family_id', familyId)
          .order('created_at', { ascending: false })
          .limit(12),
        backend
          .from('family_memories')
          .select('id')
          .eq('family_id', familyId),
        backend
          .from('family_events')
          .select('id')
          .eq('family_id', familyId),
        backend
          .from('family_tasks')
          .select('id')
          .eq('family_id', familyId)
          .eq('is_completed', false),
        backend
          .from('family_documents')
          .select('id')
          .eq('family_id', familyId),
      ])
    setInvitations((invRes.data ?? []) as FamilyInvitationRow[])
    setNotifications((notifRes.data ?? []) as FamilyNotification[])
    setHomeCounts({
      memories: (memCountRes.data ?? []).length,
      events: (evtCountRes.data ?? []).length,
      pendingTasks: (taskCountRes.data ?? []).length,
      documents: (docCountRes.data ?? []).length,
    })
  }, [])

  const bootstrap = useCallback(async (preferredId?: string) => {
    setLoading(true)
    setErrorMessage(null)
    try {
      const backend = getBackend()

      const { data: existingProfile } = await backend
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      if (!existingProfile) {
        const { data: upserted, error: upsertErr } = await backend
          .from('user_profiles')
          .upsert(
            {
              id: user.id,
              display_name: user.name?.trim() || user.email.split('@')[0],
              email: user.email,
            },
            { onConflict: 'id' },
          )
          .select()
          .single()

        if (upsertErr) {
          setErrorMessage(upsertErr.message)
        } else if (upserted) {
          const p = upserted as UserProfile
          setProfile(p)
          setDisplayNameInput(p.display_name)
          setBioInput(p.bio ?? '')
        }
      } else {
        const p = existingProfile as UserProfile
        setProfile(p)
        setDisplayNameInput(p.display_name)
        setBioInput(p.bio ?? '')
      }

      const { data: famData, error: famErr } = await backend
        .from('families')
        .select('*')
        .order('created_at', { ascending: true })

      if (famErr) {
        setErrorMessage(famErr.message)
        return
      }

      const famList = (famData ?? []) as Family[]
      setFamilies(famList)

      if (famList.length > 0) {
        const targetId =
          preferredId && famList.some((f) => f.id === preferredId)
            ? preferredId
            : famList[0].id
        setSelectedFamilyId(targetId)
        await loadFamilyDetails(targetId)
      } else {
        setSelectedFamilyId(null)
        setMembers([])
        setInvitations([])
      }
    } finally {
      setLoading(false)
    }
  }, [loadFamilyDetails, user.email, user.id, user.name])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  async function handleSelectFamily(familyId: string) {
    setSelectedFamilyId(familyId)
    setIssuedInvite(null)
    await loadFamilyDetails(familyId)
  }

  async function handleCreateFamily(e: FormEvent) {
    e.preventDefault()
    if (!newFamilyName.trim()) return
    setCreatingFamily(true)
    setErrorMessage(null)
    setStatusMessage(null)
    try {
      const backend = getBackend()
      const { data, error } = await backend.rpc('create_family_in_currency', {
        p_currency: newCurrency,
        p_name: newFamilyName.trim(),
        p_tagline: newFamilyTagline.trim(),
      })
      if (error) {
        setErrorMessage(error.message)
        return
      }
      const created = data as Family
      setNewFamilyName('')
      setNewFamilyTagline('')
      setStatusMessage(`Created family "${created.name}".`)
      setNewCurrency('USD')
      await bootstrap(created.id)
    } finally {
      setCreatingFamily(false)
    }
  }

  async function handleAcceptInvitation(tokenValue: string) {
    const clean = tokenValue.trim()
    if (!clean) return
    setErrorMessage(null)
    setStatusMessage(null)
    const backend = getBackend()
    const { data, error } = await backend.rpc('accept_family_invitation', {
      p_token: clean,
    })
    if (error) {
      setErrorMessage(error.message)
      return
    }
    const rows = Array.isArray(data) ? data : [data]
    const joined = rows[0] as { family_id?: string; role?: string } | undefined
    setManualToken('')
    onClearInviteToken()
    setStatusMessage('Invitation accepted! Welcome to your family space.')
    if (joined?.family_id) {
      setSelectedFamilyId(joined.family_id)
    }
    await bootstrap(joined?.family_id ?? selectedFamilyId ?? undefined)
  }

  async function handleIssueInvite(e: FormEvent) {
    e.preventDefault()
    if (!selectedFamily || !inviteEmail.trim()) return
    setErrorMessage(null)
    setStatusMessage(null)
    const backend = getBackend()
    const { data, error } = await backend.rpc('create_family_invitation', {
      p_family_id: selectedFamily.id,
      p_invited_email: inviteEmail.trim(),
      p_role: inviteRole,
      p_expires_hours: 72,
    })
    if (error) {
      setErrorMessage(error.message)
      return
    }
    const rows = Array.isArray(data) ? data : [data]
    const created = rows[0] as CreatedInvitation | undefined
    if (created) {
      setIssuedInvite(created)
      setInviteEmail('')
      setCopiedInvite(false)
      await loadFamilyDetails(selectedFamily.id)
    }
  }

  async function handleRevokeInvite(invitationId: string) {
    if (!selectedFamily) return
    setErrorMessage(null)
    const backend = getBackend()
    const { error } = await backend
      .from('family_invitations')
      .update({ status: 'revoked' })
      .eq('id', invitationId)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    await loadFamilyDetails(selectedFamily.id)
  }

  async function handleRoleChange(memberId: string, role: FamilyRole) {
    if (!selectedFamily) return
    setErrorMessage(null)
    const backend = getBackend()
    const { error } = await backend
      .from('family_members')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', memberId)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Member role updated.')
    await loadFamilyDetails(selectedFamily.id)
  }

  async function handleRemoveMember(memberId: string) {
    if (!selectedFamily) return
    setErrorMessage(null)
    const backend = getBackend()
    const { error } = await backend
      .from('family_members')
      .update({ status: 'removed', updated_at: new Date().toISOString() })
      .eq('id', memberId)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setStatusMessage('Member removed from family.')
    await loadFamilyDetails(selectedFamily.id)
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    if (!profile) return
    setErrorMessage(null)
    setStatusMessage(null)
    const backend = getBackend()
    const { data, error } = await backend
      .from('user_profiles')
      .update({
        display_name: displayNameInput.trim() || profile.display_name,
        bio: bioInput.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select()
      .single()

    if (error) {
      setErrorMessage(error.message)
      return
    }
    setProfile(data as UserProfile)
    setStatusMessage('Profile saved.')
    if (selectedFamily) {
      await loadFamilyDetails(selectedFamily.id)
    }
  }

  async function handleSignOut() {
    await getBackend().auth.signOut()
    onSignedOut()
  }

  function inviteLinkFor(token: string) {
    return `${window.location.origin}/?invite=${encodeURIComponent(token)}`
  }

  async function copyInviteLink(token: string) {
    await navigator.clipboard.writeText(inviteLinkFor(token))
    setCopiedInvite(true)
  }

  async function handleMarkNotificationRead(id: string) {
    const { error } = await getBackend()
      .from('family_notifications')
      .update({ is_read: true })
      .eq('id', id)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    )
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <header className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white">
              <BookHeart className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-stone-900">
                OpenFamily
              </span>
              <p className="text-xs text-stone-500">
                Signed in as {profile?.display_name ?? user.email}
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <RegionPicker currency={selectedFamily?.currency} />
            {families.length > 0 && (
              <select
                aria-label="Selected family"
                value={selectedFamily?.id ?? ''}
                onChange={(e) => void handleSelectFamily(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800"
              >
                {families.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} · {f.currency}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setTab('home')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'home'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              {t('Our Home')}
            </button>

            <button
              type="button"
              onClick={() => setTab('journey')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'journey'
                  ? 'bg-amber-700 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <BookHeart className="h-3.5 w-3.5" />
              {t('Our Journey')}
            </button>

            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'chat'
                  ? 'bg-emerald-800 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {t('Family Chat')}
            </button>

            <button
              type="button"
              onClick={() => openFinances()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'finances'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              {t('Finances & Insurance')}
            </button>

            <button
              type="button"
              onClick={() => setTab('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'calendar'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {t('Calendar & Tasks')}
            </button>

            <button
              type="button"
              onClick={() => setTab('vault')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'vault'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <FolderLock className="h-3.5 w-3.5" />
              {t('Our Vault')}
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === 'settings'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              {t('Family & Roles')}
            </button>

            {selectedFamily && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setShowNotifs((v) => !v)}
                  className="relative inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-100"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-700 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {showNotifs && (
                  <div className="absolute right-0 top-10 z-40 w-72 rounded-2xl border border-stone-200 bg-white p-3 shadow-lg">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-2 text-xs font-semibold text-stone-900">
                      <span>Family Notifications</span>
                      <button
                        type="button"
                        onClick={() => setShowNotifs(false)}
                        className="text-stone-400 hover:text-stone-700"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-stone-500">
                        All caught up — no notifications yet.
                      </p>
                    ) : (
                      <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto text-xs">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className={`rounded-xl border p-2.5 ${
                              n.is_read
                                ? 'border-stone-100 bg-stone-50 text-stone-500'
                                : 'border-amber-200 bg-amber-50/60 text-stone-900'
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            {n.body && <p className="mt-0.5 text-[11px]">{n.body}</p>}
                            {!n.is_read && (
                              <button
                                type="button"
                                onClick={() => void handleMarkNotificationRead(n.id)}
                                className="mt-1 text-[10px] font-semibold text-amber-800 hover:underline"
                              >
                                Mark as read
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('Sign Out')}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMessage}
          </div>
        )}

        {(initialInviteToken || families.length === 0) && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6">
            <h2 className="text-sm font-semibold text-amber-950">
              Accept a Family Invitation
            </h2>
            <p className="mt-1 text-xs text-amber-900">
              Paste an invitation token (or open your invitation link) while
              signed in with the invited email address.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste invitation token"
                className="min-w-[260px] flex-1 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => void handleAcceptInvitation(manualToken)}
                className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
              >
                Accept Invitation
              </button>
            </div>
          </section>
        )}

        {loading ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
            Loading your family space...
          </div>
        ) : !selectedFamily ? (
          <section className="mx-auto max-w-lg rounded-2xl border border-stone-200 bg-white p-7">
            <h2 className="text-lg font-bold text-stone-900">
              {t('Create Your Family Space')}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Start your shared digital home. You will become the family
              administrator and can invite other members securely.
            </p>
            <form onSubmit={handleCreateFamily} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  {t('Family Name')}
                </label>
                <input
                  type="text"
                  required
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                  placeholder="The Rivera-Chen Family"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  {t('Family Tagline (Optional)')}
                </label>
                <input
                  type="text"
                  value={newFamilyTagline}
                  onChange={(e) => setNewFamilyTagline(e.target.value)}
                  placeholder="Our shared home and journey"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <CurrencyField value={newCurrency} onChange={setNewCurrency} />
              <button
                type="submit"
                disabled={creatingFamily}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {creatingFamily ? t('Please wait...') : t('Create Family')}
              </button>
            </form>
          </section>
        ) : tab === 'journey' ? (
          <div className="space-y-6" key={selectedFamily.id}>
            <JourneyPanel
              familyId={selectedFamily.id}
              familyName={selectedFamily.name}
              userId={user.id}
              canWrite={canWriteFinance}
              isAdmin={isAdmin}
              onError={setErrorMessage}
            />
            <FamilyLetters
              familyId={selectedFamily.id}
              userId={user.id}
              memberProfiles={memberProfiles}
              canWrite={canWriteFinance}
            />
          </div>
        ) : tab === 'chat' ? (
          <FamilyChatPanel
            key={selectedFamily.id}
            familyId={selectedFamily.id}
            familyName={selectedFamily.name}
            userId={user.id}
            members={members}
            memberProfiles={memberProfiles}
            canWrite={canWriteFinance}
            isAdmin={isAdmin}
            onError={setErrorMessage}
          />
        ) : tab === 'calendar' ? (
          <CalendarTasksPanel
            key={selectedFamily.id}
            familyId={selectedFamily.id}
            userId={user.id}
            canWrite={canWriteFinance}
            isAdmin={isAdmin}
            onError={setErrorMessage}
          />
        ) : tab === 'vault' ? (
          <VaultPanel
            key={selectedFamily.id}
            familyId={selectedFamily.id}
            userId={user.id}
            canWrite={canWriteFinance}
            isAdmin={isAdmin}
            onError={setErrorMessage}
          />
        ) : tab === 'finances' ? (
          <FinancesView
            currency={selectedFamily.currency}
            initialTab={financeStart}
            key={selectedFamily.id}
            familyId={selectedFamily.id}
            user={{ id: user.id, email: user.email }}
            members={members}
            memberProfiles={memberProfiles}
            canWrite={canWriteFinance}
            setStatusMessage={setStatusMessage}
            setErrorMessage={setErrorMessage}
          />
        ) : tab === 'home' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-5 lg:col-span-2">
              <div className="rounded-3xl bg-gradient-to-br from-[#1C2520] to-stone-800 p-7 text-white shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                      <Shield className="h-3.5 w-3.5" />
                      Role: {myMembership?.role ?? 'member'}
                    </span>
                    <h1 className="font-display mt-2.5 text-3xl font-semibold text-white">
                      {selectedFamily.name}
                    </h1>
                    {selectedFamily.tagline && (
                      <p className="mt-1 text-sm text-stone-300">
                        {selectedFamily.tagline}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('settings')}
                    className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    Manage Members &amp; Invites
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Memories</p>
                    <p className="font-display mt-0.5 text-2xl font-semibold">
                      {homeCounts.memories}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Events</p>
                    <p className="font-display mt-0.5 text-2xl font-semibold">
                      {homeCounts.events}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Open Tasks</p>
                    <p className="font-display mt-0.5 text-2xl font-semibold">
                      {homeCounts.pendingTasks}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Vault Docs</p>
                    <p className="font-display mt-0.5 text-2xl font-semibold">
                      {homeCounts.documents}
                    </p>
                  </div>
                </div>
              </div>

              {canWriteFinance && (
                <FamilyCapture
                  currency={selectedFamily.currency}
                  key={selectedFamily.id}
                  familyId={selectedFamily.id}
                  familyName={selectedFamily.name}
                  onSaved={(destination, count) => {
                    setHomeCounts(prev => ({
                      ...prev,
                      memories: prev.memories + (destination === 'memory' ? 1 : 0),
                      events: prev.events + (destination === 'event' ? 1 : 0),
                      pendingTasks: prev.pendingTasks + (destination === 'grocery' ? count : 0),
                    }))
                    setStatusMessage('Saved to your family space.')
                    if (destination === 'expense') openFinances()
                    else setTab(destination === 'memory' ? 'journey' : 'calendar')
                  }}
                />
              )}

              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <h2 className="text-base font-semibold text-stone-900">
                  Family Modules
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  All 6 core modules — Our Journey, Finances &amp; Insurance,
                  Calendar, Tasks, Our Space, and Our Vault — are live on AWS
                  Amplify Gen 3 with PostgreSQL RLS.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setTab('journey')}
                    className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-left transition hover:bg-amber-100/70"
                  >
                    <BookHeart className="h-5 w-5 text-amber-700" />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {t('Our Journey')}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Milestones &amp; albums
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFinances()}
                    className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-left transition hover:bg-stone-100"
                  >
                    <Wallet className="h-5 w-5 text-amber-700" />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {t('Finances & Insurance')}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Budgets, bills &amp; policies
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('calendar')}
                    className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-left transition hover:bg-stone-100"
                  >
                    <Calendar className="h-5 w-5 text-amber-700" />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {t('Calendar & Tasks')}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Events, groceries &amp; notes
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTab('vault')}
                    className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-left transition hover:bg-stone-100"
                  >
                    <FolderLock className="h-5 w-5 text-amber-700" />
                    <p className="mt-2 text-sm font-semibold text-stone-900">
                      {t('Our Vault')}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Documents &amp; photos
                    </p>
                  </button>
                </div>

              </div>
            </section>

            <aside className="space-y-5">
              <FamilyReminders key={selectedFamily.id} familyId={selectedFamily.id} onOpen={openFinances} />
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Users className="h-4 w-4 text-amber-700" />
                  Members ({members.length})
                </div>
                <ul className="mt-4 space-y-3">
                  {members.map((m) => {
                    const p = memberProfiles[m.user_id]
                    const label = p?.display_name || p?.email || m.user_id
                    return (
                      <li
                        key={m.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="truncate font-medium text-stone-800">
                          {label}
                          {m.user_id === user.id ? ' (You)' : ''}
                        </span>
                        <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                          {m.role}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </aside>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-6">
              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <h2 className="text-base font-semibold text-stone-900">
                  Your Profile
                </h2>
                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700">
                      Bio
                    </label>
                    <input
                      type="text"
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="Short note for your family"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                  >
                    Save Profile
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <h2 className="text-base font-semibold text-stone-900">
                  {t('Create Another Family')}
                </h2>
                <form onSubmit={handleCreateFamily} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={newFamilyName}
                    onChange={(e) => setNewFamilyName(e.target.value)}
                    placeholder={t('Family Name')}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={newFamilyTagline}
                    onChange={(e) => setNewFamilyTagline(e.target.value)}
                    placeholder={t('Family Tagline (Optional)')}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <CurrencyField value={newCurrency} onChange={setNewCurrency} />
                  <button
                    type="submit"
                    disabled={creatingFamily}
                    className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                  >
                    {creatingFamily ? t('Please wait...') : t('Create Family')}
                  </button>
                </form>
              </div>
            </section>

            <section className="space-y-6">
              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <h2 className="text-base font-semibold text-stone-900">
                  Family Members — {selectedFamily.name}
                </h2>
                <ul className="mt-4 space-y-3">
                  {members.map((m) => {
                    const p = memberProfiles[m.user_id]
                    const label = p?.display_name || p?.email || m.user_id
                    return (
                      <li
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-stone-900">
                            {label}
                            {m.user_id === user.id ? ' (You)' : ''}
                          </p>
                          <p className="text-xs text-stone-500">
                            {p?.email ?? ''}
                          </p>
                        </div>

                        {isAdmin && m.user_id !== user.id ? (
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Role for ${label}`}
                              value={m.role}
                              onChange={(e) =>
                                void handleRoleChange(
                                  m.id,
                                  e.target.value as FamilyRole,
                                )
                              }
                              className="rounded-lg border border-stone-300 px-2 py-1 text-xs"
                            >
                              <option value="family_admin">family_admin</option>
                              <option value="adult_member">adult_member</option>
                              <option value="viewer">viewer</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.id)}
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                            {m.role}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>

              {isAdmin && (
                <div className="rounded-2xl border border-stone-200 bg-white p-6">
                  <div className="flex items-center gap-2 text-base font-semibold text-stone-900">
                    <UserPlus className="h-4 w-4 text-amber-700" />
                    Invite Family Member
                  </div>
                  <form onSubmit={handleIssueInvite} className="mt-4 space-y-3">
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="partner@example.com"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <select
                        value={inviteRole}
                        onChange={(e) =>
                          setInviteRole(e.target.value as FamilyRole)
                        }
                        className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
                      >
                        <option value="adult_member">adult_member</option>
                        <option value="viewer">viewer</option>
                        <option value="family_admin">family_admin</option>
                      </select>
                      <button
                        type="submit"
                        className="flex-1 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
                      >
                        Create Invite Link
                      </button>
                    </div>
                  </form>

                  {issuedInvite && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                      <p className="font-semibold text-amber-950">
                        Copyable Invitation Link (shown once, bound to{' '}
                        {issuedInvite.invited_email})
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={inviteLinkFor(issuedInvite.token)}
                          className="flex-1 rounded border border-amber-300 bg-white px-2.5 py-1.5 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void copyInviteLink(issuedInvite.token)
                          }
                          className="inline-flex items-center gap-1 rounded bg-amber-800 px-3 py-1.5 font-semibold text-white"
                        >
                          {copiedInvite ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {invitations.length > 0 && (
                    <div className="mt-5 border-t border-stone-100 pt-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Invitations
                      </h3>
                      <ul className="mt-2 space-y-2">
                        {invitations.map((inv) => (
                          <li
                            key={inv.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-medium text-stone-800">
                                {inv.invited_email}
                              </span>{' '}
                              <span className="text-stone-500">
                                ({inv.role} · {inv.status})
                              </span>
                            </div>
                            {inv.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void handleRevokeInvite(inv.id)}
                                className="inline-flex items-center gap-1 text-red-700 hover:underline"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Revoke
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
