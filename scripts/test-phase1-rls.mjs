import assert from 'node:assert/strict'
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const password = process.env.TEST_USER_PASSWORD
if (!password) {
  throw new Error('Set TEST_USER_PASSWORD before running this test script.')
}

const ts = Date.now()
const emails = {
  a: `test-a-${ts}@example.com`,
  b: `test-b-${ts}@example.com`,
  c: `test-c-${ts}@example.com`,
}

async function createAuthedClient(email, name) {
  const client = createClientFromEnv()
  const signUp = await client.auth.signUp.email({ email, password, name })
  if (signUp.error) {
    throw new Error(`SignUp failed for ${email}: ${signUp.error.message}`)
  }
  const signIn = await client.auth.signIn.email({ email, password })
  if (signIn.error) {
    throw new Error(`SignIn failed for ${email}: ${signIn.error.message}`)
  }
  return client
}

async function run() {
  console.log('Test users created:', Object.values(emails).join(', '))
  const anon = createClientFromEnv()
  const a = await createAuthedClient(emails.a, 'User A')
  const b = await createAuthedClient(emails.b, 'User B')
  const c = await createAuthedClient(emails.c, 'User C')

  // 1. Anon cannot read private tables
  const anonRead = await anon.from('families').select('*')
  assert.ok(anonRead.error, 'Signed-out client must not read families')

  // 2. User A creates Family A via RPC
  const famRes = await a.rpc('create_family_with_admin', {
    p_name: 'Family A',
    p_tagline: 'Phase 1 test',
  })
  assert.ifError(famRes.error)
  const familyA = famRes.data
  assert.ok(familyA?.id, 'Family A must be created')

  // 3. User A issues email-bound viewer invite for User B
  const invRes = await a.rpc('create_family_invitation', {
    p_family_id: familyA.id,
    p_invited_email: emails.b,
    p_role: 'viewer',
    p_expires_hours: 24,
  })
  assert.ifError(invRes.error)
  const invite = Array.isArray(invRes.data) ? invRes.data[0] : invRes.data
  assert.ok(invite?.token, 'Invitation token must be returned once')

  // 4. User C (wrong email) cannot accept User B's invitation
  const wrongAccept = await c.rpc('accept_family_invitation', {
    p_token: invite.token,
  })
  assert.ok(
    wrongAccept.error,
    'User with different email must not accept invitation',
  )

  // 5. User B accepts invitation
  const okAccept = await b.rpc('accept_family_invitation', {
    p_token: invite.token,
  })
  assert.ifError(okAccept.error)

  // 6. Token cannot be reused
  const reuse = await b.rpc('accept_family_invitation', {
    p_token: invite.token,
  })
  assert.ok(reuse.error, 'Accepted invitation token must not be reusable')

  // 7. User B (viewer) sees Family A, but cannot issue invites or update family
  const bFam = await b.from('families').select('*').eq('id', familyA.id)
  assert.ifError(bFam.error)
  assert.equal(bFam.data.length, 1)

  const bInviteAttempt = await b.rpc('create_family_invitation', {
    p_family_id: familyA.id,
    p_invited_email: emails.c,
    p_role: 'adult_member',
    p_expires_hours: 24,
  })
  assert.ok(bInviteAttempt.error, 'Viewer must not issue invitations')

  const bUpdateFam = await b
    .from('families')
    .update({ name: 'Hacked' })
    .eq('id', familyA.id)
    .select()
  assert.equal(
    bUpdateFam.data?.length ?? 0,
    0,
    'Viewer must not update family',
  )

  // 8. User C (outsider) cannot read Family A or its members
  const cFam = await c.from('families').select('*').eq('id', familyA.id)
  assert.ifError(cFam.error)
  assert.equal(cFam.data.length, 0, 'Outsider must not read Family A')

  const cMembers = await c
    .from('family_members')
    .select('*')
    .eq('family_id', familyA.id)
  assert.ifError(cMembers.error)
  assert.equal(cMembers.data.length, 0, 'Outsider must not read members')

  // Cleanup Family A as admin
  await a.from('families').delete().eq('id', familyA.id)
  console.log('ALL PHASE 1 RLS & INVITATION ISOLATION TESTS PASSED.')
  console.log('Remember to delete test users:', Object.values(emails).join(', '))
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
