import type { CaptureDraft } from './smartCapture'

export function captureRecord(
  draft: CaptureDraft,
  familyId: string,
  day: string,
  visibility: 'PRIVATE' | 'SHARED',
) {
  const common = { family_id: familyId, visibility }
  switch (draft.kind) {
    case 'expense': {
      const category = draft.category === 'Health' ? 'Healthcare'
        : draft.category === 'Travel' ? 'Transport' : draft.category
      return {
        table: 'expenses',
        rows: [{ ...common, title: draft.title, amount: draft.amount, category, spent_on: day }],
      }
    }
    case 'event':
      return {
        table: 'family_events',
        rows: [{ ...common, title: draft.title, category: draft.category, event_date: draft.date, event_time: draft.time }],
      }
    case 'memory':
      return {
        table: 'family_memories',
        rows: [{ ...common, title: draft.title, category: draft.category, story: draft.story, location: draft.location, event_date: day }],
      }
    case 'grocery':
      return {
        table: 'family_tasks',
        rows: draft.items.map(title => ({ family_id: familyId, title, list_type: 'grocery' })),
      }
  }
}
