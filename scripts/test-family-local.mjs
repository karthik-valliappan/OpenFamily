import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import { createStorytellingHandler } from '../server/storytelling.mjs'
import { encodeAttachment } from '../src/lib/vaultFile.ts'
import { parseSmartCapture } from '../src/lib/smartCapture.ts'
import { captureRecord } from '../src/lib/captureRecord.ts'

const { local } = JSON.parse(readFileSync(new URL('../amplify.local.json', import.meta.url), 'utf8'))
assert.match(local.endpoint, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/)
const run = crypto.randomUUID()
const password = crypto.randomUUID()
const today = new Date().toISOString().slice(0, 10)
const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)

async function ok(query) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

async function account(name) {
  const client = createClient(local.endpoint, 'hpk_v1.local')
  const email = `${name}-${run}@example.com`
  await ok(client.auth.signUp.email({ email, password, name }))
  await ok(client.auth.signIn.email({ email, password }))
  return client
}

const admin = await account('author')
const viewer = await account('reader')
const other = await account('other')
const family = await ok(admin.rpc('create_family_in_currency', {
  p_name: 'Local workflow test', p_tagline: 'Synthetic documents and letters', p_currency: 'INR',
}))
assert.equal(family.currency, 'INR')
const legacy = await ok(admin.rpc('create_family_with_admin', { p_name: 'Default currency test' }))
assert.equal(legacy.currency, 'USD')
const invitation = await ok(admin.rpc('create_family_invitation', {
  p_family_id: family.id, p_invited_email: `reader-${run}@example.com`, p_role: 'viewer', p_expires_hours: 24,
}))
await ok(viewer.rpc('accept_family_invitation', { p_token: (invitation[0] ?? invitation).token }))
const joined = await ok(viewer.from('families').select('currency').eq('id', family.id).single())
assert.equal(joined.currency, 'INR')
console.log('Local sign-in, family creation and invitation passed.')

for (const text of ['Memory: Our first snow', 'Paid INR 12 for groceries', 'Dentist tomorrow at 3pm', 'Buy tea and apples']) {
  const { table, rows } = captureRecord(parseSmartCapture(text, new Date(), family.currency), family.id, today, 'PRIVATE')
  const result = await ok(admin.from(table).insert(rows).select('title'))
  assert.equal(result.length, rows.length)
}
console.log('All four signed-in Smart Capture destinations passed.')

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')
const file = await encodeAttachment(new File([png], 'pixel.png', { type: 'image/png' }))
await assert.rejects(encodeAttachment(new File(['not a picture'], 'fake.png', { type: 'image/png' })))
await assert.rejects(encodeAttachment(new File([new Uint8Array(2097153)], 'large.pdf')))
const doc = { family_id: family.id, title: 'Pixel', category: 'Memory Photo', ...file }
await ok(admin.from('family_documents').insert([{
  ...doc, visibility: 'PRIVATE',
}, { ...doc, visibility: 'SHARED' }]))
for (const [client, expected] of [[admin, 2], [viewer, 1], [other, 0]]) {
  const docs = await ok(client.from('family_documents').select('visibility,has_attachment,file_base64').eq('family_id', family.id))
  assert.equal(docs.length, expected)
  for (const row of docs) {
    assert.equal(row.has_attachment, true)
    if (client === viewer) assert.equal(row.visibility, 'SHARED')
    assert.deepEqual(Buffer.from(row.file_base64, 'base64'), png)
  }
}
console.log('Vault file validation, round trip and visibility passed.')

const seal = (client, day, message) => client.rpc('seal_family_capsule', {
  p_family_id: family.id, p_title: 'First winter', p_recipient: 'Future us',
  p_unlock_date: day, p_message: message,
})
const sealed = await ok(seal(admin, future, 'A surprise'))
const ready = await ok(seal(admin, today, 'Welcome home'))
assert.equal(typeof sealed, 'string')
assert.ok((await seal(viewer, today, 'Read-only')).error)
assert.ok((await seal(admin, today, ' ')).error)
for (const client of [admin, viewer, other]) {
  const envelopes = await ok(client.from('family_capsules').select('id').eq('family_id', family.id))
  assert.equal(envelopes.length, client === other ? 0 : 2)
  const letters = await ok(client.from('family_capsule_letters').select('message').in('capsule_id', [sealed, ready]))
  assert.deepEqual(letters, client === other ? [] : [{ message: 'Welcome home' }])
}
console.log('Capsule release, membership, writer roles and transaction rollback passed.')

// Use the actual local auth and Data API, substituting only the model transport.
process.env.AMPLIFY_BACKEND_URL = local.endpoint
process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = 'hpk_v1.local'
let modelCalls = 0
const api = createServer(createStorytellingHandler({
  modelId: 'local-model',
  send: () => {
    modelCalls++
    return { stopReason: 'end_turn', output: { message: { content: [{ text: 'Synthetic draft' }] } } }
  },
}))
await new Promise(resolve => api.listen(0, '127.0.0.1', resolve))
try {
  async function write(client) {
    const { session } = await ok(client.auth.getSession())
    const res = await fetch(`http://127.0.0.1:${api.address().port}/api/storytelling`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ familyId: family.id, task: 'memory', language: 'hi', source: 'First snow', consent: true }),
    })
    await res.json()
    return res.status
  }
  assert.equal(await write(viewer), 403)
  assert.equal(await write(other), 403)
  assert.equal(await write(admin), 200)
  const burst = await Promise.all(Array.from({ length: 10 }, () => write(admin)))
  assert.equal(burst.filter(code => code === 200).length, 9)
  assert.equal(burst.filter(code => code === 429).length, 1)
  assert.equal(modelCalls, 10)
  console.log('Storytelling writer access and concurrent daily limit passed with mocked inference.')
} finally {
  api.close()
}
