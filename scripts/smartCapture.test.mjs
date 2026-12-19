import assert from 'node:assert/strict'
import test from 'node:test'
import { captureRecord } from '../src/lib/captureRecord.ts'
import { currencies, locales, moneyFormatter, preferences } from '../src/lib/regional.ts'
import { todayInput } from '../src/lib/finance.ts'
import { parseSmartCapture as parse } from '../src/lib/smartCapture.ts'

test('expenses preserve thousands and cents without accepting partial amounts', () => {
  assert.equal(parse('paid $1,250.50 rent').amount, 1250.5)
  assert.equal(parse('Bought groceries for $84.50 at farmers market').amount, 84.5)
  assert.equal(parse('Paid USD 2,000 for housing').amount, 2000)
  for (const amount of ['$0', '$1,25', '$10.999']) {
    assert.equal(parse(`paid ${amount} rent`), null)
  }
})

test('regional capture respects the family unit and selected separators', () => {
  const now = new Date(2026, 11, 19)
  assert.equal(parse('Paid ₹1,23,456.75 rent', now, 'INR', 'ta-IN').amount, 123456.75)
  assert.equal(parse('EUR 1.250,50 rent', now, 'EUR', 'de-DE').amount, 1250.5)
  assert.equal(parse('Rent 1.250,50 €', now, 'EUR', 'de-DE').amount, 1250.5)
  assert.equal(parse('£4.10 milk', now, 'GBP', 'en-GB').amount, 4.1)
  assert.equal(parse('Paid $125 rent', now, 'INR'), null)
  assert.equal(parse('Paid ₹100 and $4', now, 'INR'), null)
  assert.equal(parse('Paid EUR 12,45', now, 'EUR', 'en-US'), null)
  assert.equal(parse('நினைவு: முதல் மழை').story, 'முதல் மழை')
  assert.equal(parse('याद: पहली बारिश').story, 'पहली बारिश')
})

test('format preferences validate stored values without changing units', () => {
  assert.deepEqual(preferences('broken'), { language: 'en', locale: 'en-US' })
  assert.deepEqual(preferences('{"language":"ta","locale":"invalid"}'), { language: 'ta', locale: 'en-US' })
  assert.match(moneyFormatter('en-IN', 'INR')(123456.78), /₹1,23,456\.78/)
  assert.match(moneyFormatter('de-DE', 'USD')(123456.78), /123\.456,78\s+\$/)
})

test('each regional amount can be pasted back into Smart Capture', () => {
  for (const locale of locales) {
    for (const currency of currencies) {
      const amount = moneyFormatter(locale, currency)(123456.78)
      const draft = parse(`Paid ${amount} rent`, new Date(), currency, locale)
      assert.equal(draft?.amount, 123456.78, `${locale}: ${amount}`)
      assert.equal(draft.title, 'rent', `${locale}: ${amount}`)
    }
  }
})

test('relative dates use local calendar days across year boundaries', () => {
  const now = new Date(2026, 11, 31, 23, 45)
  assert.equal(todayInput(now), '2026-12-31')
  assert.equal(parse('Dinner today at 7pm', now).date, '2026-12-31')
  assert.equal(parse('Dinner tomorrow at 7pm', now).date, '2027-01-01')
  assert.equal(parse('Dinner at 7pm', now).date, '2027-01-07')
})

test('calendar drafts reject impossible dates and times', () => {
  const draft = parse('Dentist appointment on 2028-02-29 at 3:30 PM')
  assert.equal(draft.title, 'Dentist appointment')
  assert.equal(draft.date, '2028-02-29')
  assert.equal(draft.time, '3:30 PM')
  assert.equal(parse('Meeting on 2026-02-29'), null)
  assert.equal(parse('Dinner at 25pm'), null)
  assert.equal(parse('Dinner at 7:60pm'), null)
})

test('memory and checklist drafts retain their intended type', () => {
  assert.equal(parse('Memory: Dinner tomorrow costs $25').kind, 'memory')
  assert.equal(parse('Memory: '), null)
  assert.deepEqual(parse('Pick up milk, bread, and apples').items, ['milk', 'bread', 'apples'])
})

test('signed-in capture maps a reviewed draft to the selected family and audience', () => {
  const day = '2026-12-31'
  const record = (text, audience = 'PRIVATE') =>
    captureRecord(parse(text, new Date(2026, 11, 31)), 'family-a', day, audience)
  const expense = record('Paid $15.50 for pharmacy')
  assert.equal(expense.table, 'expenses')
  assert.equal(expense.rows[0].amount, 15.5)
  assert.equal(expense.rows[0].spent_on, day)
  assert.equal(expense.rows[0].category, 'Healthcare')
  assert.equal(expense.rows[0].visibility, 'PRIVATE')
  const event = record('Dentist tomorrow at 3pm', 'SHARED')
  assert.equal(event.table, 'family_events')
  assert.equal(event.rows[0].event_date, '2027-01-01')
  assert.equal(event.rows[0].event_time, '3PM')
  assert.equal(event.rows[0].visibility, 'SHARED')
  const memory = record('Memory: First snow')
  assert.equal(memory.table, 'family_memories')
  assert.equal(memory.rows[0].story, 'First snow')
  assert.equal(memory.rows[0].family_id, 'family-a')
  assert.equal(memory.rows[0].visibility, 'PRIVATE')
})

test('long grocery lists are not silently truncated and use the shared task schema', () => {
  const draft = parse('Buy apples, pears, eggs, milk, cheese, lemons, bread, tea and coffee')
  const { table, rows } = captureRecord(draft, 'family-b', '2026-01-01', 'SHARED')
  assert.equal(table, 'family_tasks')
  assert.equal(rows.length, 9)
  assert.deepEqual(rows.at(-1), { title: 'coffee', list_type: 'grocery', family_id: 'family-b' })
})
