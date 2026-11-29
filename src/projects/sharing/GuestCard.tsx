import { shareable } from './shareable'
import { Button } from '../../components/Button'
import { ProjectIcon } from '../../components/ProjectIcon'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { CoursePicker } from './CoursePicker'
import type { Area, Guest } from './shared'

interface GuestCardProps {
  guest: Guest
  areas: Area[]
  busy: boolean
  onRemove: () => void
  // `shopEnabled` current state: true means the tap turns it off.
  onToggleShop: (enabled: boolean) => void
  onToggleMembership: (projectId: string) => void
  onToggleArea: (areaId: string) => void
  // Replace the guest's Learning courses (set_learning_courses).
  onSetCourses: (courses: string[]) => void
}

export function GuestCard({
  guest: g,
  areas,
  busy,
  onRemove,
  onToggleShop,
  onToggleMembership,
  onToggleArea,
  onSetCourses,
}: GuestCardProps) {
  const shopEnabled = g.areas.length > 0 || g.memberships.includes('shop-list')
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
          <Chip active={shopEnabled} disabled={busy} onClick={() => onToggleShop(shopEnabled)}>
            🛒 Shop List
          </Chip>
          {shareable.map((p) => {
            const on = g.memberships.includes(p.id)
            return (
              <Chip key={p.id} active={on} disabled={busy} onClick={() => onToggleMembership(p.id)}>
                <ProjectIcon project={p} size="sm" /> {p.name}
              </Chip>
            )
          })}
        </div>
        {shopEnabled && areas.length > 0 && (
          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-xs text-slate-500">Shop areas this guest can use</p>
            <div className="flex flex-wrap gap-2">
              {areas.map((a) => {
                const on = g.areas.includes(a.id)
                return (
                  <Chip key={a.id} active={on} disabled={busy} onClick={() => onToggleArea(a.id)}>
                    {a.name}
                  </Chip>
                )
              })}
            </div>
            {g.areas.length === 0 && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                No area granted yet — tap one above so this guest can see items.
              </p>
            )}
          </div>
        )}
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
