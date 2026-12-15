import assert from 'node:assert/strict'
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const password = process.env.TEST_USER_PASSWORD
if (!password) {
  throw new Error('Set TEST_USER_PASSWORD before running this test script.')
}

const ts = Date.now()
const emails = {
  a: `test-p23-a-${ts}@example.com`,
  b: `test-p23-b-${ts}@example.com`,
  c: `test-p23-c-${ts}@example.com`,
  d: `test-p23-d-${ts}@example.com`,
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
  const session = await client.auth.getSession()
  const user = session.data?.session?.user
  if (!user?.id) {
    throw new Error(`Session user id missing for ${email}`)
  }
  return { client, user }
}

async function insertOne(client, table, payload) {
  const res = await client.from(table).insert(payload).select().single()
  assert.ifError(res.error)
  assert.ok(res.data?.id, `${table} insert must return a row`)
  return res.data
}

async function run() {
  console.log('Test users created:', Object.values(emails).join(', '))
  const anon = createClientFromEnv()
  const a = await createAuthedClient(emails.a, 'User A')
  const b = await createAuthedClient(emails.b, 'User B')
  const c = await createAuthedClient(emails.c, 'User C')
  const d = await createAuthedClient(emails.d, 'User D')

  // 1. Signed-out client cannot read new private tables
  for (const table of [
    'expenses',
    'budgets',
    'savings_goals',
    'recurring_bills',
    'insurance_policies',
    'insurance_payments',
  ]) {
    const res = await anon.from(table).select('*')
    assert.ok(res.error, `Signed-out client must not read ${table}`)
  }

  // 2. A creates Family A; B (adult_member) and C (viewer) join
  const famRes = await a.client.rpc('create_family_with_admin', {
    p_name: 'Family A Phase 2-3',
    p_tagline: 'Finances and insurance test',
  })
  assert.ifError(famRes.error)
  const familyA = famRes.data
  assert.ok(familyA?.id, 'Family A must be created')

  const inviteB = await a.client.rpc('create_family_invitation', {
    p_family_id: familyA.id,
    p_invited_email: emails.b,
    p_role: 'adult_member',
    p_expires_hours: 24,
  })
  assert.ifError(inviteB.error)
  const tokenB = Array.isArray(inviteB.data) ? inviteB.data[0].token : inviteB.data.token
  const acceptB = await b.client.rpc('accept_family_invitation', { p_token: tokenB })
  assert.ifError(acceptB.error)

  const inviteC = await a.client.rpc('create_family_invitation', {
    p_family_id: familyA.id,
    p_invited_email: emails.c,
    p_role: 'viewer',
    p_expires_hours: 24,
  })
  assert.ifError(inviteC.error)
  const tokenC = Array.isArray(inviteC.data) ? inviteC.data[0].token : inviteC.data.token
  const acceptC = await c.client.rpc('accept_family_invitation', { p_token: tokenC })
  assert.ifError(acceptC.error)

  // 3. Expenses visibility and cross-family isolation
  const sharedExpense = await insertOne(a.client, 'expenses', {
    family_id: familyA.id,
    title: 'Household groceries',
    amount: 120.5,
    category: 'Groceries',
    paid_by: a.user.id,
    spent_on: '2026-12-10',
    visibility: 'SHARED',
  })

  const bExpenses = await b.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.ifError(bExpenses.error)
  assert.equal(bExpenses.data.length, 1, 'Adult member must see shared expense')

  const cExpenses = await c.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.ifError(cExpenses.error)
  assert.equal(cExpenses.data.length, 1, 'Viewer may read shared expense')

  const dExpenses = await d.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.ifError(dExpenses.error)
  assert.equal(dExpenses.data.length, 0, 'Outsider must not read family expenses')

  await insertOne(a.client, 'expenses', {
    family_id: familyA.id,
    title: 'Private personal expense',
    amount: 45,
    category: 'General',
    paid_by: a.user.id,
    spent_on: '2026-12-11',
    visibility: 'PRIVATE',
  })

  const bAfterPrivate = await b.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bAfterPrivate.data.length, 1, 'Private expense must stay hidden from other members')

  await insertOne(a.client, 'expenses', {
    family_id: familyA.id,
    title: 'Selected-member expense',
    amount: 60,
    category: 'Dining',
    paid_by: a.user.id,
    spent_on: '2026-12-12',
    visibility: 'SELECTED_MEMBERS',
    visible_to_user_ids: [b.user.id],
  })

  const bAfterSelected = await b.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bAfterSelected.data.length, 2, 'Selected member must see selected expense')

  const cAfterSelected = await c.client
    .from('expenses')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(cAfterSelected.data.length, 1, 'Unselected viewer must not see selected expense')

  // 4. Adult member can write and edit shared records; viewer is read-only
  const bUpdated = await b.client
    .from('expenses')
    .update({ title: 'Household groceries (updated)' })
    .eq('id', sharedExpense.id)
    .select()
  assert.ifError(bUpdated.error)
  assert.equal(bUpdated.data?.length ?? 0, 1, 'Adult member may update shared expense')

  const cInsertExpense = await c.client.from('expenses').insert({
    family_id: familyA.id,
    title: 'Viewer attempt',
    amount: 10,
    category: 'General',
    paid_by: c.user.id,
    spent_on: '2026-12-12',
    visibility: 'SHARED',
  })
  assert.ok(cInsertExpense.error, 'Viewer must not insert expenses')

  const cUpdateExpense = await c.client
    .from('expenses')
    .update({ title: 'Viewer edit' })
    .eq('id', sharedExpense.id)
    .select()
  assert.equal(cUpdateExpense.data?.length ?? 0, 0, 'Viewer must not update expenses')

  const dInsertExpense = await d.client.from('expenses').insert({
    family_id: familyA.id,
    title: 'Outsider attempt',
    amount: 10,
    category: 'General',
    paid_by: d.user.id,
    spent_on: '2026-12-12',
    visibility: 'SHARED',
  })
  assert.ok(dInsertExpense.error, 'Outsider must not insert into family expenses')

  // 5. Budgets, savings goals, and recurring bills
  const budget = await insertOne(b.client, 'budgets', {
    family_id: familyA.id,
    category: 'Groceries',
    month: '2026-12-01',
    monthly_limit: 600,
    visibility: 'SHARED',
  })
  await insertOne(b.client, 'savings_goals', {
    family_id: familyA.id,
    name: 'Emergency fund',
    target_amount: 10000,
    current_amount: 2500,
    visibility: 'SHARED',
  })
  await insertOne(b.client, 'recurring_bills', {
    family_id: familyA.id,
    name: 'Electricity',
    amount: 110,
    category: 'Utilities',
    frequency: 'monthly',
    next_due_date: '2026-12-20',
    visibility: 'SHARED',
  })

  const aBudget = await a.client.from('budgets').select('*').eq('family_id', familyA.id)
  assert.equal(aBudget.data?.length, 1, 'Admin must see shared budget')
  const dBudget = await d.client.from('budgets').select('*').eq('family_id', familyA.id)
  assert.equal(dBudget.data?.length, 0, 'Outsider must not see budgets')
  const cGoalInsert = await c.client.from('savings_goals').insert({
    family_id: familyA.id,
    name: 'Viewer goal',
    target_amount: 100,
    current_amount: 0,
  })
  assert.ok(cGoalInsert.error, 'Viewer must not insert savings goals')
  const dBill = await d.client
    .from('recurring_bills')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(dBill.data?.length, 0, 'Outsider must not see recurring bills')

  // 6. Insurance policies: private by default, selected sharing, payment inheritance
  const privatePolicy = await insertOne(a.client, 'insurance_policies', {
    family_id: familyA.id,
    insurer: 'Private Insurer',
    policy_name: 'Private Term Life',
    policy_type: 'term_life',
    policy_number: 'SECRET-POLICY-001',
    policyholder: 'User A',
    sum_insured: 500000,
    premium_amount: 1200,
    premium_frequency: 'yearly',
    visibility: 'PRIVATE',
  })

  const bPrivateRead = await b.client
    .from('insurance_policies')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bPrivateRead.data?.length ?? 0, 0, 'Private insurance policy must stay hidden')

  const sharedPolicy = await insertOne(a.client, 'insurance_policies', {
    family_id: familyA.id,
    insurer: 'Shared Insurer',
    policy_name: 'Family Health Floater',
    policy_type: 'family_floater',
    policyholder: 'User A',
    sum_insured: 250000,
    premium_amount: 300,
    premium_frequency: 'quarterly',
    visibility: 'SHARED',
  })

  const bSharedRead = await b.client
    .from('insurance_policies')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bSharedRead.data?.length ?? 0, 1, 'Adult member sees shared policy only')

  await insertOne(a.client, 'insurance_policies', {
    family_id: familyA.id,
    insurer: 'Selected Insurer',
    policy_name: 'Selected Home Policy',
    policy_type: 'home',
    policyholder: 'User A',
    premium_amount: 800,
    premium_frequency: 'yearly',
    visibility: 'SELECTED_MEMBERS',
    visible_to_user_ids: [c.user.id],
  })

  const bSelectedRead = await b.client
    .from('insurance_policies')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bSelectedRead.data?.length ?? 0, 1, 'Unselected adult must not see selected policy')
  const cSelectedRead = await c.client
    .from('insurance_policies')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(cSelectedRead.data?.length ?? 0, 2, 'Selected viewer sees shared and selected policy')

  const aPolicyInsert = await a.client.from('insurance_policies').insert({
    family_id: familyA.id,
    insurer: 'Bad',
    policy_name: 'Invalid',
    policy_type: 'other',
    policyholder: 'A',
    premium_amount: 1,
    visibility: 'SELECTED_MEMBERS',
    visible_to_user_ids: [],
  })
  assert.ok(aPolicyInsert.error, 'Selected-members visibility requires at least one member')

  const privatePayment = await insertOne(a.client, 'insurance_payments', {
    policy_id: privatePolicy.id,
    family_id: familyA.id,
    amount: 1200,
    paid_on: '2026-11-01',
    method: 'Bank transfer',
  })
  assert.ok(privatePayment?.id, 'Owner can record payment on private policy')

  const bPayments = await b.client
    .from('insurance_payments')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bPayments.data?.length ?? 0, 0, 'Payments on private policy must stay hidden')

  await insertOne(a.client, 'insurance_payments', {
    policy_id: sharedPolicy.id,
    family_id: familyA.id,
    amount: 300,
    paid_on: '2026-11-02',
    method: 'Card',
  })
  const bSharedPayments = await b.client
    .from('insurance_payments')
    .select('*')
    .eq('family_id', familyA.id)
  assert.equal(bSharedPayments.data?.length ?? 0, 1, 'Payments on shared policy are visible to members')

  const bPrivatePaymentAttempt = await b.client.from('insurance_payments').insert({
    policy_id: privatePolicy.id,
    family_id: familyA.id,
    amount: 10,
    paid_on: '2026-11-03',
  })
  assert.ok(bPrivatePaymentAttempt.error, 'Member cannot add payment to another member private policy')

  const cPaymentAttempt = await c.client.from('insurance_payments').insert({
    policy_id: sharedPolicy.id,
    family_id: familyA.id,
    amount: 10,
    paid_on: '2026-11-03',
  })
  assert.ok(cPaymentAttempt.error, 'Viewer must not insert insurance payments')

  // 7. Cleanup: deleting the family cascades all Phase 2/3 records
  const del = await a.client.from('families').delete().eq('id', familyA.id)
  assert.ifError(del.error)
  const aRemaining = await a.client.from('expenses').select('*').eq('family_id', familyA.id)
  assert.equal(aRemaining.data?.length ?? 0, 0, 'Family delete must remove expenses')

  console.log('ALL PHASE 2 & 3 RLS, VISIBILITY, ROLE, AND PAYMENT TESTS PASSED.')
  console.log('Remember to delete test users:', Object.values(emails).join(', '))
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
