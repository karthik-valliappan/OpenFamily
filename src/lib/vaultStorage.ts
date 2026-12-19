import { getBackend } from './backend'
import { downloadAttachment, inspectAttachment } from './vaultFile'
import type { FamilyDocument } from '../types/family'

export async function storageLimit() {
  const response = await fetch('/api/vault', { cache: 'no-store' })
  if (!response.ok) throw new Error('Cannot check storage.')
  const data = await response.json()
  if (data.enabled === false) return 0
  if (!data.enabled || !Number.isInteger(data.maxBytes)) throw new Error('Invalid storage status.')
  return data.maxBytes as number
}

async function request(action: string, fields: object) {
  const { data } = await getBackend().auth.getSession()
  if (!data.session?.access_token) throw new Error('Please sign in again.')
  const response = await fetch('/api/vault', {
    method: 'POST', redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify({ action, ...fields }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Vault storage is unavailable.')
  return result
}

type Metadata = Pick<FamilyDocument, 'family_id' | 'title' | 'category' | 'doc_date' | 'notes' | 'visibility'>
const transfer = { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store' } as const

export async function uploadObject(file: File, limit: number, metadata: Metadata) {
  const info = await inspectAttachment(file, limit)
  const { id, url } = await request('start', { ...metadata, ...info })
  const uploaded = await fetch(url, {
    ...transfer, method: 'PUT', body: file,
    headers: { 'Content-Type': info.mime_type, 'If-None-Match': '*' },
  })
  if (!uploaded.ok) throw new Error('Upload failed. Remove the incomplete entry and try again.')
  await request('finish', { family_id: metadata.family_id, id })
}

export async function downloadObject(doc: FamilyDocument) {
  const { url } = await request('download', { family_id: doc.family_id, id: doc.id })
  const response = await fetch(url, transfer)
  if (!response.ok) throw new Error('File unavailable.')
  const bytes = await response.arrayBuffer()
  if (bytes.byteLength !== doc.file_size_bytes) throw new Error('Incomplete file.')
  downloadAttachment(bytes, doc.file_name)
}

export function removeObject(doc: FamilyDocument) {
  return request('delete', { family_id: doc.family_id, id: doc.id })
}
