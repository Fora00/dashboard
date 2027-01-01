import { useState } from 'react'
import { shareable } from './shareable'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { Chip } from '../../components/Chip'
import { FOCUS_RING_INSET } from '../../components/focus'
import { grantLabel } from '../learning/engine/access'
import { CoursePicker } from './CoursePicker'
import type { Guest } from './shared'

interface GuestCardProps {
  guest: Guest
  busy: boolean
  onRemove: () => void
  onToggleMembership: (projectId: string) => void
  // Replace the guest's Learning courses (set_learning_courses).
  onSetCourses: (courses: string[]) => void
}

/** One line: what this guest can use. */
function access(g: Guest): string {
  const names = shareable.filter((p) => p.id !== 'learning' && g.memberships.includes(p.id)).map((p) => p.name)
  if (g.memberships.includes('learning')) {
    names.push(`Learning: ${g.courses.length > 0 ? grantLabel(g.courses) : 'nessun corso'}`)
  }
  return names.length > 0 ? names.join(' · ') : 'Nessun accesso'
}

// A compact row; the grants and Rimuovi are behind a tap (UR1).
export function GuestCard({ guest: g, busy, onRemove, onToggleMembership, onSetCourses }: GuestCardProps) {
  const [open, setOpen] = useState(false)
  const noCourse = g.memberships.includes('learning') && g.courses.length === 0
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-4 py-2 text-left ${FOCUS_RING_INSET}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{g.email}</span>
          <span
            className={`block truncate text-xs ${noCourse ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {access(g)}
          </span>
        </span>
        <span aria-hidden="true" className="shrink-0 text-slate-500 dark:text-slate-400">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-4">
          <div role="group" aria-label="Progetti">
            <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Progetti</p>
            <div className="flex flex-wrap gap-2">
              {shareable.map((p) => {
                const on = g.memberships.includes(p.id)
                return (
                  <Chip
                    key={p.id}
                    active={on}
                    disabled={busy}
                    onClick={() => onToggleMembership(p.id)}
                    className="inline-flex items-center gap-1.5"
                  >
                    <ProjectIcon project={p} size="sm" /> {p.name}
                  </Chip>
                )
              })}
            </div>
          </div>
          {g.memberships.includes('learning') && (
            <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Corsi di Learning che può usare (con i suoi progressi)
              </p>
              <CoursePicker selected={g.courses} disabled={busy} onChange={onSetCourses} />
              {noCourse && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Nessun corso: spuntane uno qui sopra, altrimenti non vede Learning.
                </p>
              )}
            </div>
          )}
          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <Button variant="danger" disabled={busy} onClick={onRemove}>
              Rimuovi ospite
            </Button>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Toglie tutti gli accessi e reimposta i link d’invito dei suoi progetti.
            </p>
          </div>
        </div>
      )}
    </li>
  )
}
