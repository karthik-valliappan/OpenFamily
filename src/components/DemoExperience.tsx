import { useState } from 'react'
import {
  ArrowLeft,
  BookHeart,
  Calendar,
  CheckSquare,
  FolderLock,
  Home,
  MapPin,
  Shield,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { DEMO_FAMILY } from '../data/demoFamily'

interface DemoExperienceProps {
  onBack: () => void
  onSignIn: () => void
}

export function DemoExperience({ onBack, onSignIn }: DemoExperienceProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All')
  const categories = ['All', 'Milestone', 'Family Story', 'Adventure']

  const visibleMilestones =
    activeFilter === 'All'
      ? DEMO_FAMILY.milestones
      : DEMO_FAMILY.milestones.filter((m) => m.category === activeFilter)

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-center text-xs font-medium text-amber-950">
        Interactive Demo Mode — Viewing synthetic sample data for{' '}
        <strong>{DEMO_FAMILY.name}</strong>. No real personal or family data is
        stored or exposed.
      </div>

      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div>
              <h1 className="text-base font-semibold text-stone-900">
                {DEMO_FAMILY.name}
              </h1>
              <p className="text-xs text-stone-500">{DEMO_FAMILY.tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            Sign In / Create Real Family
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookHeart className="h-5 w-5 text-amber-700" />
              <h2 className="text-xl font-bold text-stone-900">
                Our Journey (Preview)
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveFilter(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    activeFilter === cat
                      ? 'bg-amber-700 text-white'
                      : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {visibleMilestones.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                  <span className="font-medium text-amber-800">
                    {item.category} · {item.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {item.location}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-stone-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {item.story}
                </p>
                <p className="mt-3 text-xs text-stone-400">
                  Shared by {item.author}
                </p>
              </article>
            ))}
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
              <Users className="h-4 w-4 text-amber-700" />
              Family Members &amp; Roles
            </div>
            <ul className="mt-4 space-y-3">
              {DEMO_FAMILY.members.map((m) => (
                <li
                  key={m.name}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-900">
                      {m.initials}
                    </span>
                    <span className="font-medium text-stone-800">{m.name}</span>
                  </div>
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                    {m.role}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
              <Home className="h-4 w-4 text-amber-700" />
              Roadmap Modules
            </div>
            <ul className="mt-3 space-y-2.5 text-xs text-stone-600">
              <li className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-700" />
                Our Finances &amp; Insurance (Phase 2–3 Live)
              </li>
              <li className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-stone-400" />
                Our Calendar &amp; Reminders (Phase 4)
              </li>
              <li className="flex items-center gap-2">
                <FolderLock className="h-4 w-4 text-stone-400" />
                Our Vault Private S3 Storage (Phase 5)
              </li>
              <li className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-stone-400" />
                Home Tasks &amp; Our Space (Phase 6)
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-stone-400" />
                OpenFamily Intelligence on Bedrock (Phase 7)
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-semibold">
              <Shield className="h-4 w-4 text-emerald-700" />
              Phase 1–3 Live Backend
            </div>
            <p className="mt-1.5 leading-relaxed">
              Sign in to create your own private family, assign roles, issue
              hashed single-use invitations, and manage expenses, budgets,
              savings goals, bills, and insurance policies backed by Amplify
              Gen 3 PostgreSQL RLS.
            </p>
          </div>
        </aside>
      </main>
    </div>
  )
}
