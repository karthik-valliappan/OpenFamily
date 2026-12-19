import { todayInput } from './finance.ts'
import { symbols, type Currency, type Locale } from './regional.ts'

export type CaptureDraft =
  | {
      kind: 'expense'
      title: string
      amount: number
      category: 'Groceries' | 'Housing' | 'Utilities' | 'Dining' | 'Travel' | 'Health'
      summary: string
    }
  | {
      kind: 'event'
      title: string
      date: string
      time: string
      category: 'Anniversary' | 'Birthday' | 'Family Event' | 'Appointment' | 'Holiday'
      summary: string
    }
  | {
      kind: 'grocery'
      items: string[]
      summary: string
    }
  | {
      kind: 'memory'
      title: string
      story: string
      category: 'Milestone' | 'Family Story' | 'Adventure' | 'Celebration' | 'Tradition'
      location: string
      summary: string
    }

const ISO_DATE_RE = /\b(\d{4}-\d{2}-\d{2})\b/
const TIME_RE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i
const AMOUNT_RE = /([$₹€£]|\b(?:US\$|USD|INR|EUR|GBP))\s*(\d+(?:[.,]\d+)*)|(\d+(?:[.,]\d+)*)\s*([$₹€£]|US\$|(?:USD|INR|EUR|GBP)\b)/i
const RELATIVE_DATE_RE = /\b(today|tomorrow)\b/i

function detectExpenseCategory(
  lower: string,
): 'Groceries' | 'Housing' | 'Utilities' | 'Dining' | 'Travel' | 'Health' {
  if (/grocer|market|produce|pantry|milk|trader joe|costco/.test(lower)) return 'Groceries'
  if (/rent|mortgage|repair|hoa|housing/.test(lower)) return 'Housing'
  if (/electric|water|gas|fiber|internet|utility|bill/.test(lower)) return 'Utilities'
  if (/dinner|lunch|coffee|ramen|restaurant|cafe|pizza/.test(lower)) return 'Dining'
  if (/flight|hotel|road trip|uber|train|travel/.test(lower)) return 'Travel'
  if (/doctor|dental|dentist|clinic|pharmacy|health|copay|hospital/.test(lower)) return 'Health'
  return 'Groceries'
}

function detectEventCategory(
  lower: string,
): 'Anniversary' | 'Birthday' | 'Family Event' | 'Appointment' | 'Holiday' {
  if (/birthday|bday/.test(lower)) return 'Birthday'
  if (/anniversary/.test(lower)) return 'Anniversary'
  if (/doctor|dentist|appointment|checkup|school meeting|renewal|review/.test(lower)) return 'Appointment'
  if (/holiday|thanksgiving|christmas|diwali|new year/.test(lower)) return 'Holiday'
  return 'Family Event'
}

function detectMemoryCategory(
  lower: string,
): 'Milestone' | 'Family Story' | 'Adventure' | 'Celebration' | 'Tradition' {
  if (/trip|hike|road|beach|mountain|camp|travel/.test(lower)) return 'Adventure'
  if (/birthday|party|celebrat|wedding|thanksgiving|graduation/.test(lower)) return 'Celebration'
  if (/tradition|recipe|sunday|grandma|grandpa/.test(lower)) return 'Tradition'
  if (/first |keys|new home|born|milestone/.test(lower)) return 'Milestone'
  return 'Family Story'
}

export function parseSmartCapture(
  raw: string, now = new Date(), currency: Currency = 'USD', locale: Locale = 'en-US',
): CaptureDraft | null {
  const text = raw.trim()
  if (!text) return null
  const lower = text.toLowerCase()

  // 1. Explicit memory prefix
  const memoryPrefix = /^(memory|story|milestone|journal|நினைவு|याद)\s*:\s*/i
  if (memoryPrefix.test(text)) {
    const cleaned = text.replace(memoryPrefix, '').trim()
    if (!cleaned) return null
    const locMatch = cleaned.match(/\b(?:at|in)\s+([A-Z][A-Za-z\s,]{2,28})$/)
    const location = locMatch ? locMatch[1].trim() : 'Home'
    const title = cleaned.length > 52 ? `${cleaned.slice(0, 49).trim()}...` : cleaned
    return {
      kind: 'memory',
      title,
      story: cleaned,
      category: detectMemoryCategory(lower),
      location,
      summary: `Memory draft in "${detectMemoryCategory(lower)}" (${location})`,
    }
  }

  // 2. Expense detection (currency amount present)
  const amountMatch = text.match(AMOUNT_RE)
  if (amountMatch) {
    const unit = (amountMatch[1] ?? amountMatch[4]).toUpperCase()
    const digits = amountMatch[2] ?? amountMatch[3]
    if (unit !== currency && unit !== symbols[currency] && !(unit === 'US$' && currency === 'USD')) return null
    if (AMOUNT_RE.test(text.replace(AMOUNT_RE, ''))) return null
    const value = locale === 'de-DE'
      ? digits.replace(/[.,]/g, separator => separator === '.' ? ',' : '.')
      : digits
    const standard = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/
    const indian = /^\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d{1,2})?$/
    const allowIndianGrouping = locale.endsWith('-IN') || currency === 'INR'
    if (!standard.test(value) && !(allowIndianGrouping && indian.test(value))) return null
    const amount = Number(value.replaceAll(',', ''))
    if (!Number.isFinite(amount) || amount <= 0) return null
    const category = detectExpenseCategory(lower)
    const title = text
      .replace(AMOUNT_RE, '')
      .replace(/^(spent|paid|bought|for|on)\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || `${category} Expense`
    return {
      kind: 'expense',
      title,
      amount,
      category,
      summary: `Expense draft: ${symbols[currency]}${amount.toFixed(2)} under ${category}`,
    }
  }

  // 3. Grocery / checklist detection
  if (/\b(buy|pick up|grocery|groceries|need|shopping list)\b/i.test(lower)) {
    const afterKeyword = text.replace(/^.*?\b(buy|pick up|grocery|groceries|need|shopping list)\b[:\s-]*/i, '')
    const items = afterKeyword
      .split(/,|;|\band\b/i)
      .map((s) => s.replace(/[.!?]+$/, '').trim())
      .filter((s) => s.length >= 2)
    if (items.length > 0) {
      return {
        kind: 'grocery',
        items,
        summary: `Checklist draft: ${items.length} grocery item${items.length === 1 ? '' : 's'}`,
      }
    }
  }

  // 4. Event detection (date or time keyword)
  const dateMatch = text.match(ISO_DATE_RE)
  const timeMatch = text.match(TIME_RE)
  const relative = lower.match(RELATIVE_DATE_RE)?.[1]
  if (dateMatch || timeMatch || relative || /\b(appointment|dinner|meeting|birthday|anniversary|renewal)\b/i.test(lower)) {
    const target = new Date(now)
    target.setDate(target.getDate() + (relative === 'today' ? 0 : relative ? 1 : 7))
    const date = dateMatch?.[1] ?? todayInput(target)
    if (dateMatch && todayInput(new Date(`${date}T00:00:00`)) !== date) return null
    if (timeMatch) {
      const hour = Number(timeMatch[1])
      if (hour < 1 || hour > 12 || Number(timeMatch[2] ?? 0) > 59) return null
    }
    const time = timeMatch ? timeMatch[0].toUpperCase() : '10:00 AM'
    const category = detectEventCategory(lower)
    const title = text
      .replace(ISO_DATE_RE, '')
      .replace(RELATIVE_DATE_RE, '')
      .replace(TIME_RE, '')
      .replace(/(?:\b(?:on|at)\s*)+$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64) || 'Family Event'
    return {
      kind: 'event',
      title,
      date,
      time,
      category,
      summary: `Calendar draft: "${title}" on ${date} at ${time}`,
    }
  }

  // 5. Fallback: treat as a gentle Family Memory draft
  return {
    kind: 'memory',
    title: text.length > 52 ? `${text.slice(0, 49).trim()}...` : text,
    story: text,
    category: detectMemoryCategory(lower),
    location: 'Home',
    summary: `Memory draft in "${detectMemoryCategory(lower)}"`,
  }
}
