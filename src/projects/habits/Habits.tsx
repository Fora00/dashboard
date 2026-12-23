import { useState } from 'react'
import { useAuth } from '../../lib/useAuth'
import { Button } from '../../components/Button'
import { HISTORY_PATH, VACATIONS_PATH } from './habitRoute'
import { MoreMenu } from '../../components/MoreMenu'
import { PageHeader } from '../../components/PageHeader'
import { ListEmptyState } from '../../components/ListEmptyState'
import { addHabit, sync } from '../../lib/habitSync'
import { resetDemoHabits } from './demoHabits'
import { MAX_OPEN } from './habitStates'
import { HabitRules } from './HabitRules'
import { Sheet } from '../../components/Sheet'
import { HabitForm } from './HabitForm'
import { newForm } from './habitFormDefaults'
import { HabitsPanel } from './HabitsPanel'
import { expiringHabits } from './habitExpiry'
import { useHabitView } from './habitViews'
import { useHabitDays } from './useHabitDays'
import { useListHotkeys } from '../../lib/useListHotkeys'
import { runSafe } from '../../lib/runSafe'
import { useToday } from '../../lib/useToday'

/** The Habits page: header (new habit, ⋯ with the other views and pages)
 *  around the shared HabitsPanel. */
export function Habits() {
  const [adding, setAdding] = useState(false)
  // No search here: '/' and 'n' both open the new-habit sheet.
  useListHotkeys({ onSearch: () => setAdding(true), onNew: () => setAdding(true) })
  const session = useAuth()
  const today = useToday()
  const data = useHabitDays(today)
  const habits = data?.habits
  const active = data?.active ?? []
  const [view, setView] = useHabitView('habits:view')
  const [rulesOpen, setRulesOpen] = useState(false)

  return (
    <div>
      <PageHeader sync={sync} emoji="✅" title="Habits">
        <div className="flex items-center gap-2">
          <Button onClick={() => setAdding(true)} aria-label="Nuova abitudine" title="Nuova abitudine (n)">
            + Nuova
          </Button>
          <MoreMenu
            items={[
              { label: 'Scadenze', onSelect: () => setView('expiring'), badge: expiringHabits(active, today).length },
              { label: 'Board', onSelect: () => setView('board') },
              { label: 'Categorie', onSelect: () => setView('categories') },
              { label: 'Vacanze', to: VACATIONS_PATH },
              { label: 'Storico', to: HISTORY_PATH },
              { label: 'Come funziona', onSelect: () => setRulesOpen(true) },
            ]}
          />
        </div>
      </PageHeader>

      {import.meta.env.DEV && !session && habits !== undefined && (
        <Button
          variant="ghost"
          className="mb-4"
          onClick={() => void runSafe(resetDemoHabits, 'Riempimento non riuscito')()}
        >
          🧪 Dati demo (solo in sviluppo)
        </Button>
      )}

      <HabitsPanel
        data={data}
        today={today}
        view={view}
        onView={setView}
        compact
        recapOpens="page"
        empty={
          <ListEmptyState
            emoji="🌱"
            title="Nessuna abitudine"
            hint="Aggiungine una qui sopra e spuntala ogni giorno."
          />
        }
      />

      <Sheet open={adding} onClose={() => setAdding(false)} title="Nuova abitudine">
        {adding && (
          <HabitForm
            initial={newForm(
              today,
              active.filter((h) => h.kind === 'forever').length < MAX_OPEN ? 'forever' : 'experiment',
            )}
            submitLabel="Crea abitudine"
            presets
            onSubmit={async (v) => {
              await addHabit(v.name, v.emoji, v)
              setAdding(false)
            }}
          />
        )}
        {adding && active.length >= MAX_OPEN && (
          <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
            {active.length} abitudini già aperte: oltre {MAX_OPEN} non se ne finisce nessuna. Fanne un esperimento, o
            chiudine una.
          </p>
        )}
      </Sheet>

      <Sheet open={rulesOpen} onClose={() => setRulesOpen(false)} title="Come funziona">
        {rulesOpen && <HabitRules />}
      </Sheet>
    </div>
  )
}
