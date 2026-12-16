import { shareable } from './shareable'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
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

export function GuestCard({ guest: g, busy, onRemove, onToggleMembership, onSetCourses }: GuestCardProps) {
  return (
    <li>
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm">{g.email}</span>
          <Button variant="danger" disabled={busy} onClick={onRemove}>
            Remove
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {shareable.map((p) => {
            const on = g.memberships.includes(p.id)
            return (
              <Chip key={p.id} active={on} disabled={busy} onClick={() => onToggleMembership(p.id)}>
                <ProjectIcon project={p} size="sm" /> {p.name}
              </Chip>
            )
          })}
        </div>
        {g.memberships.includes('learning') && (
          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-xs text-slate-500">Learning courses this guest can use (her own progress)</p>
            <CoursePicker selected={g.courses} disabled={busy} onChange={onSetCourses} />
            {g.courses.length === 0 && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                No course granted yet — tick one above so this guest can see it.
              </p>
            )}
          </div>
        )}
      </Card>
    </li>
  )
}
