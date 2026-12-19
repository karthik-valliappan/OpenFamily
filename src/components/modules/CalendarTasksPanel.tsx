import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Calendar,
  CheckSquare,
  Lock,
  MessageSquareHeart,
  Plus,
  Square,
  Trash2,
} from 'lucide-react'
import { getBackend } from '../../lib/backend'
import { todayInput } from '../../lib/finance'
import { useRegion } from '../Region'
import { CHAT_NOTE_TITLE } from './FamilyChatPanel'
import type {
  FamilyEvent,
  FamilyNote,
  FamilyTask,
  Visibility,
} from '../../types/family'

interface CalendarTasksPanelProps {
  familyId: string
  userId: string
  canWrite: boolean
  isAdmin: boolean
  onError: (msg: string) => void
}

export function CalendarTasksPanel({
  familyId,
  userId,
  canWrite,
  isAdmin,
  onError,
}: CalendarTasksPanelProps) {
  const { formatDate } = useRegion()
  const [events, setEvents] = useState<FamilyEvent[]>([])
  const [tasks, setTasks] = useState<FamilyTask[]>([])
  const [notes, setNotes] = useState<FamilyNote[]>([])

  const [evtTitle, setEvtTitle] = useState('')
  const [evtCategory, setEvtCategory] =
    useState<FamilyEvent['category']>('Family Event')
  const [evtDate, setEvtDate] = useState(todayInput)
  const [evtVis, setEvtVis] = useState<Visibility>('SHARED')

  const [taskTitle, setTaskTitle] = useState('')
  const [taskType, setTaskType] = useState<FamilyTask['list_type']>('task')

  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [noteVis, setNoteVis] = useState<Visibility>('SHARED')

  const loadAll = useCallback(async () => {
    const backend = getBackend()
    const [eRes, tRes, nRes] = await Promise.all([
      backend
        .from('family_events')
        .select('*')
        .eq('family_id', familyId)
        .order('event_date', { ascending: true }),
      backend
        .from('family_tasks')
        .select('*')
        .eq('family_id', familyId)
        .order('is_completed', { ascending: true })
        .order('created_at', { ascending: false }),
      backend
        .from('family_notes')
        .select('*')
        .eq('family_id', familyId)
        .neq('title', CHAT_NOTE_TITLE)
        .order('created_at', { ascending: false }),
    ])
    if (eRes.error) onError(eRes.error.message)
    else setEvents((eRes.data ?? []) as FamilyEvent[])
    if (tRes.error) onError(tRes.error.message)
    else setTasks((tRes.data ?? []) as FamilyTask[])
    if (nRes.error) onError(nRes.error.message)
    else setNotes((nRes.data ?? []) as FamilyNote[])
  }, [familyId, onError])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  async function handleAddEvent(e: FormEvent) {
    e.preventDefault()
    if (!evtTitle.trim()) return
    const { error } = await getBackend().from('family_events').insert({
      family_id: familyId,
      title: evtTitle.trim(),
      category: evtCategory,
      event_date: evtDate,
      visibility: evtVis,
    })
    if (error) onError(error.message)
    else {
      setEvtTitle('')
      await loadAll()
    }
  }

  async function handleAddTask(e: FormEvent) {
    e.preventDefault()
    if (!taskTitle.trim()) return
    const { error } = await getBackend().from('family_tasks').insert({
      family_id: familyId,
      title: taskTitle.trim(),
      list_type: taskType,
    })
    if (error) onError(error.message)
    else {
      setTaskTitle('')
      await loadAll()
    }
  }

  async function handleToggleTask(task: FamilyTask) {
    if (!canWrite) return
    const { error } = await getBackend()
      .from('family_tasks')
      .update({ is_completed: !task.is_completed })
      .eq('id', task.id)
    if (error) onError(error.message)
    else await loadAll()
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault()
    if (!noteTitle.trim() || !noteBody.trim()) return
    const { error } = await getBackend().from('family_notes').insert({
      family_id: familyId,
      title: noteTitle.trim(),
      body: noteBody.trim(),
      visibility: noteVis,
    })
    if (error) onError(error.message)
    else {
      setNoteTitle('')
      setNoteBody('')
      await loadAll()
    }
  }

  async function handleDelete(table: 'family_events' | 'family_tasks' | 'family_notes', id: string) {
    const { error } = await getBackend().from(table).delete().eq('id', id)
    if (error) onError(error.message)
    else await loadAll()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <Calendar className="h-4 w-4 text-amber-700" />
          Our Calendar
        </div>

        {canWrite && (
          <form onSubmit={handleAddEvent} className="space-y-2 border-b border-stone-100 pb-4">
            <input
              type="text"
              required
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="Event title"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={evtCategory}
                onChange={(e) =>
                  setEvtCategory(e.target.value as FamilyEvent['category'])
                }
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs"
              >
                <option value="Family Event">Family Event</option>
                <option value="Birthday">Birthday</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Appointment">Appointment</option>
                <option value="Holiday">Holiday</option>
              </select>
              <input
                type="date"
                required
                value={evtDate}
                onChange={(e) => setEvtDate(e.target.value)}
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <select
                value={evtVis}
                onChange={(e) => setEvtVis(e.target.value as Visibility)}
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs"
              >
                <option value="SHARED">Shared</option>
                <option value="PRIVATE">Private</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </button>
            </div>
          </form>
        )}

        <ul className="space-y-2.5">
          {events.length === 0 ? (
            <li className="text-xs text-stone-500">No upcoming events.</li>
          ) : (
            events.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-stone-100 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-stone-900">
                    {ev.title}
                    {ev.visibility === 'PRIVATE' && (
                      <Lock className="h-3 w-3 text-stone-400" />
                    )}
                  </div>
                  <p className="text-stone-500">
                    {ev.category} · {formatDate(ev.event_date)}
                    {ev.event_time && ` at ${ev.event_time}`}
                  </p>
                </div>
                {canWrite && (ev.created_by === userId || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => void handleDelete('family_events', ev.id)}
                    className="text-stone-400 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <CheckSquare className="h-4 w-4 text-amber-700" />
          Home Tasks &amp; Groceries
        </div>

        {canWrite && (
          <form onSubmit={handleAddTask} className="space-y-2 border-b border-stone-100 pb-4">
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task or grocery item"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={taskType}
                onChange={(e) =>
                  setTaskType(e.target.value as FamilyTask['list_type'])
                }
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs"
              >
                <option value="task">Household Task</option>
                <option value="grocery">Grocery List</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>
        )}

        <ul className="space-y-2">
          {tasks.length === 0 ? (
            <li className="text-xs text-stone-500">No tasks or items yet.</li>
          ) : (
            tasks.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-stone-100 p-3 text-xs"
              >
                <button
                  type="button"
                  disabled={!canWrite}
                  onClick={() => void handleToggleTask(t)}
                  className="flex flex-1 items-center gap-2 text-left"
                >
                  {t.is_completed ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-stone-400" />
                  )}
                  <span
                    className={
                      t.is_completed
                        ? 'text-stone-400 line-through'
                        : 'font-medium text-stone-800'
                    }
                  >
                    {t.title}
                  </span>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-500">
                    {t.list_type}
                  </span>
                </button>
                {canWrite && (t.created_by === userId || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => void handleDelete('family_tasks', t.id)}
                    className="text-stone-400 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <MessageSquareHeart className="h-4 w-4 text-amber-700" />
          Our Space — Family Notes
        </div>

        {canWrite && (
          <form onSubmit={handleAddNote} className="space-y-2 border-b border-stone-100 pb-4">
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note or announcement title"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={2}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Share an update with your family..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={noteVis}
                onChange={(e) => setNoteVis(e.target.value as Visibility)}
                className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs"
              >
                <option value="SHARED">Shared</option>
                <option value="PRIVATE">Private</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Post Note
              </button>
            </div>
          </form>
        )}

        <ul className="space-y-2.5">
          {notes.length === 0 ? (
            <li className="text-xs text-stone-500">No family notes yet.</li>
          ) : (
            notes.map((n) => (
              <li
                key={n.id}
                className="rounded-xl border border-stone-100 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-stone-900">
                    {n.title}
                    {n.visibility === 'PRIVATE' && (
                      <Lock className="h-3 w-3 text-stone-400" />
                    )}
                  </span>
                  {canWrite && (n.created_by === userId || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => void handleDelete('family_notes', n.id)}
                      className="text-stone-400 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-line text-stone-600">
                  {n.body}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  )
}
