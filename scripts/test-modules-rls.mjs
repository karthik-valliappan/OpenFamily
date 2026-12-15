import assert from 'node:assert/strict'
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const password = process.env.TEST_USER_PASSWORD
if (!password) {
  throw new Error('Set TEST_USER_PASSWORD before running this test script.')
}

const ts = Date.now()
const emails = {
  admin: `mod-admin-${ts}@example.com`,
  viewer: `mod-viewer-${ts}@example.com`,
  outsider: `mod-outsider-${ts}@example.com`,
}

async function createAuthedClient(email, name) {
  const client = createClientFromEnv()
  const signUp = await client.auth.signUp.email({ email, password, name })
  if (signUp.error) throw new Error(`SignUp failed: ${signUp.error.message}`)
  const signIn = await client.auth.signIn.email({ email, password })
  if (signIn.error) throw new Error(`SignIn failed: ${signIn.error.message}`)
  return client
}

async function run() {
  console.log('Test users created:', Object.values(emails).join(', '))
  const admin = await createAuthedClient(emails.admin, 'Admin')
  const viewer = await createAuthedClient(emails.viewer, 'Viewer')
  const outsider = await createAuthedClient(emails.outsider, 'Outsider')

  const famRes = await admin.rpc('create_family_with_admin', {
    p_name: 'Modules Test Family',
    p_tagline: 'Testing Journey, Calendar, Tasks, Notes',
  })
  assert.ifError(famRes.error)
  const familyId = famRes.data.id

  const invRes = await admin.rpc('create_family_invitation', {
    p_family_id: familyId,
    p_invited_email: emails.viewer,
    p_role: 'viewer',
    p_expires_hours: 24,
  })
  assert.ifError(invRes.error)
  const token = (Array.isArray(invRes.data) ? invRes.data[0] : invRes.data).token
  const accRes = await viewer.rpc('accept_family_invitation', { p_token: token })
  assert.ifError(accRes.error)

  // Admin creates a SHARED memory and a PRIVATE memory
  const sharedMem = await admin
    .from('family_memories')
    .insert({
      family_id: familyId,
      title: 'Shared Milestone',
      category: 'Milestone',
      event_date: '2026-12-15',
      story: 'Visible to family members.',
      visibility: 'SHARED',
    })
    .select()
    .single()
  assert.ifError(sharedMem.error)

  const privMem = await admin
    .from('family_memories')
    .insert({
      family_id: familyId,
      title: 'Private Note',
      category: 'Family Story',
      event_date: '2026-12-15',
      story: 'Only creator should see this.',
      visibility: 'PRIVATE',
    })
    .select()
    .single()
  assert.ifError(privMem.error)

  // Viewer sees SHARED memory only, not PRIVATE memory
  const vMem = await viewer
    .from('family_memories')
    .select('*')
    .eq('family_id', familyId)
  assert.ifError(vMem.error)
  assert.equal(vMem.data.length, 1)
  assert.equal(vMem.data[0].title, 'Shared Milestone')

  // Viewer cannot insert into family_events or family_tasks
  const vEvtIns = await viewer.from('family_events').insert({
    family_id: familyId,
    title: 'Blocked Event',
    event_date: '2026-12-20',
  })
  assert.ok(vEvtIns.error, 'Viewer must not insert events')

  const vTaskIns = await viewer.from('family_tasks').insert({
    family_id: familyId,
    title: 'Blocked Task',
  })
  assert.ok(vTaskIns.error, 'Viewer must not insert tasks')

  // Outsider sees zero memories, events, tasks, notes
  for (const table of [
    'family_memories',
    'family_events',
    'family_tasks',
    'family_notes',
  ]) {
    const outRes = await outsider.from(table).select('*').eq('family_id', familyId)
    assert.ifError(outRes.error)
    assert.equal(outRes.data.length, 0, `Outsider must see 0 rows in ${table}`)
  }

  // Admin creates & deletes task and note
  const tIns = await admin
    .from('family_tasks')
    .insert({ family_id: familyId, title: 'Buy milk', list_type: 'grocery' })
    .select()
    .single()
  assert.ifError(tIns.error)

  const nIns = await admin
    .from('family_notes')
    .insert({
      family_id: familyId,
      title: 'Weekend plan',
      body: 'Hike on Sunday',
      visibility: 'SHARED',
    })
    .select()
    .single()
  assert.ifError(nIns.error)

  // Admin creates a PRIVATE vault document and a SHARED album
  const privDoc = await admin
    .from('family_documents')
    .insert({
      family_id: familyId,
      title: 'Private Passport',
      category: 'Identity',
      visibility: 'PRIVATE',
    })
    .select()
    .single()
  assert.ifError(privDoc.error)

  const vDoc = await viewer
    .from('family_documents')
    .select('*')
    .eq('family_id', familyId)
  assert.ifError(vDoc.error)
  assert.equal(vDoc.data.length, 0, 'Viewer must not see PRIVATE vault document')

  const albIns = await admin
    .from('family_albums')
    .insert({
      family_id: familyId,
      title: 'Family Trips',
      visibility: 'SHARED',
    })
    .select()
    .single()
  assert.ifError(albIns.error)

  const outAlb = await outsider
    .from('family_albums')
    .select('*')
    .eq('family_id', familyId)
  assert.ifError(outAlb.error)
  assert.equal(outAlb.data.length, 0, 'Outsider must see 0 albums')

  // Cleanup family (cascades memories, events, tasks, notes)
  await admin.from('families').delete().eq('id', familyId)
  console.log('ALL CORE MODULES RLS TESTS PASSED.')
  console.log('Remember to delete test users:', Object.values(emails).join(', '))
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
