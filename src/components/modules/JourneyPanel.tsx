import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BookHeart, Lock, MapPin, Plus, Search, Trash2, Users } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import type { FamilyMemory, Visibility } from '../../types/family'

interface JourneyPanelProps {
  familyId: string
  userId: string
  canWrite: boolean
  isAdmin: boolean
  onError: (msg: string) => void
}

const CATEGORIES: FamilyMemory['category'][] = [
  'Milestone',
  'Family Story',
  'Adventure',
  'Celebration',
  'Tradition',
]

export function JourneyPanel({
  familyId,
  userId,
  canWrite,
  isAdmin,
  onError,
}: JourneyPanelProps) {
  const [memories, setMemories] = useState<FamilyMemory[]>([])
  const [loading, setLoading] = useState(true)
  const [filterCat, setFilterCat] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<FamilyMemory['category']>('Milestone')
  const [eventDate, setEventDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [location, setLocation] = useState('')
  const [story, setStory] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [saving, setSaving] = useState(false)

  const loadMemories = useCallback(async () => {
    setLoading(true)
    const { data, error } = await getBackend()
      .from('family_memories')
      .select('*')
      .eq('family_id', familyId)
      .order('event_date', { ascending: false })
    if (error) {
      onError(error.message)
    } else {
      setMemories((data ?? []) as FamilyMemory[])
    }
    setLoading(false)
  }, [familyId, onError])

  useEffect(() => {
    void loadMemories()
  }, [loadMemories])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!title.trim() || !story.trim()) return
    setSaving(true)
    const { error } = await getBackend().from('family_memories').insert({
      family_id: familyId,
      title: title.trim(),
      category,
      event_date: eventDate,
      location: location.trim(),
      story: story.trim(),
      visibility,
    })
    setSaving(false)
    if (error) {
      onError(error.message)
      return
    }
    setTitle('')
    setLocation('')
    setStory('')
    setShowForm(false)
    await loadMemories()
  }

  async function handleDelete(id: string) {
    const { error } = await getBackend()
      .from('family_memories')
      .delete()
      .eq('id', id)
    if (error) {
      onError(error.message)
      return
    }
    await loadMemories()
  }

  const filtered = memories.filter((m) => {
    const catOk = filterCat === 'All' || m.category === filterCat
    const q = query.trim().toLowerCase()
    const qOk =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.story.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q)
    return catOk && qOk
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-700 text-white">
            <BookHeart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900">Our Journey</h1>
            <p className="text-xs text-stone-600">
              Preserve your family’s milestones, stories, and traditions in one
              shared timeline.
            </p>
          </div>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'Close' : 'Add Memory'}
          </button>
        )}
      </div>

      {showForm && canWrite && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Keys to our first home"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as FamilyMemory['category'])
                }
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Date
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Location (Optional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Portland, OR"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">
              Story
            </label>
            <textarea
              required
              rows={3}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Write the memory or milestone story..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium"
            >
              <option value="SHARED">Shared with family</option>
              <option value="PRIVATE">Private (only me)</option>
            </select>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-stone-900 px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Memory'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filterCat === cat
                  ? 'bg-amber-700 text-white'
                  : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search memories..."
            className="rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          Loading memories...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
          No memories match yet. {canWrite ? 'Add your first family milestone above!' : ''}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="rounded-2xl border border-stone-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-800">
                    {m.category} · {m.event_date}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                    {m.visibility === 'PRIVATE' ? (
                      <>
                        <Lock className="h-3 w-3" /> Private
                      </>
                    ) : (
                      <>
                        <Users className="h-3 w-3" /> Shared
                      </>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {m.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {m.location}
                    </span>
                  )}
                  {canWrite && (m.created_by === userId || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(m.id)}
                      aria-label={`Delete ${m.title}`}
                      className="text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <h2 className="mt-2 text-lg font-semibold text-stone-900">
                {m.title}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                {m.story}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
