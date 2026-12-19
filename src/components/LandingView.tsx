import {
  ArrowRight,
  BookHeart,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Database,
  FolderLock,
  Heart,
  Home,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { RegionPicker, useRegion } from './Region'

interface LandingViewProps {
  onOpenDemo: () => void
  onOpenAuth: (mode: 'signin' | 'signup') => void
  hasInviteToken: boolean
}

const MODULES = [
  {
    name: 'Our Journey',
    tag: 'Signature · Live',
    description:
      'Keep milestones in a family timeline, then turn a favorite memory into an illustrated story card you can sign and download.',
    icon: BookHeart,
    highlight: true,
    accent: 'bg-amber-700 text-white',
    pill: 'bg-amber-200/80 text-amber-950',
  },
  {
    name: 'Family Chat',
    tag: 'New · Live',
    description:
      'WhatsApp-style private family group chat with 5-second auto-sync, quick replies, emoji bar, read-only viewer role, and 1-click Save to Our Journey.',
    icon: MessageCircle,
    highlight: false,
    accent: 'bg-emerald-700 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
  {
    name: 'Our Home',
    tag: 'Live',
    description:
      'Role-protected shared dashboard with live household KPIs, member overview, multi-family support, and in-app notifications.',
    icon: Home,
    highlight: false,
    accent: 'bg-stone-900 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
  {
    name: 'Our Finances & Insurance',
    tag: 'Live',
    description:
      'Household expenses, monthly budgets, savings goals, recurring bills, and private-by-default insurance policies with separate life vs. health cover totals.',
    icon: Wallet,
    highlight: false,
    accent: 'bg-emerald-800 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
  {
    name: 'Our Calendar',
    tag: 'Live',
    description:
      'Birthdays, anniversaries, appointments, holidays, and shared or private family occasions backed by PostgreSQL RLS.',
    icon: Calendar,
    highlight: false,
    accent: 'bg-sky-800 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
  {
    name: 'Home Tasks & Our Space',
    tag: 'Live',
    description:
      'Shared household tasks, grocery checklists, family notes, and announcements with real-time completion toggles.',
    icon: CheckSquare,
    highlight: false,
    accent: 'bg-violet-800 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
  {
    name: 'Our Vault',
    tag: 'Live',
    description:
      'Keep PDFs and family photos together. Files start private, and you choose what to share with your family.',
    icon: FolderLock,
    highlight: false,
    accent: 'bg-stone-700 text-white',
    pill: 'bg-emerald-100 text-emerald-900',
  },
]

const ARCHITECTURE_PILLARS = [
  {
    icon: Database,
    title: 'Amplify Gen 3 + PostgreSQL RLS',
    detail:
      'PostgreSQL enforces family membership and visibility rules on each family table.',
  },
  {
    icon: KeyRound,
    title: 'SHA-256 Single-Use Invitations',
    detail:
      'Random invite tokens are hashed before storage, time-limited, email-bound, revocable, and redeemable only once via atomic RPC.',
  },
  {
    icon: Lock,
    title: 'Role & Record-Level Privacy',
    detail:
      'family_admin, adult_member, and viewer roles plus PRIVATE, SHARED, and SELECTED_MEMBERS visibility verified by automated RLS test suites.',
  },
]

const PREVIEW_MOMENTS = [
  {
    date: '2026-08',
    title: 'Cascade Loop Road Trip',
    location: 'Mount Hood, OR',
    category: 'Adventure',
    emoji: '🏔️',
  },
  {
    date: '2025-05',
    title: 'Grandma’s Sunday Recipe Book',
    location: 'Kitchen Table',
    category: 'Family Story',
    emoji: '📖',
  },
  {
    date: '2024-10',
    title: 'Keys to Our First Home',
    location: 'Portland, OR',
    category: 'Milestone',
    emoji: '🔑',
  },
]

export function LandingView({
  onOpenDemo,
  onOpenAuth,
  hasInviteToken,
}: LandingViewProps) {
  const { t, language, formatMonth } = useRegion()
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
      {/* Subtle top ribbon */}
      <div className="border-b border-amber-200/70 bg-amber-50/90 px-4 py-2 text-center text-xs font-medium text-amber-950">
        Built for the <strong>AWS Amplify Your Ideas Competition</strong> ·
        Category: <strong>Personal Expression</strong> (
        <span className="font-mono">#personal-expression</span>) · Live on AWS
        Amplify Gen 3 (<span className="font-mono">us-west-2</span>)
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-700 to-amber-900 text-white shadow-sm">
              <BookHeart className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display block text-lg font-semibold leading-none tracking-tight text-stone-900">
                OpenFamily
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-stone-500">
                {t('Digital Family Home')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <RegionPicker />
            <button
              type="button"
              onClick={onOpenDemo}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 shadow-xs transition hover:border-amber-400 hover:bg-amber-50"
            >
              {t('Interactive Demo')}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="rounded-xl bg-[#1C2520] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-stone-800"
            >
              {hasInviteToken ? t('Sign In to Accept Invite') : t('Sign In')}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Split Hero */}
        <section className="bg-heirloom-grid relative overflow-hidden border-b border-stone-200/70">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-20">
            <div className="animate-fade-up lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                Personal Expression · All 7 Core Modules Live
              </div>

              <h1 className={`font-display font-semibold text-[#1C2520] ${language === 'en' ? 'text-[clamp(1.65rem,7.6vw,3.6rem)] leading-[1.12] tracking-tight' : 'text-2xl leading-relaxed sm:text-4xl'}`}>
                {t('Preserve yesterday.')}<br />
                <span className="italic text-amber-800">{t('Organize today.')}</span><br />
                {t('Write tomorrow.')}
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                {t('Keep your family stories, plan everyday life together, and write letters to the future.')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-700 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-amber-900/15 transition hover:bg-amber-800"
                >
                  {t('Explore Full Interactive Demo')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="rounded-2xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
                >
                  {t('Create Your Family Space')}
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  {t('Try the demo without signing up')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  PostgreSQL Row-Level Security
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  {t('Private by default')}
                </span>
              </div>
            </div>

            {/* Interactive Hero Mini-Preview Card */}
            <div className="animate-fade-up lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl shadow-stone-900/8">
                <div className="flex items-center justify-between border-b border-stone-100 bg-gradient-to-r from-[#1C2520] to-stone-800 px-5 py-4 text-white">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                      {t('Our Journey')} · {t('Sample Family')}
                    </p>
                    <p className="font-display mt-0.5 text-lg font-medium">
                      The Rivera-Chen Family
                    </p>
                  </div>
                  <div className="flex -space-x-2">
                    {['ER', 'MC', 'NR'].map((initials) => (
                      <span
                        key={initials}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1C2520] bg-amber-100 text-[10px] font-bold text-amber-950"
                      >
                        {initials}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 p-5">
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl bg-amber-50 p-2.5">
                      <p className="font-display text-lg font-semibold text-amber-900">
                        5
                      </p>
                      <p className="text-[10px] font-medium text-amber-800/80">
                        Memories
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-2.5">
                      <p className="font-display text-lg font-semibold text-emerald-900">
                        3
                      </p>
                      <p className="text-[10px] font-medium text-emerald-800/80">
                        Active Policies
                      </p>
                    </div>
                    <div className="rounded-xl bg-stone-100 p-2.5">
                      <p className="font-display text-lg font-semibold text-stone-900">
                        100%
                      </p>
                      <p className="text-[10px] font-medium text-stone-600">
                        RLS Isolated
                      </p>
                    </div>
                  </div>

                  <div className="relative space-y-2.5 pt-1 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-amber-200">
                    {PREVIEW_MOMENTS.map((m) => (
                      <div
                        key={m.title}
                        className="relative flex items-start gap-3 rounded-xl border border-stone-100 bg-stone-50/70 p-3 transition hover:border-amber-200 hover:bg-amber-50/40"
                      >
                        <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm shadow-xs ring-1 ring-amber-200">
                          {m.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-stone-900">
                              {m.title}
                            </p>
                            <span className="shrink-0 text-[10px] font-medium text-amber-800">
                              {formatMonth(m.date)}
                            </span>
                          </div>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-stone-500">
                            <MapPin className="h-3 w-3" />
                            {m.location} · {m.category}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50/80 py-2.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
                  >
                    <Heart className="h-3.5 w-3.5 text-amber-700" />
                    Try Family Chat, Smart Capture, budgets &amp; more
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules Grid */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
                Complete Family Operating System
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-[#1C2520]">
                Seven integrated modules, one private home
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenDemo}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950"
            >
              Experience all 7 in demo mode
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon
              return (
                <div
                  key={mod.name}
                  className={`group rounded-2xl border p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                    mod.highlight
                      ? 'border-amber-300 bg-gradient-to-br from-amber-50 via-white to-amber-50/40 shadow-sm'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-xs ${mod.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${mod.pill}`}
                    >
                      {mod.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-stone-900">
                    {mod.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {mod.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Architecture & Security Showcase */}
        <section className="border-y border-stone-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Production-Grade Security
                </span>
                <h2 className="font-display mt-3 text-3xl font-semibold text-[#1C2520]">
                  Privacy engineered into the database layer
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">
                  Unlike prototype apps that hide data only in the UI,
                  OpenFamily enforces every family boundary inside PostgreSQL on
                  AWS Amplify Gen 3. Cross-family reads, viewer writes, and
                  reused invitations are blocked server-side and verified by
                  automated RLS tests.
                </p>
                <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-medium text-stone-700">
                  <span className="rounded-lg bg-stone-100 px-2.5 py-1">
                    React 19 + TypeScript
                  </span>
                  <span className="rounded-lg bg-stone-100 px-2.5 py-1">
                    Tailwind CSS v4
                  </span>
                  <span className="rounded-lg bg-stone-100 px-2.5 py-1">
                    AWS Amplify Gen 3
                  </span>
                  <span className="rounded-lg bg-stone-100 px-2.5 py-1">
                    us-west-2
                  </span>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-7">
                {ARCHITECTURE_PILLARS.map((pillar) => {
                  const Icon = pillar.icon
                  return (
                    <div
                      key={pillar.title}
                      className="flex items-start gap-4 rounded-2xl border border-stone-200 bg-[#FAF7F2]/60 p-5"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1C2520] text-amber-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-stone-900">
                          {pillar.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-stone-600">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Competitive Edge Matrix */}
        <section className="mx-auto max-w-6xl px-6 pt-16">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
              Market Gap Filled
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-[#1C2520]">
              Why OpenFamily exists
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">
              Families shouldn’t need a paid calendar app, an ad-heavy photo
              app, and a static spreadsheet just to stay connected and prepared.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-stone-700">
                  <th className="px-5 py-3.5 font-semibold">Capability</th>
                  <th className="bg-amber-50/80 px-5 py-3.5 font-bold text-amber-950">
                    OpenFamily
                  </th>
                  <th className="px-5 py-3.5 font-medium">Cozi / TimeTree</th>
                  <th className="px-5 py-3.5 font-medium">Tinybeans / FamilyAlbum</th>
                  <th className="px-5 py-3.5 font-medium">Static PDF Binders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600">
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    Editorial Timeline &amp; Keepsake Print
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ Included + Prompts
                  </td>
                  <td className="px-5 py-3">✗ No</td>
                  <td className="px-5 py-3">Partial (ads / upload caps)</td>
                  <td className="px-5 py-3">✗ No</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    Smart Capture (Paste Text → Draft)
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ Confirm-before-save
                  </td>
                  <td className="px-5 py-3">✗ Manual entry</td>
                  <td className="px-5 py-3">✗ Manual entry</td>
                  <td className="px-5 py-3">✗ Manual entry</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    Private Family Chat → Save to Journey
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ RLS Group + 1-click Save
                  </td>
                  <td className="px-5 py-3">Event chat only</td>
                  <td className="px-5 py-3">Comments only</td>
                  <td className="px-5 py-3">✗ No</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    First 48 Hours Emergency Readiness
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ Live Score + Playbook
                  </td>
                  <td className="px-5 py-3">✗ No</td>
                  <td className="px-5 py-3">✗ No</td>
                  <td className="px-5 py-3">Static / goes stale</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    DB-Enforced Record Privacy (RLS)
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ PRIVATE / SHARED / SELECTED
                  </td>
                  <td className="px-5 py-3">Basic sharing</td>
                  <td className="px-5 py-3">Invite-only feed</td>
                  <td className="px-5 py-3">File-level only</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-medium text-stone-900">
                    Pricing / Ads / Ownership
                  </td>
                  <td className="bg-amber-50/40 px-5 py-3 font-semibold text-emerald-800">
                    ✓ Open Source · No Ads
                  </td>
                  <td className="px-5 py-3">Ads / $39–$80/yr</td>
                  <td className="px-5 py-3">Ads / paid tiers</td>
                  <td className="px-5 py-3">Manual upkeep</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-6 py-16 text-center">
          <div className="rounded-3xl bg-gradient-to-br from-[#1C2520] via-stone-900 to-amber-950 px-6 py-14 text-white shadow-xl">
            <Users className="mx-auto h-8 w-8 text-amber-300" />
            <h2 className="font-display mt-4 text-3xl font-semibold sm:text-4xl">
              Step inside The Rivera-Chen Family
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-stone-300">
              Explore the interactive demo with zero sign-up—chat in Family
              Chat, add memories to Our Journey, use Smart Capture, view
              spending &amp; insurance cover charts, inspect the First 48 Hours
              Emergency Playbook, and ask our local Family Insights helper.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3 text-sm font-semibold text-stone-950 transition hover:bg-amber-400"
              >
                {t('Interactive Demo')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {t('Create Account')}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <BookHeart className="h-4 w-4 text-amber-700" />
            <span className="font-semibold text-stone-800">OpenFamily</span>
            <span>· {t('Preserve yesterday.')} {t('Organize today.')} {t('Write tomorrow.')}</span>
          </div>
          <p>
            MIT Open Source · Built with AWS Amplify Gen 3 ·{' '}
            <span className="font-mono text-stone-700">#personal-expression</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
