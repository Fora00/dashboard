import { Chip } from '../../components/Chip'
import { grantGroups, groupState, toggleGrant, toggleGroup } from '../learning/engine/access'

// Learning courses as toggles, grouped like the Learning home (courseGroups). The group toggle is only a
// shortcut: it ticks (or, when all are ticked, unticks) every course of the area; grants are always per course,
// and Vocabolario is an item of its own. Used by a guest's card and by "new Learning link".

const GROUPS = grantGroups()

export function CoursePicker({
  selected,
  onChange,
  disabled,
}: {
  selected: readonly string[]
  onChange: (next: string[]) => void
  disabled?: boolean
}) {
  return (
    <div className="space-y-3">
      {GROUPS.filter((g) => g.items.length > 0).map((g) => {
        const state = groupState(selected, g)
        return (
          <div key={g.id} role="group" aria-label={g.title} className="space-y-2">
            <Chip
              active={state === 'all'}
              disabled={disabled}
              onClick={() => onChange(toggleGroup(selected, g))}
              aria-label={`${g.title}: ${state === 'all' ? 'togli tutti' : 'tutti'}`}
              className="min-h-11"
            >
              {g.emoji} {g.title}
              <span className="ml-1 opacity-70">
                {state === 'all' ? 'tutti' : state === 'some' ? 'alcuni' : 'nessuno'}
              </span>
            </Chip>
            <div className="flex flex-wrap gap-2 pl-3">
              {g.items.map((i) => (
                <Chip
                  key={i.id}
                  active={selected.includes(i.id)}
                  disabled={disabled}
                  onClick={() => onChange(toggleGrant(selected, i.id))}
                  className="min-h-11"
                >
                  {i.emoji} {i.title}
                </Chip>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
