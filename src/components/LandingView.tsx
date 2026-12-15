import {
  BookHeart,
  Calendar,
  CheckSquare,
  FolderLock,
  Home,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'

interface LandingViewProps {
  onOpenDemo: () => void
  onOpenAuth: (mode: 'signin' | 'signup') => void
  hasInviteToken: boolean
}

const MODULES = [
  {
    name: 'Our Journey',
    tag: 'Signature · Personal Expression',
    description:
      'A chronological family timeline for milestones, stories, photographs, and shared memories.',
    icon: BookHeart,
    highlight: true,
  },
  {
    name: 'Our Home',
    tag: 'Phase 1 Live',
    description:
      'Shared family dashboard, role-based membership, and private family spaces.',
    icon: Home,
    highlight: false,
  },
  {
    name: 'Our Finances & Insurance',
    tag: 'Phase 2–3 Live',
    description:
      'Household expenses, monthly budgets, savings goals, recurring bills, and private-by-default insurance policies with renewal tracking.',
    icon: Wallet,
    highlight: false,
  },
  {
    name: 'Our Calendar',
    tag: 'Coming in Phase 4',
    description:
      'Birthdays, anniversaries, appointments, and shared family occasions.',
    icon: Calendar,
    highlight: false,
  },
  {
    name: 'Home Tasks & Our Space',
    tag: 'Coming in Phase 6',
    description:
      'Shared household tasks, grocery lists, family notes, and announcements.',
    icon: CheckSquare,
    highlight: false,
  },
  {
    name: 'Our Vault & OpenFamily AI',
    tag: 'Coming in Phase 5 & 7',
    description:
      'Private S3 document storage and a permission-aware Amazon Bedrock assistant.',
    icon: FolderLock,
    highlight: false,
  },
]

export function LandingView({
  onOpenDemo,
  onOpenAuth,
  hasInviteToken,
}: LandingViewProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/70 via-stone-50 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white shadow-sm">
            <BookHeart className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-stone-900">
            OpenFamily
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenDemo}
            className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
          >
            Live Demo
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signin')}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
          >
            {hasInviteToken ? 'Sign In to Accept Invite' : 'Sign In'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-100/70 px-3.5 py-1 text-xs font-medium text-amber-900">
            <Sparkles className="h-3.5 w-3.5" />
            Personal Expression · Built with AWS Amplify Gen 3
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
            One space. One journey. One family.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-stone-600">
            OpenFamily brings your family’s stories, milestones, and everyday
            coordination into one private, role-protected digital home—anchored
            by <strong>Our Journey</strong>.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenDemo}
              className="rounded-xl bg-amber-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800"
            >
              Explore Interactive Demo (No Sign-Up)
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="rounded-xl border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100"
            >
              Create Your Family Space
            </button>
          </div>
        </section>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon
            return (
              <div
                key={mod.name}
                className={`rounded-2xl border p-6 transition ${
                  mod.highlight
                    ? 'border-amber-300 bg-amber-50/60 shadow-sm'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      mod.highlight
                        ? 'bg-amber-700 text-white'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      mod.highlight
                        ? 'bg-amber-200/80 text-amber-950'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {mod.tag}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-stone-900">
                  {mod.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {mod.description}
                </p>
              </div>
            )
          })}
        </section>

        <section className="mt-14 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              <div>
                <h3 className="text-base font-semibold text-stone-900">
                  Privacy by Design &amp; PostgreSQL Row-Level Security
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  Every family record is isolated server-side in AWS Amplify Gen
                  3. Invitations use single-use, email-bound SHA-256 token
                  hashes with automatic expiration.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <MessageSquareHeart className="h-4 w-4 text-amber-700" />
              Phase 1–3 Live
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
