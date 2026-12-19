import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { createStorytellingHandler } from '../server/storytelling.mjs'
import { localDraft, selectedStories } from '../src/lib/storytelling.ts'

const input = {
  consent: true, familyId: crypto.randomUUID(), task: 'memory',
  language: 'en', source: 'We planted two apple trees.',
}

test('yearbook context is opt-in, shared only, chronological and limited to story fields', () => {
  const stories = [
    { id: 'a', visibility: 'SHARED', title: 'Trip', date: '2026-08-01', story: 'On the road', author: 'Not sent' },
    { id: 'b', visibility: 'PRIVATE', title: 'Private note' },
    { id: 'c', visibility: 'SHARED', title: 'Unselected' },
    { id: 'd', visibility: 'SHARED', title: 'Home', date: '2026-01-01', story: 'Moving day' },
  ]
  assert.equal(selectedStories(stories, []), '')
  assert.equal(selectedStories(stories, ['a', 'b', 'd']), '2026-01-01 · Home\nMoving day\n\n2026-08-01 · Trip\nOn the road')
})

test('local frames preserve original language and separate questions from drafts', () => {
  assert.match(localDraft('letter', 'hi', 'First snow'), /भविष्य.*\n\nFirst snow/)
  assert.match(localDraft('memory', 'ta', 'First snow'), /நினைவில்.*\n\nFirst snow/)
  assert.equal(localDraft('reflect', 'en', '').split('\n\n').length, 3)
})

async function serve(t, options) {
  const server = createServer(createStorytellingHandler(options))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = `http://127.0.0.1:${server.address().port}/api/storytelling`
  return (body, signedIn = true) => fetch(url, body ? {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(signedIn ? { authorization: 'Bearer synthetic' } : {}) },
  } : {})
}

test('unconfigured endpoint is explicit and cannot generate', async t => {
  const request = await serve(t, {})
  assert.deepEqual(await (await request()).json(), { enabled: false })
  assert.equal((await request(input)).status, 503)
})

test('invalid or unauthorized requests never invoke the model', async t => {
  let attempts = 0
  let calls = 0
  let access = 'denied'
  const request = await serve(t, {
    modelId: 'local-model', authorize: () => { attempts++; return access }, send: () => { calls++ },
  })
  assert.equal((await request(input, false)).status, 401)
  for (const invalid of [{ consent: false }, { source: ' ' }, { source: 'x'.repeat(5001) }, { language: 'other' }, { task: 'other' }]) {
    assert.equal((await request({ ...input, ...invalid })).status, 400)
  }
  assert.equal((await request({ ...input, source: 'x'.repeat(40000) })).status, 413)
  assert.equal(attempts, 0)
  assert.equal((await request(input)).status, 403)
  access = 'limit'
  assert.equal((await request(input)).status, 429)
  assert.equal(calls, 0)
})

test('Converse gets only reviewed text and fixed task instructions', async t => {
  let last
  const request = await serve(t, {
    modelId: 'local-model', authorize: () => 'allowed',
    send: command => {
      last = command.input
      return { stopReason: 'end_turn', output: { message: { content: [{ text: 'A draft.' }] } } }
    },
  })
  for (const task of ['memory', 'yearbook', 'letter', 'translate', 'reflect']) {
    const res = await request({ ...input, task, language: 'ta', modelId: 'other', extra: 'not part of the notes' })
    assert.deepEqual(await res.json(), { text: 'A draft.' })
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.equal(last.modelId, 'local-model')
    assert.deepEqual(last.messages, [{ role: 'user', content: [{ text: input.source }] }])
    assert.match(last.system[0].text, /Tamil/)
    assert.ok(!JSON.stringify(last).includes(input.familyId))
    assert.ok(!JSON.stringify(last).includes('not part of the notes'))
  }
})

test('partial model output and internal errors are never shown as drafts', async t => {
  let fail = false
  const request = await serve(t, {
    modelId: 'local-model', authorize: () => 'allowed',
    send: () => {
      if (fail) throw new Error('internal details')
      return { stopReason: 'max_tokens', output: { message: { content: [{ text: 'unfinished' }] } } }
    },
  })
  assert.equal((await request(input)).status, 422)
  fail = true
  const res = await request(input)
  assert.equal(res.status, 502)
  assert.doesNotMatch(await res.text(), /internal details/)
})
