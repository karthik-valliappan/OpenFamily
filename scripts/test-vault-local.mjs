import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import { CreateBucketCommand, ListObjectsV2Command, PutBucketCorsCommand, S3Client } from '@aws-sdk/client-s3'
import { createVaultHandler } from '../server/vault.mjs'
import { inspectAttachment } from '../src/lib/vaultFile.ts'

const { local } = JSON.parse(readFileSync(new URL('../amplify.local.json', import.meta.url), 'utf8'))
assert.match(local.endpoint, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/)
const publishableKey = 'hpk_v1.local'
const run = crypto.randomUUID()
const bucket = `test-${run}`
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')
const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(7 * 1024 * 1024), Buffer.from('%%EOF')])
const jpeg = Buffer.from([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 255, 217])

async function ok(query) {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

async function account(name) {
  const db = createClient(local.endpoint, publishableKey)
  const email = `${name}-${run}@example.com`
  const password = crypto.randomUUID()
  await ok(db.auth.signUp.email({ email, password, name }))
  await ok(db.auth.signIn.email({ email, password }))
  return { db, email }
}

// Only the in-memory emulator is used. Never read AWS profiles or print signed URLs.
const python = process.env.MOTO_PYTHON || (process.platform === 'win32'
  ? '.venv-s3-test/Scripts/python.exe' : '.venv-s3-test/bin/python')
const moto = spawn(python, ['-u', '-c', `
import logging, sys
from moto.server import ThreadedMotoServer
logging.disable(logging.CRITICAL)
server = ThreadedMotoServer(ip_address='127.0.0.1', port=0, verbose=False)
server.start()
print(server.get_host_and_port()[1])
sys.stdin.readline()
server.stop()
`], { stdio: ['pipe', 'pipe', 'inherit'] })
let api
try {
  const port = await new Promise((resolve, reject) => {
    moto.once('error', reject)
    moto.once('exit', () => reject(new Error('Install moto[server,s3] in .venv-s3-test first.')))
    createInterface({ input: moto.stdout }).once('line', resolve)
  })
  assert.match(port, /^\d+$/)
  const endpoint = `http://127.0.0.1:${port}`
  const s3 = new S3Client({
    endpoint, forcePathStyle: true, region: 'us-east-1', requestChecksumCalculation: 'WHEN_REQUIRED',
    credentials: { accessKeyId: 'local-test', secretAccessKey: 'local-test' },
  })
  await s3.send(new CreateBucketCommand({ Bucket: bucket }))
  const origin = 'http://localhost:5173'
  await s3.send(new PutBucketCorsCommand({ Bucket: bucket, CORSConfiguration: { CORSRules: [{
    AllowedMethods: ['GET', 'PUT'], AllowedOrigins: [origin],
    AllowedHeaders: ['content-type', 'if-none-match', 'cache-control', 'pragma'],
  }] } }))
  const objects = async () => (await s3.send(new ListObjectsV2Command({ Bucket: bucket }))).Contents ?? []
  let failRemoval = false
  s3.middlewareStack.add(next => async args => {
    if (failRemoval && args.input.Key?.startsWith('vault/')) throw new Error('Simulated storage outage')
    return next(args)
  }, { step: 'initialize', name: 'simulateStorageOutage' })
  api = createServer(createVaultHandler({ s3, bucket, backendUrl: local.endpoint, publishableKey }))
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${api.address().port}/api/vault`
  const config = await (await fetch(url)).json()
  assert.deepEqual(config, { enabled: true, maxBytes: 20971520 })
  const admin = await account('owner')
  const viewer = await account('viewer')
  const other = await account('other')
  const family = await ok(admin.db.rpc('create_family_with_admin', { p_name: 'Local S3 family' }))
  const invitation = await ok(admin.db.rpc('create_family_invitation', {
    p_family_id: family.id, p_invited_email: viewer.email, p_role: 'viewer', p_expires_hours: 24,
  }))
  await ok(viewer.db.rpc('accept_family_invitation', { p_token: (invitation[0] ?? invitation).token }))

  async function call(user, action, values, expected = 200) {
    const headers = { 'Content-Type': 'application/json' }
    if (user) headers.Authorization = `Bearer ${(await ok(user.db.auth.getSession())).session.access_token}`
    const response = await fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ family_id: family.id, action, ...values }),
    })
    assert.equal(response.status, expected, `${action}: expected ${expected}, got ${response.status}`)
    assert.match(response.headers.get('cache-control'), /no-store/)
    return response.json()
  }
  const photo = {
    title: 'First snow', notes: '', visibility: 'PRIVATE', category: 'Memory Photo', doc_date: null,
    ...await inspectAttachment(new File([png], 'photo.png', { type: 'image/png' }), config.maxBytes),
  }
  await assert.rejects(inspectAttachment(new File(['wrong'], 'image.png'), config.maxBytes))
  await call(null, 'start', photo, 401)
  await call(viewer, 'start', photo, 403)
  await call(other, 'start', photo, 403)
  await call(admin, 'start', { ...photo, file_size_bytes: config.maxBytes + 1 }, 400)
  await call(admin, 'start', { ...photo, mime_type: 'application/zip' }, 400)
  console.log('Authentication, membership, viewer restrictions and file limits passed.')

  async function stage(file, bytes) {
    const start = await call(admin, 'start', file)
    const target = new URL(start.url)
    assert.equal(target.origin, endpoint)
    assert.ok(!target.pathname.includes(file.file_name))
    assert.equal(target.searchParams.get('X-Amz-Expires'), '300')
    assert.equal(target.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host;if-none-match')
    const preflight = await fetch(target, {
      method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT',
        'Access-Control-Request-Headers': 'content-type,if-none-match' },
    })
    assert.ok(preflight.ok)
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
    const uploaded = await fetch(target, {
      method: 'PUT', body: bytes, headers: { 'Content-Type': file.mime_type, 'If-None-Match': '*' },
    })
    assert.equal(uploaded.status, 200)
    return { id: start.id }
  }
  const bad = await stage(photo, Buffer.alloc(png.length))
  await call(admin, 'finish', bad, 422)
  await call(admin, 'download', bad, 403)
  await call(admin, 'delete', bad)
  assert.equal((await objects()).length, 0)
  console.log('Invalid file signature rejected and incomplete upload cleaned up.')

  const privatePhoto = await stage(photo, png)
  await call(admin, 'finish', privatePhoto)
  await call(viewer, 'download', privatePhoto, 403)
  const secondPhoto = await stage({
    ...photo, ...await inspectAttachment(new File([jpeg], 'photo.jpg', { type: 'image/jpeg' }), config.maxBytes),
  }, jpeg)
  await call(admin, 'finish', secondPhoto)
  const shared = await stage({
    ...photo, file_size_bytes: pdf.length, mime_type: 'application/pdf', visibility: 'SHARED',
    title: 'Shared document', file_name: 'policy.pdf', category: 'Insurance',
  }, pdf)
  await call(viewer, 'download', shared, 403)
  await call(admin, 'finish', shared)
  await call(other, 'download', shared, 403)
  await call(viewer, 'delete', shared, 403)
  for (const [user, doc, expected] of [[admin, privatePhoto, png], [admin, secondPhoto, jpeg], [viewer, shared, pdf]]) {
    const download = await call(user, 'download', doc)
    const target = new URL(download.url)
    assert.equal(target.origin, endpoint)
    assert.equal(target.searchParams.get('X-Amz-Expires'), '60')
    const response = await fetch(target, { headers: { Origin: origin } })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(expected))
  }
  const stored = await objects()
  assert.equal(stored.length, 3)
  assert.ok(stored.every(item => item.Key.startsWith(`vault/${family.id}/`)))
  const rows = await ok(admin.db.from('family_documents').select('file_base64,s3_state').eq('family_id', family.id))
  assert.equal(rows.length, 3)
  assert.ok(rows.every(row => row.file_base64 === null && row.s3_state === 'ready'))
  console.log('Private PNG/JPEG and shared 7 MiB PDF transfers, CORS, metadata separation and staging cleanup passed.')
  failRemoval = true
  await call(admin, 'delete', shared, 502)
  failRemoval = false
  await call(viewer, 'download', shared, 403)
  await call(admin, 'delete', shared)
  await call(admin, 'delete', privatePhoto)
  await call(admin, 'delete', secondPhoto)
  assert.equal((await objects()).length, 0)
  assert.deepEqual(await ok(admin.db.from('family_documents').select('id').eq('family_id', family.id)), [])
  console.log('Removal retry, S3 object cleanup and metadata removal passed.')
} finally {
  api?.close()
  moto.stdin.end()
}
