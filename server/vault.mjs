import { createClient } from '@aws-amplifygen3/backend-client-js'
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import formats from '../src/lib/vaultFormats.json' with { type: 'json' }

const maxBytes = 20 * 1024 * 1024
const fields = 'id,family_id,s3_id,s3_state,file_size_bytes,mime_type'
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const categories = ['Identity', 'Insurance', 'Financial', 'Medical', 'Home', 'Memory Photo', 'Other']

function validFile(file) {
  return typeof file.title === 'string' && file.title.trim() && file.title.length <= 140 &&
    typeof file.file_name === 'string' && file.file_name.length > 0 && file.file_name.length <= 255 &&
    typeof file.notes === 'string' && file.notes.length <= 2000 &&
    (file.doc_date === null || /^\d{4}-\d{2}-\d{2}$/.test(file.doc_date)) &&
    categories.includes(file.category) && ['PRIVATE', 'SHARED'].includes(file.visibility) &&
    Number.isInteger(file.file_size_bytes) && file.file_size_bytes > 0 && file.file_size_bytes <= maxBytes &&
    formats.some(f => f.mime === file.mime_type)
}

export function createVaultHandler({ s3, bucket, backendUrl, publishableKey }) {
  const enabled = Boolean(s3 && bucket && backendUrl && publishableKey)
  return async (req, res) => {
    function reply(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' })
      res.end(JSON.stringify(data))
    }
    if (req.method === 'GET') return reply(200, { enabled, maxBytes })
    if (req.method !== 'POST') return reply(405, {})
    if (!enabled) return reply(503, { error: 'S3 storage is not connected.' })
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
    if (!token) return reply(401, { error: 'Sign in again to access the vault.' })
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415, {})
    let input
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 32768) return reply(413, {})
        chunks.push(chunk)
      }
      input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return reply(400, {})
    }
    const { action, family_id, id } = input ?? {}
    if (!uuid.test(family_id) || !['start', 'finish', 'download', 'delete'].includes(action) ||
        (action === 'start' ? !validFile(input) : !uuid.test(id))) {
      return reply(400, { error: 'Check your document details, file format and size.' })
    }

    try {
      const backend = createClient(backendUrl, publishableKey, { webTokenProvider: () => token })
      const documents = () => backend.from('family_documents')
      const byId = query => query.eq('family_id', family_id).eq('id', id)
      const denied = () => reply(403, { error: 'This file is unavailable or you do not have permission.' })
      // INSERT and UPDATE require writer access; a read alone never authorizes a mutation.
      let query
      if (action === 'start') {
        const { title, file_name, file_size_bytes, mime_type, visibility, category, doc_date, notes } = input
        query = documents().insert({
          family_id, title, file_name, file_size_bytes, mime_type, visibility, category, doc_date, notes,
          s3_state: 'pending',
        }).select(fields)
      } else if (action === 'download') {
        query = byId(documents().select(fields)).eq('s3_state', 'ready')
      } else {
        const state = action === 'delete' ? 'deleting' : 'pending'
        query = byId(documents().update({ s3_state: state })).not('s3_state', 'is', null)
        if (action === 'finish') query = query.eq('s3_state', 'pending')
        query = query.select(fields)
      }
      const { data: doc, error } = await query.single()
      if (error || !doc?.s3_id) return denied()
      const key = `vault/${doc.family_id}/${doc.s3_id}`
      const staging = `incoming/${doc.family_id}/${doc.s3_id}`
      const object = { Bucket: bucket, Key: key }
      const temp = { Bucket: bucket, Key: staging }
      const remove = params => s3.send(new DeleteObjectCommand(params))
      if (action === 'start') {
        const url = await getSignedUrl(s3, new PutObjectCommand({
          ...temp, ContentLength: doc.file_size_bytes, ContentType: doc.mime_type, IfNoneMatch: '*',
        }), { expiresIn: 300, signableHeaders: new Set(['content-type', 'content-length', 'if-none-match']) })
        return reply(200, { id: doc.id, url })
      }
      if (action === 'delete') {
        // Keep a retryable, non-downloadable record if storage cleanup fails.
        await remove(temp)
        await remove(object)
        const deleted = await byId(documents().delete()).eq('s3_id', doc.s3_id).eq('s3_state', 'deleting').select('id').single()
        if (deleted.error) return denied()
        return reply(200, { deleted: true })
      }
      if (action === 'download') {
        const url = await getSignedUrl(s3, new GetObjectCommand({
          ...object, ResponseContentDisposition: 'attachment', ResponseCacheControl: 'private, no-store',
        }), { expiresIn: 60 })
        return reply(200, { url })
      }

      // Check the actual prefix and total length, then promote only the inspected object.
      const sample = await s3.send(new GetObjectCommand({ ...temp, Range: 'bytes=0-7' }))
      const bytes = await sample.Body.transformToByteArray()
      const format = formats.find(f => f.mime === doc.mime_type)
      if (!sample.ETag || sample.ContentType !== doc.mime_type ||
          Number(sample.ContentRange?.split('/')[1]) !== doc.file_size_bytes ||
          !format?.header.every((byte, i) => bytes[i] === byte)) {
        return reply(422, { error: 'The uploaded file does not match its format or size.' })
      }
      await s3.send(new CopyObjectCommand({
        ...object, CopySource: `${bucket}/${staging}`, CopySourceIfMatch: sample.ETag,
        MetadataDirective: 'REPLACE', ContentType: doc.mime_type, ContentDisposition: 'attachment',
        CacheControl: 'private, no-store',
      }))
      await remove(temp)
      const saved = await byId(documents().update({ s3_state: 'ready' }))
        .eq('s3_id', doc.s3_id).eq('s3_state', 'pending').select('id').single()
      if (saved.error) return denied()
      return reply(200, { id: doc.id })
    } catch {
      return reply(502, { error: 'Storage request failed. Refresh the vault to check the file status.' })
    }
  }
}

const { BUCKET_NAME, BUCKET_REGION, AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY } = process.env
export const vault = createVaultHandler({
  s3: BUCKET_REGION && new S3Client({ region: BUCKET_REGION, requestChecksumCalculation: 'WHEN_REQUIRED' }),
  bucket: BUCKET_NAME, backendUrl: AMPLIFY_BACKEND_URL, publishableKey: AMPLIFY_BACKEND_PUBLISHABLE_KEY,
})
