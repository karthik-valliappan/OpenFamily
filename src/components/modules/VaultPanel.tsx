import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { FolderLock, Lock, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import type { FamilyDocument, Visibility } from '../../types/family'

interface VaultPanelProps {
  familyId: string
  userId: string
  canWrite: boolean
  isAdmin: boolean
  onError: (msg: string) => void
}

const DOC_CATEGORIES: FamilyDocument['category'][] = [
  'Identity',
  'Insurance',
  'Financial',
  'Medical',
  'Home',
  'Memory Photo',
  'Other',
]

export function VaultPanel({
  familyId,
  userId,
  canWrite,
  isAdmin,
  onError,
}: VaultPanelProps) {
  const [docs, setDocs] = useState<FamilyDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [filterCat, setFilterCat] = useState<string>('All')

  const [title, setTitle] = useState('')
  const [category, setCategory] =
    useState<FamilyDocument['category']>('Identity')
  const [docDate, setDocDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [fileName, setFileName] = useState('')
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE')

  const loadDocs = useCallback(async () => {
    setLoading(true)
    const { data, error } = await getBackend()
      .from('family_documents')
      .select('*')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
    if (error) onError(error.message)
    else setDocs((data ?? []) as FamilyDocument[])
    setLoading(false)
  }, [familyId, onError])

  useEffect(() => {
    void loadDocs()
  }, [loadDocs])

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    const safeFile = fileName.trim() || `${title.trim().toLowerCase().replace(/\s+/g, '-')}.pdf`
    const storageKey = `families/${familyId}/documents/${Date.now()}-${safeFile}`
    const { error } = await getBackend().from('family_documents').insert({
      family_id: familyId,
      title: title.trim(),
      category,
      doc_date: docDate || null,
      file_name: safeFile,
      storage_key: storageKey,
      notes: notes.trim(),
      visibility,
    })
    if (error) {
      onError(error.message)
      return
    }
    setTitle('')
    setFileName('')
    setNotes('')
    await loadDocs()
  }

  async function handleDelete(id: string) {
    const { error } = await getBackend()
      .from('family_documents')
      .delete()
      .eq('id', id)
    if (error) onError(error.message)
    else await loadDocs()
  }

  const visibleDocs =
    filterCat === 'All' ? docs : docs.filter((d) => d.category === filterCat)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
            <FolderLock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900">Our Vault</h1>
            <p className="text-xs text-stone-600">
              Private-by-default family document registry with PostgreSQL RLS
              visibility (`PRIVATE` or `SHARED`).
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          S3 Key Layout Ready (`families/{familyId.slice(0, 8)}.../documents/`)
        </span>
      </div>

      {canWrite && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-stone-200 bg-white p-6"
        >
          <h2 className="text-sm font-semibold text-stone-900">
            Register Family Document
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title (e.g. Passport Copy)"
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as FamilyDocument['category'])
              }
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={docDate}
              onChange={(e) => setDocDate(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            >
              <option value="PRIVATE">Private (only me)</option>
              <option value="SHARED">Shared with family</option>
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Reference filename (optional, e.g. policy-2026.pdf)"
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes or storage location"
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Save to Vault
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {['All', ...DOC_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              filterCat === cat
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
          Loading vault documents...
        </div>
      ) : visibleDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-xs text-stone-500">
          No documents in this view yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visibleDocs.map((doc) => (
            <div
              key={doc.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-stone-900">
                    {doc.title}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600">
                    {doc.visibility === 'PRIVATE' ? (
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
                <p className="text-stone-500">
                  {doc.category}
                  {doc.doc_date ? ` · ${doc.doc_date}` : ''}
                  {doc.file_name ? ` · ${doc.file_name}` : ''}
                </p>
                {doc.notes && <p className="text-stone-600">{doc.notes}</p>}
              </div>
              {canWrite && (doc.created_by === userId || isAdmin) && (
                <button
                  type="button"
                  onClick={() => void handleDelete(doc.id)}
                  aria-label={`Delete ${doc.title}`}
                  className="text-stone-400 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
