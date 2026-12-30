import { useState } from 'react'
import type { LifePlaybook, LifePlaybookLevel } from '../../../lib/db'
import { weekDays } from '../../../lib/dates'
import { logPlaybook, removeTrackerEntry, setPlaybookNote } from '../../../lib/lifeSync'
import { runSafe } from '../../../lib/runSafe'
import { useAutosave } from '../../../lib/useAutosave'
import { LIFE_CAPS, type PlaybookSummary } from '../model'
import { useToday } from '../../../lib/useToday'
import { CollapsibleSection } from '../../../components/CollapsibleSection'

// "Mini habit of the week" (the plan's playbook field): one small practice that
// lives only for this week. It ticks like a habit (Minimo / Pieno, one mark a
// day, Mon-Sun strip) but is not one: it never reaches the Habits page. Pick a
// day (today by default, earlier ones to catch up), tap a level; the same level
// again takes the mark away. Plans without levels get a single "Fatto". Where
// the practice comes from, the plan sentence and the notes stay behind "Perché
// e note". Weeks logged before 2026-12-20 may hold several uses on a day: the
// strip counts the day once.

const DAY_LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D']
const ON = 'border-emerald-400/60 bg-emerald-400/10'
const OFF = 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800/50'

export function PlaybookSection({
  week,
  playbook,
  summary,
  open,
  onToggle,
  readOnly,
  trigger,
  initialDay = null,
}: {
  week: string
  playbook: LifePlaybook
  summary: PlaybookSummary
  open: boolean
  onToggle: () => void
  readOnly: boolean
  trigger: (label: string, undo: () => void | Promise<void>) => void
  /** The day picked at first; default today. */
  initialDay?: string | null
}) {
  const today = useToday()
  const days = weekDays(week)
  const [picked, setPicked] = useState<string | null>(initialDay)
  // Notes typed during this visit, by day; a day without one shows its saved note.
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const day = picked ?? today
  const onDay = (d: string) => summary.entries.filter((e) => e.day === d)
  const current = onDay(day)
  const savedNote = current.findLast((e) => e.value.note)?.value.note ?? ''
  const draft = drafts[day] ?? savedNote
  // On a day already ticked the note saves itself; before the tick, the tick takes it along.
  const noteSaver = useAutosave(({ d, note }: { d: string; note: string }) => setPlaybookNote(week, d, note))
  const levelOf = (d: string) => onDay(d).at(-1)?.value.level
  const levels: { level?: LifePlaybookLevel; label: string; text?: string }[] =
    playbook.minimo && playbook.pieno
      ? [
          { level: 'minimo', label: '🌱 Minimo', text: playbook.minimo },
          { level: 'pieno', label: '✅ Pieno', text: playbook.pieno },
        ]
      : [{ label: 'Fatto' }]

  async function mark(level: LifePlaybookLevel | undefined) {
    const before = current
    const off = before.length > 0 && levelOf(day) === level
    const note = draft.trim()
    noteSaver.cancel()
    for (const e of before) await removeTrackerEntry(e.id)
    const entry = off ? null : await logPlaybook(week, { day, note, level })
    trigger(off ? 'Spunta tolta' : '✓ Mini abitudine', async () => {
      if (entry) await removeTrackerEntry(entry.id)
      for (const [i, e] of before.entries())
        await logPlaybook(week, {
          day,
          note: i === before.length - 1 ? note : (e.value.note ?? ''),
          level: e.value.level,
        })
    })
  }

  return (
    <CollapsibleSection
      title="✨ Mini abitudine della settimana"
      summary={`${summary.days.length}/7 · ${playbook.practice}`}
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <p className="text-lg leading-snug font-medium">{playbook.practice}</p>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const done = onDay(d).length > 0
          return (
            <button
              key={d}
              type="button"
              aria-pressed={!readOnly && d === day}
              aria-label={`${d}: ${done ? (levelOf(d) ?? 'fatto') : 'da segnare'}`}
              disabled={readOnly || d > today}
              onClick={() => {
                noteSaver.flush()
                setPicked(d)
              }}
              className={`flex min-h-12 flex-col items-center justify-center rounded-xl border text-sm ${done ? ON : OFF} ${
                !readOnly && d === day ? 'ring-2 ring-emerald-400/60' : ''
              } ${d > today ? 'opacity-50' : ''}`}
            >
              <span className="text-xs text-slate-500 dark:text-slate-400">{DAY_LETTERS[i]}</span>
              <span>{done ? (levelOf(d) === 'minimo' ? '🌱' : '✅') : '·'}</span>
            </button>
          )
        })}
      </div>
      <div className={`mt-3 grid gap-2 ${levels.length > 1 ? 'grid-cols-2' : ''}`}>
        {levels.map(({ level, label, text }) => {
          const on = !readOnly && current.length > 0 && levelOf(day) === level
          return (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              disabled={readOnly}
              onClick={() => void runSafe(() => mark(level), 'Salvataggio non riuscito')()}
              className={`min-h-14 rounded-xl border px-3 py-2 text-left ${on ? ON : OFF}`}
            >
              <span className="block text-base font-medium">{label}</span>
              {text && <span className="block text-sm text-slate-600 dark:text-slate-300">{text}</span>}
            </button>
          )
        })}
      </div>
      <details className="mt-2 text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center text-slate-500 dark:text-slate-400">
          Perché e note
        </summary>
        <p className="text-xs text-slate-500 dark:text-slate-400">📖 {playbook.section}</p>
        {playbook.plan && <p className="mt-1 text-slate-600 dark:text-slate-300">{playbook.plan}</p>}
        {summary.entries.some((e) => e.value.note) && (
          <ul className="mt-2 space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            {summary.entries
              .filter((e) => e.value.note)
              .map((e) => (
                <li key={e.id}>
                  {e.day}: {e.value.note}
                </li>
              ))}
          </ul>
        )}
        {!readOnly && (
          <input
            type="text"
            value={draft}
            maxLength={LIFE_CAPS.playbookNote}
            placeholder={
              current.length > 0 ? 'Nota (facoltativa): si salva da sola' : 'Nota (facoltativa): si salva con la spunta'
            }
            aria-label="Nota della mini abitudine"
            onChange={(ev) => {
              const note = ev.target.value
              setDrafts((all) => ({ ...all, [day]: note }))
              noteSaver.push({ d: day, note })
            }}
            onBlur={noteSaver.flush}
            className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        )}
      </details>
    </CollapsibleSection>
  )
}
