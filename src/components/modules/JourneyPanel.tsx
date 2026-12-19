import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BookHeart, FolderPlus, Lock, MapPin, Plus, Printer, Search, Trash2, Users } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { todayInput } from '../../lib/finance'
import { StoryCard } from '../StoryCard'
import { Yearbook } from '../Yearbook'
import { WritingDesk } from '../WritingDesk'
import { useRegion } from '../Region'
import type { FamilyAlbum, FamilyMemory, Visibility } from '../../types/family'

interface JourneyPanelProps {
  familyId: string
  familyName: string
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
  familyName,
  userId,
  canWrite,
  isAdmin,
  onError,
}: JourneyPanelProps) {
  const { t, formatDate } = useRegion()
  const [memories, setMemories] = useState<FamilyMemory[]>([])
  const [albums, setAlbums] = useState<FamilyAlbum[]>([])
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('All')
  const [loading, setLoading] = useState(true)
  const [filterCat, setFilterCat] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showAlbumForm, setShowAlbumForm] = useState(false)
  const [albumTitle, setAlbumTitle] = useState('')
  const [albumDesc, setAlbumDesc] = useState('')
  const [memoryAlbumId, setMemoryAlbumId] = useState<string>('')

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<FamilyMemory['category']>('Milestone')
  const [eventDate, setEventDate] = useState(todayInput)
  const [location, setLocation] = useState('')
  const [story, setStory] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('SHARED')
  const [saving, setSaving] = useState(false)

  const loadMemories = useCallback(async () => {
    setLoading(true)
    const backend = getBackend()
    const [memRes, albRes] = await Promise.all([
      backend
        .from('family_memories')
        .select('*')
        .eq('family_id', familyId)
        .order('event_date', { ascending: false }),
      backend
        .from('family_albums')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false }),
    ])
    if (memRes.error) onError(memRes.error.message)
    else setMemories((memRes.data ?? []) as FamilyMemory[])
    if (albRes.error) onError(albRes.error.message)
    else setAlbums((albRes.data ?? []) as FamilyAlbum[])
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
      album_id: memoryAlbumId || null,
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
    setMemoryAlbumId('')
    setShowForm(false)
    await loadMemories()
  }

  async function handleCreateAlbum(e: FormEvent) {
    e.preventDefault()
    if (!albumTitle.trim()) return
    const { error } = await getBackend().from('family_albums').insert({
      family_id: familyId,
      title: albumTitle.trim(),
      description: albumDesc.trim(),
      visibility: 'SHARED',
    })
    if (error) {
      onError(error.message)
      return
    }
    setAlbumTitle('')
    setAlbumDesc('')
    setShowAlbumForm(false)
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
    const albOk = selectedAlbumId === 'All' || m.album_id === selectedAlbumId
    const q = query.trim().toLowerCase()
    const qOk =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.story.toLowerCase().includes(q) ||
      m.location.toLowerCase().includes(q)
    return catOk && albOk && qOk
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50/50 p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-700 text-white shadow-xs">
            <BookHeart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1C2520]">
              {t('Our Journey')}
            </h1>
            <p className="text-xs text-stone-600">
              {memories.length} memories · {albums.length} albums · Preserve your
              family’s milestones, stories, and traditions.
            </p>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Yearbook family={familyName} familyId={familyId} canWrite={canWrite} entries={memories.map(m => ({ ...m, date: m.event_date }))} />
          {memories.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              <Printer className="h-4 w-4" />
              {t('Print Keepsake')}
            </button>
          )}
          {canWrite && (
            <>
              <button
                type="button"
                onClick={() => setShowAlbumForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <FolderPlus className="h-4 w-4" />
                New Album
              </button>
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
              >
                <Plus className="h-4 w-4" />
                {showForm ? t('Close') : t('Add Memory')}
              </button>
            </>
          )}
        </div>
      </div>

      {showAlbumForm && canWrite && (
        <form
          onSubmit={handleCreateAlbum}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4"
        >
          <input
            type="text"
            required
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
            placeholder="Album name (e.g. Summer 2026)"
            className="min-w-[200px] flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={albumDesc}
            onChange={(e) => setAlbumDesc(e.target.value)}
            placeholder="Description (optional)"
            className="min-w-[200px] flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Create Album
          </button>
        </form>
      )}

      {showForm && canWrite && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                {t('Title')}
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
                {t('Category')}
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
                {t('Date')}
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
                {t('Location (Optional)')}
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
              {t('Story')}
            </label>
            <textarea
              required
              rows={3}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder={t('Write the memory or milestone story...')}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <WritingDesk kind="memory" familyId={familyId} original={story} onApply={setStory} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium"
              >
                <option value="SHARED">{t('Share with family')}</option>
                <option value="PRIVATE">{t('Only me')}</option>
              </select>
              {albums.length > 0 && (
                <select
                  value={memoryAlbumId}
                  onChange={(e) => setMemoryAlbumId(e.target.value)}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium"
                >
                  <option value="">No album</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      Album: {a.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-stone-900 px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {saving ? t('Please wait...') : t('Save Memory')}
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
        <div className="flex flex-wrap gap-2">
          {albums.length > 0 && (
            <select
              aria-label="Filter by album"
              value={selectedAlbumId}
              onChange={(e) => setSelectedAlbumId(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All Albums</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search memories...')}
              className="rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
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
        <div className="relative space-y-4 pl-6 before:absolute before:bottom-4 before:left-[11px] before:top-4 before:w-0.5 before:bg-amber-200">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-xs transition hover:border-amber-300"
            >
              <span className="absolute -left-6 top-7 h-3.5 w-3.5 translate-x-[5px] rounded-full bg-amber-600 ring-4 ring-amber-100" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 font-semibold text-amber-950">
                    {m.category}
                  </span>
                  <span className="font-medium text-stone-700">
                    {formatDate(m.event_date)}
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
                      className="no-print text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <h2 className="font-display mt-2.5 text-xl font-semibold text-[#1C2520]">
                {m.title}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                {m.story}
              </p>
              <StoryCard title={m.title} story={m.story} date={m.event_date} />
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
