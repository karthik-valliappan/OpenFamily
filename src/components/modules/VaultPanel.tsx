import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Download, FolderLock, Lock, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { todayInput } from '../../lib/finance'
import { useRegion } from '../Region'
import { downloadAttachment, encodeAttachment } from '../../lib/vaultFile'
import { downloadObject, removeObject, storageLimit, uploadObject } from '../../lib/vaultStorage'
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
  const { t, formatDate } = useRegion()
  const [docs, setDocs] = useState<FamilyDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [filterCat, setFilterCat] = useState<string>('All')

  const [title, setTitle] = useState('')
  const [category, setCategory] =
    useState<FamilyDocument['category']>('Identity')
  const [docDate, setDocDate] = useState(todayInput)
  const [fileName, setFileName] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [limit, setLimit] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [notes, setNotes] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('PRIVATE')

  const loadDocs = useCallback(async () => {
    setLoading(true)
    const { data, error } = await getBackend()
      .from('family_documents')
      .select('id,family_id,created_by,title,category,doc_date,file_name,mime_type,file_size_bytes,has_attachment,s3_state,storage_key,notes,visibility,visible_to_user_ids,created_at')
      .eq('family_id', familyId)
      .order('created_at', { ascending: false })
    if (error) onError(error.message)
    else setDocs((data ?? []) as FamilyDocument[])
    setLoading(false)
  }, [familyId, onError])

  useEffect(() => {
    void loadDocs()
    void storageLimit().then(setLimit).catch(() => setLimit(-1))
  }, [loadDocs])

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!title.trim() || saving) return
    const form = e.currentTarget
    setSaving(true)
    setFeedback('')
    try {
      const metadata = {
        family_id: familyId, title: title.trim(), category, doc_date: docDate || null,
        notes: notes.trim(), visibility,
      }
      if (attachment && (limit === null || limit < 0)) throw new Error('Refresh to check file storage.')
      if (attachment && limit) {
        await uploadObject(attachment, limit, metadata)
      } else {
        const file = attachment ? await encodeAttachment(attachment) : { file_name: fileName.trim() }
        const { error } = await getBackend().from('family_documents').insert({ ...metadata, ...file })
        if (error) throw new Error(error.message)
      }
      form.reset()
      setTitle('')
      setFileName('')
      setAttachment(null)
      setNotes('')
      setVisibility('PRIVATE')
      setFilterCat('All')
      setFeedback(attachment ? 'File saved to your vault.' : 'Reference saved without a file.')
      await loadDocs()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not save this document.')
      if (attachment && limit) await loadDocs()
    } finally {
      setSaving(false)
    }
  }

  async function download(doc: FamilyDocument) {
    setDownloading(doc.id)
    try {
      if (doc.s3_state === 'ready') return await downloadObject(doc)
      const { data, error } = await getBackend().from('family_documents')
        .select('file_base64,file_name').eq('family_id', familyId).eq('id', doc.id).single()
      if (error || !data?.file_base64) throw new Error('File unavailable.')
      downloadAttachment(data.file_base64, data.file_name)
    } catch {
      onError('Could not download this file. Refresh the vault and try again.')
    } finally {
      setDownloading(null)
    }
  }

  async function handleDelete(doc: FamilyDocument) {
    if (deleting || !window.confirm('Delete this vault entry and any attached file?')) return
    setDeleting(doc.id)
    try {
      if (doc.s3_state) await removeObject(doc)
      else {
        const { error } = await getBackend().from('family_documents').delete()
          .eq('id', doc.id).eq('family_id', familyId).is('s3_state', null).select('id').single()
        if (error) throw new Error(error.message)
      }
      setFeedback('Entry deleted.')
    } catch {
      onError('Could not finish removal. Check storage and retry deletion.')
    } finally {
      setDeleting(null)
      await loadDocs()
    }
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
            <h1 className="text-xl font-bold text-stone-900">{t('Our Vault')}</h1>
            <p className="text-xs text-stone-600">
              Store a document or photo, or keep a reference to its location.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          Private by default
        </span>
      </div>

      {canWrite && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-stone-200 bg-white p-6"
        >
          <h2 className="text-sm font-semibold text-stone-900">
            Add a document or photo
          </h2>
          <fieldset disabled={saving} className="min-w-0 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              maxLength={140}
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
          <label className="block rounded-xl border border-dashed border-amber-400 bg-amber-50 p-4 text-xs font-semibold">
            {limit === null ? 'Checking file storage...' : limit < 0 ? 'Storage unavailable. Refresh to retry, or save a reference.'
              : `Attach a PDF, PNG or JPEG (optional) · ${limit ? `Private Amazon S3 · up to ${limit / 1048576} MiB` : 'Database storage · up to 2 MiB'}`}
            <input
              type="file"
              disabled={limit === null || limit < 0}
              accept="application/pdf,image/jpeg,image/png"
              onChange={e => { setAttachment(e.target.files?.[0] ?? null); setFeedback('') }}
              className="mt-2 block w-full font-normal file:mr-3 file:rounded-lg file:bg-white file:px-3 file:py-2"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              disabled={!!attachment}
              value={attachment?.name ?? fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Reference filename (optional, e.g. policy-2026.pdf)"
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes or storage location"
              maxLength={2000}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : attachment ? 'Upload to Vault' : 'Save reference'}
          </button>
          </fieldset>
          {feedback && <p role="status" className="text-sm text-stone-700">{feedback}</p>}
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
              <div className="min-w-0 space-y-1 wrap-anywhere">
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
                  {doc.doc_date ? ` · ${formatDate(doc.doc_date)}` : ''}
                  {doc.file_name ? ` · ${doc.file_name}` : ''}
                </p>
                {doc.notes && <p className="text-stone-600">{doc.notes}</p>}
                {doc.s3_state && <p className="font-medium text-stone-600">
                  {doc.s3_state === 'ready' ? 'Amazon S3' : doc.s3_state === 'pending'
                    ? 'Incomplete upload. Remove this entry and upload again.' : 'Removal incomplete. Retry deletion.'}
                </p>}
                {doc.has_attachment || doc.s3_state === 'ready' ? (
                  <button type="button" disabled={!!downloading} onClick={() => void download(doc)}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-900">
                    <Download size={14} />
                    {downloading === doc.id ? 'Downloading...' : `Download (${Math.ceil(doc.file_size_bytes / 1024)} KiB)`}
                  </button>
                ) : !doc.s3_state && <p className="text-stone-500">Reference only</p>}
              </div>
              {canWrite && (doc.created_by === userId || isAdmin) && (
                <button
                  type="button"
                  disabled={!!deleting || saving}
                  onClick={() => void handleDelete(doc)}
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
