import { describe, expect, it } from 'vitest'
import type { LifeEntry, LifeNoteEntry } from '../../../lib/db'
import { notesMarkdown, openNotes } from './notes.ts'

const note = (
  id: string,
  target: 'settimana' | 'mese',
  done = false,
  createdAt = 1,
  text = `nota ${id}`,
): LifeNoteEntry => ({
  id,
  week: '2026-12-07',
  kind: 'note',
  ref: 'note',
  day: '2026-12-10',
  value: { text, target, done },
  createdAt,
  updatedAt: createdAt,
})

describe('notes for later', () => {
  const entries: LifeEntry[] = [
    note('b', 'settimana', false, 2),
    note('a', 'settimana', false, 1),
    note('c', 'settimana', true),
    note('m', 'mese'),
  ]
  it('open notes per target, oldest first, ticked ones left out', () => {
    expect(openNotes(entries, 'settimana').map((n) => n.id)).toEqual(['a', 'b'])
    expect(openNotes(entries, 'mese').map((n) => n.id)).toEqual(['m'])
  })
  it('export sections, one line each with the day; nothing when none are open', () => {
    expect(notesMarkdown(entries, 'settimana')).toBe(
      '## Notes for /settimana\n\n- nota a (2026-12-10)\n- nota b (2026-12-10)\n',
    )
    expect(notesMarkdown([note('x', 'mese', false, 1, 'due\n righe')], 'mese')).toBe(
      '## Notes for /month\n\n- due righe (2026-12-10)\n',
    )
    expect(notesMarkdown([], 'mese')).toBe('')
  })
})
