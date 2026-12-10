// OF7 Notes for later: the open notes per target, and their export sections. Pure.
import type { LifeEntry, LifeNoteEntry, LifeNoteTarget } from '../../../lib/db'

export const isNote = (e: LifeEntry): e is LifeNoteEntry => e.kind === 'note'

/** Open notes for one target, oldest first; done ones last-ticked first are left out. */
export function openNotes(entries: readonly LifeEntry[], target: LifeNoteTarget): LifeNoteEntry[] {
  return entries
    .filter(isNote)
    .filter((n) => n.value.target === target && !n.value.done)
    .sort((a, b) => a.createdAt - b.createdAt)
}

const oneLine = (t: string) => t.replace(/\s+/g, ' ').trim()

/** `## Notes for /settimana` or `## Notes for /month` (empty string when there are none). */
export function notesMarkdown(entries: readonly LifeEntry[], target: LifeNoteTarget): string {
  const open = openNotes(entries, target)
  if (!open.length) return ''
  const title = target === 'settimana' ? '## Notes for /settimana' : '## Notes for /month'
  return [title, '', ...open.map((n) => `- ${oneLine(n.value.text)} (${n.day})`), ''].join('\n')
}
