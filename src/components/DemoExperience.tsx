import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  BookHeart,
  Calendar,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FolderLock,
  Heart,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquareHeart,
  PiggyBank,
  Plus,
  Printer,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Smile,
  Sparkles,
  Square,
  Users,
  Wallet,
  Wand2,
} from 'lucide-react'
import {
  DEMO_FAMILY,
  type DemoEvent,
  type DemoExpense,
  type DemoMilestone,
  type DemoTask,
} from '../data/demoFamily'
import { parseSmartCapture, type CaptureDraft } from '../lib/smartCapture'
import { todayInput } from '../lib/finance'
import { StoryCard } from './StoryCard'
import { RegionPicker, useRegion } from './Region'
import { Yearbook } from './Yearbook'
import { WritingDesk } from './WritingDesk'
import { TimeCapsuleSection, type TimeCapsule } from './modules/TimeCapsuleSection'

const INITIAL_CAPSULES: TimeCapsule[] = [
  {
    id: 'cap-ready',
    title: 'Our First Winter in Portland',
    recipient: 'Future Us',
    author: 'Elena & Marcus',
    unlockDate: '2026-12-01',
    message:
      'If you’re reading this a year later, remember how loud the rain sounded on the skylight the night we assembled the bookshelf by candlelight. We had almost no furniture and more laughter than we could fit in the room.',
    opened: false,
    sealEmoji: '✨',
  },
  {
    id: 'cap-future',
    title: 'For Nora’s Next Big Chapter',
    recipient: 'Nora Rivera',
    author: 'Elena Rivera',
    unlockDate: '2027-10-14',
    message:
      'We kept all your Sunday recipes and favorite garden photos safe right here so you never forget how much joy you bring to this table.',
    opened: false,
    sealEmoji: '💌',
  },
]

interface DemoExperienceProps {
  onBack: () => void
  onSignIn: () => void
}

type DemoTab = 'home' | 'journey' | 'chat' | 'finances' | 'calendar' | 'vault' | 'insights'
type RoleView = 'family_admin' | 'viewer'

const CATEGORY_COLORS: Record<DemoExpense['category'], string> = {
  Housing: 'bg-stone-800',
  Groceries: 'bg-amber-600',
  Utilities: 'bg-sky-600',
  Dining: 'bg-rose-600',
  Travel: 'bg-violet-600',
  Health: 'bg-emerald-600',
}

const SAMPLE_PROMPTS = [
  'How much did we spend on groceries?',
  'Which insurance policy renews soonest?',
  'What tasks or groceries are pending?',
  'Show memories from our road trip',
]

const MEMORY_PROMPTS = [
  {
    label: 'A tradition we love',
    category: 'Tradition' as const,
    title: 'A Sunday Tradition Worth Keeping',
    story: 'What small weekly ritual brings our family closest together right now?',
  },
  {
    label: 'Funniest moment',
    category: 'Family Story' as const,
    title: 'The Dinner-Table Laugh We Won’t Forget',
    story: 'Capture the exact quote or mishap that had everyone laughing.',
  },
  {
    label: 'Proud milestone',
    category: 'Milestone' as const,
    title: 'A Chapter We Reached Together',
    story: 'Describe what changed, who helped, and how it felt in the moment.',
  },
]

export function DemoExperience({ onBack, onSignIn }: DemoExperienceProps) {
  const { t, locale, formatDate, formatCurrency } = useRegion()
  const usd = { format: formatCurrency }
  const examples = [
    `Bought groceries for ${formatCurrency(84.50)} at farmers market`,
    'Dentist appointment on 2027-01-12 at 3:30 PM',
    'Pick up oat milk, sourdough bread, and apples',
    t('Memory: Our first picnic by the lake'),
  ]
  const [tab, setTab] = useState<DemoTab>('journey')
  const [roleView, setRoleView] = useState<RoleView>('family_admin')
  const canWrite = roleView === 'family_admin'

  // Live sandbox state
  const [milestones, setMilestones] = useState<DemoMilestone[]>(DEMO_FAMILY.milestones)
  const [capsules, setCapsules] = useState(INITIAL_CAPSULES)
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({})
  const [journeyFilter, setJourneyFilter] = useState('All')
  const [albumFilter, setAlbumFilter] = useState('All')
  const [journeyQuery, setJourneyQuery] = useState('')
  const [showMemoryForm, setShowMemoryForm] = useState(false)
  const [memTitle, setMemTitle] = useState('')
  const [memCategory, setMemCategory] = useState<DemoMilestone['category']>('Milestone')
  const [memLocation, setMemLocation] = useState('')
  const [memStory, setMemStory] = useState('')
  const [memVisibility, setMemVisibility] = useState<'SHARED' | 'PRIVATE'>('SHARED')

  const [expenses, setExpenses] = useState<DemoExpense[]>(DEMO_FAMILY.expenses)
  const [expTitle, setExpTitle] = useState('')
  const [expCategory, setExpCategory] = useState<DemoExpense['category']>('Groceries')
  const [expAmount, setExpAmount] = useState('')

  const [tasks, setTasks] = useState<DemoTask[]>(DEMO_FAMILY.tasks)
  const [events, setEvents] = useState<DemoEvent[]>(DEMO_FAMILY.events)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskType, setNewTaskType] = useState<'task' | 'grocery'>('grocery')

  const [vaultFilter, setVaultFilter] = useState('All')

  // Smart Capture state (confirm-before-save)
  const [captureInput, setCaptureInput] = useState('')
  const [captureDraft, setCaptureDraft] = useState<CaptureDraft | null>(null)
  const [captureInvalid, setCaptureInvalid] = useState(false)
  const [captureSavedMsg, setCaptureSavedMsg] = useState<string | null>(null)

  // WhatsApp-style Family Chat state
  const [familyChat, setFamilyChat] = useState([
    {
      id: 'c1',
      sender: 'Marcus Chen',
      initials: 'MC',
      color: 'text-emerald-800',
      mine: false,
      time: '6:12 PM',
      text: 'Just left the farmers market! Picked up Honeycrisp apples and fresh rosemary for Sunday dinner.',
    },
    {
      id: 'c2',
      sender: 'Nora Rivera',
      initials: 'NR',
      color: 'text-sky-800',
      mine: false,
      time: '6:15 PM',
      text: 'Can’t wait! Should I bring the handwritten apple galette recipe card too?',
    },
    {
      id: 'c3',
      sender: 'Elena Rivera',
      initials: 'ER',
      color: 'text-amber-800',
      mine: true,
      time: '6:18 PM',
      text: 'Yes please! I’ll scan it straight into Grandma’s Sunday Recipe Book album in Our Journey.',
    },
  ])
  const [chatDraft, setChatDraft] = useState('')
  const [showChatEmojis, setShowChatEmojis] = useState(false)

  // Local deterministic family insight helper
  const [question, setQuestion] = useState('')
  const [chatHistory, setChatHistory] = useState<
    { role: 'user' | 'assistant'; text: string; tool?: string }[]
  >([
    {
      role: 'assistant',
      tool: 'local_preview',
      text: 'Ask me about The Rivera-Chen Family’s groceries, insurance renewals, pending tasks, or memories! This preview runs 100% locally in your browser against your current role view (no external LLM calls or costs).',
    },
  ])

  const visibleMilestones = useMemo(() => {
    return milestones.filter((m) => {
      if (roleView === 'viewer' && m.visibility === 'PRIVATE') return false
      const catOk = journeyFilter === 'All' || m.category === journeyFilter
      const albOk = albumFilter === 'All' || m.albumId === albumFilter
      const q = journeyQuery.trim().toLowerCase()
      const qOk =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.story.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      return catOk && albOk && qOk
    })
  }, [milestones, roleView, journeyFilter, albumFilter, journeyQuery])

  const visibleExpenses = useMemo(
    () => expenses.filter((e) => roleView !== 'viewer' || e.visibility === 'SHARED'),
    [expenses, roleView],
  )

  const visiblePolicies = useMemo(
    () =>
      DEMO_FAMILY.policies.filter(
        (p) => roleView !== 'viewer' || p.visibility === 'SHARED',
      ),
    [roleView],
  )

  const visibleEvents = useMemo(
    () =>
      events.filter(
        (e) => roleView !== 'viewer' || e.visibility === 'SHARED',
      ),
    [events, roleView],
  )

  const visibleDocuments = useMemo(
    () =>
      DEMO_FAMILY.documents.filter((d) => {
        if (roleView === 'viewer' && d.visibility === 'PRIVATE') return false
        return vaultFilter === 'All' || d.category === vaultFilter
      }),
    [roleView, vaultFilter],
  )

  const totalSpent = visibleExpenses.reduce((sum, e) => sum + e.amount, 0)
  const lifeCover = visiblePolicies
    .filter((p) => p.coverKind === 'life')
    .reduce((sum, p) => sum + p.sumInsured, 0)
  const healthCover = visiblePolicies
    .filter((p) => p.coverKind === 'health')
    .reduce((sum, p) => sum + p.sumInsured, 0)

  const spendByCategory = useMemo(() => {
    const map = new Map<DemoExpense['category'], number>()
    for (const e of visibleExpenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [visibleExpenses])

  function handleAddMemory(e: FormEvent) {
    e.preventDefault()
    if (!memTitle.trim() || !memStory.trim()) return
    const next: DemoMilestone = {
      id: `m-${Date.now()}`,
      albumId: albumFilter === 'All' ? DEMO_FAMILY.albums[0].id : albumFilter,
      date: todayInput(),
      title: memTitle.trim(),
      category: memCategory,
      story: memStory.trim(),
      author: 'Elena Rivera',
      location: memLocation.trim() || 'Home',
      visibility: memVisibility,
      likes: 1,
      emoji: memCategory === 'Adventure' ? '🧭' : memCategory === 'Celebration' ? '🎉' : '✨',
    }
    setMilestones((prev) => [next, ...prev])
    setMemTitle('')
    setMemLocation('')
    setMemStory('')
    setShowMemoryForm(false)
  }

  function handleAddExpense(e: FormEvent) {
    e.preventDefault()
    const amount = Number(expAmount)
    if (!expTitle.trim() || !Number.isFinite(amount) || amount <= 0) return
    setExpenses((prev) => [
      {
        id: `e-${Date.now()}`,
        title: expTitle.trim(),
        category: expCategory,
        amount,
        paidBy: 'Elena Rivera',
        date: todayInput(),
        visibility: 'SHARED',
      },
      ...prev,
    ])
    setExpTitle('')
    setExpAmount('')
  }

  function handleConfirmCapture() {
    if (!captureDraft) return
    if (captureDraft.kind === 'expense') {
      setExpenses((prev) => [
        {
          id: `e-${Date.now()}`,
          title: captureDraft.title,
          category: captureDraft.category,
          amount: captureDraft.amount,
          paidBy: 'Elena Rivera',
          date: todayInput(),
          visibility: 'SHARED',
        },
        ...prev,
      ])
      setCaptureSavedMsg(`Saved expense "${captureDraft.title}" (${usd.format(captureDraft.amount)}) to Finances.`)
      setTab('finances')
    } else if (captureDraft.kind === 'event') {
      setEvents((prev) => [
        {
          id: `ev-${Date.now()}`,
          title: captureDraft.title,
          category: captureDraft.category,
          date: captureDraft.date,
          time: captureDraft.time,
          visibility: 'SHARED',
        },
        ...prev,
      ])
      setCaptureSavedMsg(`Added event "${captureDraft.title}" (${captureDraft.date}) to Calendar.`)
      setTab('calendar')
    } else if (captureDraft.kind === 'grocery') {
      const added: DemoTask[] = captureDraft.items.map((item, idx) => ({
        id: `t-${Date.now()}-${idx}`,
        title: item,
        listType: 'grocery',
        completed: false,
        assignee: 'Elena Rivera',
      }))
      setTasks((prev) => [...added, ...prev])
      setCaptureSavedMsg(`Added ${added.length} grocery item(s) to Home Tasks.`)
      setTab('calendar')
    } else {
      setMilestones((prev) => [
        {
          id: `m-${Date.now()}`,
          albumId: DEMO_FAMILY.albums[0].id,
          date: todayInput(),
          title: captureDraft.title,
          category: captureDraft.category,
          story: captureDraft.story,
          author: 'Elena Rivera',
          location: captureDraft.location,
          visibility: 'SHARED',
          likes: 1,
          emoji: '✨',
        },
        ...prev,
      ])
      setCaptureSavedMsg(`Added memory "${captureDraft.title}" to Our Journey.`)
      setTab('journey')
    }
    setCaptureDraft(null)
    setCaptureInput('')
  }

  function handleAddTask(e: FormEvent) {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: newTaskTitle.trim(),
        listType: newTaskType,
        completed: false,
        assignee: 'Elena Rivera',
      },
      ...prev,
    ])
    setNewTaskTitle('')
  }

  function runInsightQuery(raw: string) {
    const q = raw.trim()
    if (!q) return
    const lower = q.toLowerCase()
    let answer = ''
    let tool = 'family_summary'

    if (lower.includes('grocer') || lower.includes('spend') || lower.includes('budget') || lower.includes('expense')) {
      tool = 'get_family_expenses'
      const grocery = visibleExpenses
        .filter((e) => e.category === 'Groceries')
        .reduce((s, e) => s + e.amount, 0)
      const groceryLimit = DEMO_FAMILY.budgets.find((b) => b.category === 'Groceries')?.limit ?? 600
      answer = `Visible spending this month is ${usd.format(totalSpent)} across ${visibleExpenses.length} expenses. Groceries total ${usd.format(grocery)} out of a ${usd.format(groceryLimit)} budget (${Math.round((grocery / groceryLimit) * 100)}% used).`
    } else if (lower.includes('insur') || lower.includes('renew') || lower.includes('policy')) {
      tool = 'get_insurance_renewals'
      const sorted = [...visiblePolicies].sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal)
      if (sorted.length === 0) {
        answer = 'No insurance policies are visible for your current role.'
      } else {
        const next = sorted[0]
        answer = `Soonest renewal: ${next.name} (${next.insurer}) on ${next.renewalDate} — in ${next.daysUntilRenewal} days. Note: Life cover (${usd.format(lifeCover)}) and Health cover (${usd.format(healthCover)}) are tracked separately.`
      }
    } else if (lower.includes('task') || lower.includes('todo') || lower.includes('list') || lower.includes('buy')) {
      tool = 'get_pending_tasks'
      const pending = tasks.filter((t) => !t.completed)
      answer = pending.length === 0
        ? 'Everything on the family checklist is complete!'
        : `There are ${pending.length} pending items: ${pending.map((p) => `${p.title} (${p.listType})`).join('; ')}.`
    } else if (lower.includes('memor') || lower.includes('trip') || lower.includes('road') || lower.includes('journey') || lower.includes('story')) {
      tool = 'search_family_memories'
      const hits = visibleMilestones.filter(
        (m) =>
          m.title.toLowerCase().includes('road') ||
          m.category === 'Adventure' ||
          lower.includes('memor') ||
          lower.includes('journey'),
      )
      const top = hits[0] ?? visibleMilestones[0]
      answer = top
        ? `Found "${top.title}" (${top.date}, ${top.location}): ${top.story}`
        : 'No matching memories are visible for your current role.'
    } else {
      answer = `In your current ${roleView} view, ${DEMO_FAMILY.name} has ${visibleMilestones.length} memories, ${visibleExpenses.length} visible expenses (${usd.format(totalSpent)}), ${visiblePolicies.length} visible policies, ${visibleEvents.length} upcoming events, and ${tasks.filter((t) => !t.completed).length} pending tasks.`
    }

    setChatHistory((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'assistant', text: answer, tool },
    ])
    setQuestion('')
  }

  const NAV_ITEMS: { id: DemoTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: t('Our Home'), icon: Home },
    { id: 'journey', label: t('Our Journey'), icon: BookHeart },
    { id: 'chat', label: t('Family Chat'), icon: MessageCircle },
    { id: 'finances', label: t('Finances & Insurance'), icon: Wallet },
    { id: 'calendar', label: t('Calendar & Tasks'), icon: Calendar },
    { id: 'vault', label: t('Our Vault'), icon: FolderLock },
    { id: 'insights', label: t('Family Insights'), icon: Sparkles },
  ]

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
      {/* Top Demo Banner */}
      <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-950">
        Interactive Sandbox — Exploring synthetic data for{' '}
        <strong>{DEMO_FAMILY.name}</strong>. Changes stay in your browser; zero
        real personal data is stored.
      </div>

      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('Overview')}
            </button>
            <div>
              <h1 className="font-display text-base font-semibold leading-tight text-[#1C2520]">
                {DEMO_FAMILY.name}
              </h1>
              <p className="hidden text-[11px] text-stone-500 sm:block">
                {DEMO_FAMILY.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RegionPicker />
            {/* Live Role / RLS Perspective Switcher */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1 text-[11px]">
              <Eye className="ml-1.5 h-3.5 w-3.5 text-stone-500" />
              <button
                type="button"
                onClick={() => setRoleView('family_admin')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  roleView === 'family_admin'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t('Admin view')}
              </button>
              <button
                type="button"
                onClick={() => setRoleView('viewer')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  roleView === 'viewer'
                    ? 'bg-white text-amber-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t('Viewer (RLS test)')}
              </button>
            </div>

            <button
              type="button"
              onClick={onSignIn}
              className="rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {t('Sign In / Create Family')}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="print-full mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {roleView === 'viewer' && (
          <div className="no-print flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Viewer Mode active:</strong> Just like our real PostgreSQL
              Row-Level Security rules, <code>PRIVATE</code> /{' '}
              <code>SELECTED_MEMBERS</code> records are hidden and all write
              actions are locked. Switch back to <strong>Admin view</strong> to
              edit.
            </span>
          </div>
        )}

        {canWrite && (
          <div className="no-print rounded-2xl border border-amber-200/90 bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C2520]">
                <Wand2 className="h-4 w-4 text-amber-700" />
                {t('Smart Capture')}
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                  USD
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {examples.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      const draft = parseSmartCapture(ex, new Date(), 'USD', locale)
                      setCaptureInput(ex)
                      setCaptureInvalid(!draft)
                      setCaptureDraft(draft)
                      setCaptureSavedMsg(null)
                    }}
                    className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-medium text-stone-600 transition hover:bg-amber-100 hover:text-amber-950"
                  >
                    Try: {ex.slice(0, 22)}...
                  </button>
                ))}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const draft = parseSmartCapture(captureInput, new Date(), 'USD', locale)
                setCaptureDraft(draft)
                setCaptureInvalid(!draft)
                setCaptureSavedMsg(null)
              }}
              className="mt-2.5 flex flex-wrap gap-2"
            >
              <input
                value={captureInput}
                onChange={(e) => {
                  setCaptureInput(e.target.value)
                  setCaptureDraft(null)
                  setCaptureInvalid(false)
                  setCaptureSavedMsg(null)
                }}
                placeholder='Paste a receipt, school email, grocery text, or "Memory: ..."'
                className="min-w-[220px] flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                {t('Parse Draft')}
              </button>
            </form>

            {captureInvalid && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                Check the text, amount, date (YYYY-MM-DD), or time (e.g. 7 PM) and try again.
              </p>
            )}
            {captureDraft && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-950">
                <span>
                  <strong className="uppercase">{captureDraft.kind}</strong> ·{' '}
                  {captureDraft.kind === 'expense' ? `${formatCurrency(captureDraft.amount)} · ${captureDraft.category}` : captureDraft.summary}
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCaptureDraft(null)}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900"
                  >
                    {t('Discard')}
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCapture}
                    className="rounded-lg bg-emerald-800 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                  >
                    {t('Confirm & Save')}
                  </button>
                </div>
              </div>
            )}

            {captureSavedMsg && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {captureSavedMsg}
              </p>
            )}
          </div>
        )}

        {/* OUR HOME */}
        {tab === 'home' && (
          <div className="animate-fade-up grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-3xl bg-gradient-to-br from-[#1C2520] to-stone-800 p-7 text-white shadow-md">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
                  <Shield className="h-3.5 w-3.5" />
                  Role: {roleView}
                </span>
                <h2 className="font-display mt-3 text-3xl font-semibold">
                  Welcome home, Elena
                </h2>
                <p className="mt-1.5 text-sm text-stone-300">
                  {DEMO_FAMILY.tagline}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Memories</p>
                    <p className="font-display mt-1 text-2xl font-semibold">
                      {visibleMilestones.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Dec Spend</p>
                    <p className="font-display mt-1 text-2xl font-semibold">
                      {usd.format(totalSpent)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Pending Tasks</p>
                    <p className="font-display mt-1 text-2xl font-semibold">
                      {tasks.filter((t) => !t.completed).length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3.5">
                    <p className="text-[11px] text-stone-300">Vault Docs</p>
                    <p className="font-display mt-1 text-2xl font-semibold">
                      {visibleDocuments.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-stone-900">
                    Latest From Our Journey
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('journey')}
                    className="text-xs font-semibold text-amber-800 hover:underline"
                  >
                    Open timeline
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {visibleMilestones.slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start gap-3 rounded-xl border border-stone-100 bg-stone-50/70 p-3.5"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-base">
                        {m.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-stone-900">
                          {m.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-stone-600">
                          {m.story}
                        </p>
                        <p className="mt-1 text-[11px] text-stone-400">
                          {formatDate(m.date)} · {m.location} · Shared by {m.author}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="space-y-5">
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Users className="h-4 w-4 text-amber-700" />
                  Family Members ({DEMO_FAMILY.members.length})
                </div>
                <ul className="mt-4 space-y-3">
                  {DEMO_FAMILY.members.map((m) => (
                    <li
                      key={m.name}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${m.color}`}
                        >
                          {m.initials}
                        </span>
                        <span className="font-medium text-stone-800">
                          {m.name}
                        </span>
                      </div>
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                        {m.role}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Calendar className="h-4 w-4 text-amber-700" />
                  Upcoming Highlights
                </div>
                <ul className="mt-3 space-y-2.5 text-xs">
                  {visibleEvents.map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded-xl border border-stone-100 bg-stone-50 p-3"
                    >
                      <p className="font-semibold text-stone-900">{ev.title}</p>
                      <p className="mt-0.5 text-stone-500">
                        {formatDate(ev.date)} · {ev.time}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* OUR JOURNEY */}
        {tab === 'journey' && (
          <div className="animate-fade-up space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50/50 p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-amber-800">
                  <BookHeart className="h-3.5 w-3.5" />
                  Family storybook
                </span>
                <h2 className="font-display mt-1 text-3xl font-semibold text-[#1C2520]">
                  {t('Our Journey')}
                </h2>
                <p className="mt-1 text-xs text-stone-600">
                  {visibleMilestones.length} memories · {DEMO_FAMILY.albums.length} albums
                </p>
                <p className="mt-2 text-sm text-stone-700">
                  {t('Choose a memory below to make an illustrated story card.')}
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                <Yearbook family={DEMO_FAMILY.name} entries={milestones} canWrite={canWrite} />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t('Print Keepsake')}
                </button>
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => setShowMemoryForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <Plus className="h-4 w-4" />
                    {showMemoryForm ? t('Close') : t('Add Memory')}
                  </button>
                )}
              </div>
            </div>

            {showMemoryForm && canWrite && (
              <form
                onSubmit={handleAddMemory}
                className="no-print space-y-3 rounded-2xl border border-amber-200 bg-white p-6 shadow-xs"
              >
                <h3 className="text-sm font-bold text-stone-900">
                  Add a Chapter to Our Journey
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-stone-500">
                    Need a spark?
                  </span>
                  {MEMORY_PROMPTS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setMemCategory(p.category)
                        setMemTitle(p.title)
                        setMemStory(p.story)
                      }}
                      className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    required
                    value={memTitle}
                    onChange={(e) => setMemTitle(e.target.value)}
                    placeholder="Memory title"
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                  <select
                    value={memCategory}
                    onChange={(e) =>
                      setMemCategory(e.target.value as DemoMilestone['category'])
                    }
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  >
                    {['Milestone', 'Family Story', 'Adventure', 'Celebration', 'Tradition'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    value={memLocation}
                    onChange={(e) => setMemLocation(e.target.value)}
                    placeholder="Location (e.g. Cannon Beach)"
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                  <select
                    value={memVisibility}
                    onChange={(e) =>
                      setMemVisibility(e.target.value as 'SHARED' | 'PRIVATE')
                    }
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  >
                    <option value="SHARED">Shared with family</option>
                    <option value="PRIVATE">Private draft</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={2}
                  value={memStory}
                  onChange={(e) => setMemStory(e.target.value)}
                  placeholder="Write the story behind this moment..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
                <div><WritingDesk kind="memory" original={memStory} onApply={setMemStory} /></div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  Save to Timeline
                </button>
              </form>
            )}

            {/* Albums + Filters */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Milestone', 'Family Story', 'Adventure', 'Celebration', 'Tradition'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setJourneyFilter(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      journeyFilter === cat
                        ? 'bg-[#1C2520] text-white'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by album"
                  value={albumFilter}
                  onChange={(e) => setAlbumFilter(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="All">All Albums</option>
                  {DEMO_FAMILY.albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({a.year})
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-stone-400" />
                  <input
                    value={journeyQuery}
                    onChange={(e) => setJourneyQuery(e.target.value)}
                    placeholder="Search stories..."
                    className="w-40 rounded-xl border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs sm:w-48"
                  />
                </div>
              </div>
            </div>

            {/* Editorial Timeline Spine */}
            <div className="relative space-y-5 pl-6 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-0.5 before:bg-amber-200 sm:pl-10 sm:before:left-[19px]">
              {visibleMilestones.map((item) => {
                const liked = Boolean(likedIds[item.id])
                const album = DEMO_FAMILY.albums.find((a) => a.id === item.albumId)
                return (
                  <article
                    key={item.id}
                    className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-amber-300 hover:shadow-md"
                  >
                    <span className="absolute -left-6 top-6 flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-base ring-2 ring-amber-300 sm:-left-10 sm:h-10 sm:w-10">
                      {item.emoji}
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 font-semibold text-amber-950">
                          {item.category}
                        </span>
                        <span className="font-medium text-stone-700">
                          {formatDate(item.date)}
                        </span>
                        {album && (
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] text-stone-600">
                            {album.title}
                          </span>
                        )}
                        {item.visibility === 'PRIVATE' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-800 px-2 py-0.5 text-[10px] text-white">
                            <Lock className="h-3 w-3" /> Private
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-stone-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {item.location}
                      </span>
                    </div>
                    <h3 className="font-display mt-3 text-xl font-semibold text-[#1C2520]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">
                      {item.story}
                    </p>
                    <StoryCard title={item.title} story={item.story} date={item.date} />
                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                      <span className="text-stone-400">
                        Preserved by <strong className="text-stone-600">{item.author}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLikedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className={`no-print inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition ${
                          liked
                            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                            : 'bg-stone-100 text-stone-600 hover:bg-rose-50 hover:text-rose-700'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                        {item.likes + (liked ? 1 : 0)}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            <TimeCapsuleSection
              canWrite={canWrite}
              capsules={capsules}
              setCapsules={setCapsules}
            />
          </div>
        )}

        {/* FINANCES & INSURANCE */}
        {tab === 'finances' && (
          <div className="animate-fade-up space-y-6">
            {/* KPI Row — Separates Life Cover vs Health Cover strictly */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-stone-200 bg-white p-5">
                <p className="text-xs font-medium text-stone-500">December Spending</p>
                <p className="font-display mt-1 text-2xl font-semibold text-stone-900">
                  {usd.format(totalSpent)}
                </p>
                <p className="mt-1 text-[11px] text-stone-400">
                  {visibleExpenses.length} visible expenses
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                <p className="text-xs font-medium text-emerald-800">Life Cover (Separate)</p>
                <p className="font-display mt-1 text-2xl font-semibold text-emerald-950">
                  {lifeCover > 0 ? usd.format(lifeCover) : 'Hidden (RLS)'}
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Term life protection only
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
                <p className="text-xs font-medium text-sky-800">Health Cover (Separate)</p>
                <p className="font-display mt-1 text-2xl font-semibold text-sky-950">
                  {usd.format(healthCover)}
                </p>
                <p className="mt-1 text-[11px] text-sky-700">
                  Never combined with life cover
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                <p className="text-xs font-medium text-amber-900">Savings Progress</p>
                <p className="font-display mt-1 text-2xl font-semibold text-amber-950">
                  {usd.format(DEMO_FAMILY.goals.reduce((s, g) => s + g.current, 0))}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Across {DEMO_FAMILY.goals.length} active goals
                </p>
              </div>
            </div>

            {/* Partner Contribution Split */}
            {(() => {
              const byPayer = new Map<string, number>()
              for (const e of visibleExpenses) {
                byPayer.set(e.paidBy, (byPayer.get(e.paidBy) ?? 0) + e.amount)
              }
              const entries = Array.from(byPayer.entries()).sort((a, b) => b[1] - a[1])
              const equalShare = entries.length > 0 ? totalSpent / entries.length : 0
              return (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 text-xs">
                  <div>
                    <p className="font-bold text-stone-900">Who Paid What (December Split)</p>
                    <p className="text-[11px] text-stone-500">
                      Equal share benchmark: {usd.format(equalShare)} each across {entries.length} contributor{entries.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {entries.map(([payer, amt]) => {
                      const diff = amt - equalShare
                      return (
                        <div key={payer} className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2">
                          <span className="font-semibold text-stone-900">{payer}:</span>{' '}
                          <span className="font-bold">{usd.format(amt)}</span>{' '}
                          <span className={diff >= 0 ? 'text-emerald-700' : 'text-amber-800'}>
                            ({diff >= 0 ? '+' : ''}{usd.format(diff)})
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Spending Breakdown Chart */}
              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <h3 className="text-sm font-bold text-stone-900">
                  Spending by Category
                </h3>
                <div className="mt-4 space-y-3">
                  {spendByCategory.map(([cat, amt]) => {
                    const pct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-stone-700">{cat}</span>
                          <span className="font-semibold text-stone-900">
                            {usd.format(amt)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                          <div
                            className={`h-full rounded-full ${CATEGORY_COLORS[cat]}`}
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                {canWrite && (
                  <form
                    onSubmit={handleAddExpense}
                    className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4"
                  >
                    <input
                      required
                      value={expTitle}
                      onChange={(e) => setExpTitle(e.target.value)}
                      placeholder="Quick add expense..."
                      className="min-w-[140px] flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <select
                      value={expCategory}
                      onChange={(e) =>
                        setExpCategory(e.target.value as DemoExpense['category'])
                      }
                      className="rounded-xl border border-stone-300 px-2 py-1.5 text-xs"
                    >
                      {Object.keys(CATEGORY_COLORS).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      min="1"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="$"
                      className="w-20 rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#1C2520] px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </form>
                )}
              </div>

              {/* Savings Goals */}
              <div className="rounded-2xl border border-stone-200 bg-white p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <PiggyBank className="h-4 w-4 text-amber-700" />
                  Savings Goals
                </div>
                <div className="mt-4 space-y-4">
                  {DEMO_FAMILY.goals.map((g) => {
                    const pct = Math.min(100, Math.round((g.current / g.target) * 100))
                    return (
                      <div key={g.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-stone-800">{g.title}</span>
                          <span className="text-stone-500">Target {g.targetDate}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-amber-100">
                          <div
                            className="h-full rounded-full bg-amber-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-stone-500">
                          {usd.format(g.current)} of {usd.format(g.target)} ({pct}%)
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Insurance Portfolio */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Family Insurance Portfolio
                </div>
                <span className="text-[11px] text-stone-500">
                  Life &amp; health covers tracked separately · Private policies restricted by RLS
                </span>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {visiblePolicies.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-stone-700 ring-1 ring-stone-200">
                        {p.type}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          p.daysUntilRenewal <= 30
                            ? 'bg-amber-200 text-amber-950'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Renews in {p.daysUntilRenewal}d
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-bold text-stone-900">{p.name}</h4>
                    <p className="text-stone-500">{p.insurer} · {p.coveredMembers}</p>
                    <div className="mt-3 flex justify-between border-t border-stone-200 pt-2.5">
                      <div>
                        <p className="text-[10px] text-stone-400">Cover</p>
                        <p className="font-bold text-stone-900">{usd.format(p.sumInsured)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-stone-400">Annual Premium</p>
                        <p className="font-bold text-stone-900">{usd.format(p.annualPremium)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR & TASKS */}
        {tab === 'calendar' && (
          <div className="animate-fade-up grid gap-6 lg:grid-cols-3">
            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <Calendar className="h-4 w-4 text-amber-700" />
                Our Calendar
              </div>
              <ul className="space-y-2.5 text-xs">
                {visibleEvents.map((ev) => (
                  <li key={ev.id} className="rounded-xl border border-stone-100 bg-stone-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900">{ev.title}</span>
                      {ev.visibility === 'PRIVATE' && <Lock className="h-3.5 w-3.5 text-stone-400" />}
                    </div>
                    <p className="mt-1 text-stone-500">
                      {ev.category} · {formatDate(ev.date)} · {ev.time}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <CheckSquare className="h-4 w-4 text-amber-700" />
                Home Tasks &amp; Groceries
              </div>
              {canWrite && (
                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add item..."
                    className="min-w-0 flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <select
                    value={newTaskType}
                    onChange={(e) => setNewTaskType(e.target.value as 'task' | 'grocery')}
                    className="rounded-xl border border-stone-300 px-2 py-1.5 text-xs"
                  >
                    <option value="grocery">Grocery</option>
                    <option value="task">Task</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
              <ul className="space-y-2 text-xs">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      disabled={!canWrite}
                      onClick={() =>
                        setTasks((prev) =>
                          prev.map((row) =>
                            row.id === t.id ? { ...row, completed: !row.completed } : row,
                          ),
                        )
                      }
                      className="flex w-full items-start gap-2.5 rounded-xl border border-stone-100 p-3 text-left transition hover:bg-stone-50 disabled:cursor-default"
                    >
                      {t.completed ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                      )}
                      <div>
                        <p className={t.completed ? 'line-through text-stone-400' : 'font-medium text-stone-900'}>
                          {t.title}
                        </p>
                        <p className="text-[11px] text-stone-400">
                          {t.listType} · {t.assignee}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <MessageSquareHeart className="h-4 w-4 text-amber-700" />
                Our Space Notes
              </div>
              <ul className="space-y-3 text-xs">
                {DEMO_FAMILY.notes.map((n) => (
                  <li key={n.id} className="rounded-xl border border-stone-100 bg-amber-50/40 p-4">
                    <p className="font-bold text-stone-900">{n.title}</p>
                    <p className="mt-1 leading-relaxed text-stone-600">{n.body}</p>
                    <p className="mt-2 text-[11px] text-stone-400">
                      {n.author} · {n.date}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* OUR VAULT */}
        {tab === 'vault' && (
          <div className="animate-fade-up space-y-5">
            {/* Family Readiness & First 48 Hours Emergency Binder */}
            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/40 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    First 48 Hours · Emergency Readiness Binder
                  </span>
                  <h2 className="font-display mt-2 text-2xl font-semibold text-[#1C2520]">
                    If the primary organizer is unavailable
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs text-stone-600">
                    Static PDF binders go stale and single-partner apps create a
                    keyholder gap. This live playbook stays synced to your
                    family’s active policies, members, and shared Vault records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Emergency Playbook
                </button>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-emerald-200/80 bg-white p-4">
                  <p className="text-[11px] font-medium text-stone-500">Readiness Score</p>
                  <p className="font-display mt-1 text-2xl font-semibold text-emerald-800">
                    {Math.round(
                      ((Number(DEMO_FAMILY.members.length > 1) +
                        Number(visiblePolicies.length > 0) +
                        Number(visibleDocuments.some((d) => d.visibility === 'SHARED')) +
                        Number(visiblePolicies.every((p) => p.daysUntilRenewal > 7))) /
                        4) *
                        100,
                    )}
                    %
                  </p>
                  <p className="mt-1 text-[10px] text-stone-500">
                    Computed from live visible records
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs">
                  <p className="font-bold text-stone-900">1. Who to Call First</p>
                  <p className="mt-1 text-stone-600">
                    Evergreen Health Cashless Helpline · NorthStar Home Claims ·
                    Elena’s co-admin backup.
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs">
                  <p className="font-bold text-stone-900">2. Key Coverage Snapshot</p>
                  <p className="mt-1 text-stone-600">
                    Life: {lifeCover > 0 ? usd.format(lifeCover) : 'Restricted (RLS)'} ·
                    Health: {usd.format(healthCover)} (kept separate).
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs">
                  <p className="font-bold text-stone-900">3. 6-Month Nominee Check</p>
                  <p className="mt-1 text-emerald-800 font-medium">
                    Next review scheduled: Jan 2027
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1C2520] text-amber-300">
                  <FolderLock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    {t('Our Vault')}
                  </h2>
                  <p className="text-xs text-stone-600">
                    Sample records only. Sign in to store private PDFs and photos up to 2 MiB each.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['All', 'Insurance', 'Home', 'Memory Photo'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setVaultFilter(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      vaultFilter === cat
                        ? 'bg-[#1C2520] text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const payload = JSON.stringify(
                      {
                        exportedAt: new Date().toISOString(),
                        family: DEMO_FAMILY.name,
                        roleView,
                        memories: visibleMilestones,
                        expenses: visibleExpenses,
                        policies: visiblePolicies,
                        events: visibleEvents,
                        tasks,
                        documents: visibleDocuments,
                      },
                      null,
                      2,
                    )
                    const blob = new Blob([payload], { type: 'application/json' })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = 'openfamily-backup.json'
                    a.click()
                    URL.revokeObjectURL(url)
                  }}
                  className="no-print inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {visibleDocuments.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">{d.title}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        d.visibility === 'PRIVATE'
                          ? 'bg-stone-900 text-white'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {d.visibility === 'PRIVATE' ? <Lock className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                      {d.visibility}
                    </span>
                  </div>
                  <p className="mt-1 text-stone-500">
                    {d.category} · {formatDate(d.docDate)} · <code className="text-[11px]">{d.fileName}</code>
                  </p>
                  <p className="mt-2 text-stone-600">{d.notes}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WHATSAPP-STYLE FAMILY CHAT */}
        {tab === 'chat' && (
          <div className="animate-fade-up mx-auto flex h-[560px] max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-md">
            <div className="flex items-center justify-between gap-3 bg-[#1C2520] px-5 py-3.5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">
                  RC
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    {DEMO_FAMILY.name} — Family Chat
                  </h2>
                  <p className="text-[11px] text-emerald-200/90">
                    Elena, Marcus, Nora · Private RLS Group · Tip: save any message to Our Journey
                  </p>
                </div>
              </div>
              <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-emerald-200 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" />
                Protected
              </span>
            </div>

            <div className="bg-heirloom-grid flex-1 space-y-3 overflow-y-auto bg-[#F4EFE6] px-4 py-5 sm:px-6">
              <div className="mx-auto max-w-md rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[11px] text-amber-950 shadow-xs">
                <Lock className="mr-1 inline h-3 w-3 text-amber-700" />
                Today · Only active family members can see this conversation.
              </div>

              {familyChat.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-end gap-2 ${m.mine ? 'justify-end' : 'justify-start'}`}
                >
                  {!m.mine && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-stone-700 shadow-xs ring-1 ring-stone-200">
                      {m.initials}
                    </span>
                  )}
                  <div
                    className={`group relative max-w-[82%] rounded-2xl px-3.5 py-2 text-xs shadow-xs sm:max-w-[70%] ${
                      m.mine
                        ? 'rounded-br-sm bg-[#D9F2D9] text-stone-900'
                        : 'rounded-bl-sm bg-white text-stone-900 ring-1 ring-stone-200/70'
                    }`}
                  >
                    {!m.mine && (
                      <p className={`mb-0.5 text-[11px] font-bold ${m.color}`}>
                        {m.sender}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-stone-500">
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => {
                            setMilestones((prev) => [
                              {
                                id: `m-${Date.now()}`,
                                albumId: DEMO_FAMILY.albums[1].id,
                                date: todayInput(),
                                title: `Quote from ${m.sender}`,
                                category: 'Family Story',
                                story: m.text,
                                author: m.sender,
                                location: 'Family Chat',
                                visibility: 'SHARED',
                                likes: 1,
                                emoji: '💬',
                              },
                              ...prev,
                            ])
                            setCaptureSavedMsg(`Saved ${m.sender}’s message to Our Journey!`)
                            setTab('journey')
                          }}
                          className="hidden rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-200 group-hover:inline-flex"
                        >
                          Save to Journey
                        </button>
                      )}
                      <span>{m.time}</span>
                      {m.mine && <CheckCheck className="h-3.5 w-3.5 text-sky-600" />}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {canWrite ? (
              <div className="border-t border-stone-200 bg-stone-50 px-4 py-3">
                {showChatEmojis && (
                  <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white p-2">
                    {['❤️', '😂', '👍', '🙏', '🎉', '🏡', '🍽️', '✨'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setChatDraft((d) => `${d}${em}`)}
                        className="rounded-lg px-2 py-1 text-base hover:bg-amber-50"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
                <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    'On my way home!',
                    'Need anything from the store?',
                    'Dinner at 7:30 PM works!',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setFamilyChat((prev) => [
                          ...prev,
                          {
                            id: `c-${Date.now()}`,
                            sender: 'Elena Rivera',
                            initials: 'ER',
                            color: 'text-amber-800',
                            mine: true,
                            time: new Date().toLocaleTimeString(locale, {
                              hour: 'numeric',
                              minute: '2-digit',
                            }),
                            text: q,
                          },
                        ])
                      }}
                      className="shrink-0 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:border-amber-300 hover:bg-amber-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const text = chatDraft.trim()
                    if (!text) return
                    setFamilyChat((prev) => [
                      ...prev,
                      {
                        id: `c-${Date.now()}`,
                        sender: 'Elena Rivera',
                        initials: 'ER',
                        color: 'text-amber-800',
                        mine: true,
                        time: new Date().toLocaleTimeString(locale, {
                          hour: 'numeric',
                          minute: '2-digit',
                        }),
                        text,
                      },
                    ])
                    setChatDraft('')
                    setShowChatEmojis(false)
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setShowChatEmojis((v) => !v)}
                    aria-label="Toggle emoji picker"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-600 hover:bg-amber-50"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Message your family..."
                    className="h-10 flex-1 rounded-full border border-stone-300 bg-white px-4 text-xs focus:border-emerald-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!chatDraft.trim()}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="border-t border-stone-200 bg-stone-100 px-4 py-3 text-center text-xs text-stone-600">
                <Lock className="mr-1 inline h-3.5 w-3.5 text-stone-500" />
                Viewer mode — read-only chat access. Switch to Admin view to send messages.
              </div>
            )}
          </div>
        )}

        {/* LOCAL FAMILY INSIGHTS ASSISTANT */}
        {tab === 'insights' && (
          <div className="animate-fade-up mx-auto max-w-3xl space-y-5">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                <Sparkles className="h-4 w-4 text-amber-700" />
                OpenFamily Insights (Local Tool-Calling Preview)
              </div>
              <p className="mt-1 text-xs leading-relaxed text-amber-900">
                This sandbox runs a <strong>transparent, deterministic query router</strong>{' '}
                over the sample family state—respecting your active{' '}
                <strong>{roleView}</strong> permissions—with zero external LLM
                cost. In production, the same tool interface connects to Amazon
                Bedrock with strict server-side authorization.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => runInsightQuery(p)}
                  className="rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-amber-400 hover:bg-amber-50"
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto max-w-[85%] bg-[#1C2520] text-white'
                      : 'mr-auto max-w-[90%] bg-stone-100 text-stone-800'
                  }`}
                >
                  {msg.tool && (
                    <span className="mb-1 inline-block rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                      tool: {msg.tool}()
                    </span>
                  )}
                  <p>{msg.text}</p>
                </div>
              ))}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  runInsightQuery(question)
                }}
                className="mt-3 flex gap-2 border-t border-stone-100 pt-3"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about groceries, renewals, pending tasks, or memories..."
                  className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  <Send className="h-3.5 w-3.5" />
                  Ask
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
