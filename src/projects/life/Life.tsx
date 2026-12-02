import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../../lib/db'
import { startQuickWeek, sync } from '../../lib/lifeSync'
import { runSafe } from '../../lib/runSafe'
import { parseDayKey, weekKey } from './model'
import { useToday } from '../../lib/useToday'
import { Button } from '../../components/Button'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { SyncCard } from '../../components/SyncCard'
import { SkeletonList } from '../../components/Skeleton'
import { LastWeekCard } from './week/LastWeekCard'
import { PastWeek } from './week/PastWeek'
import { DayFocusSection } from './week/DayFocusSection'
import { WeekGlance } from './week/WeekGlance'
import { BudgetAlertsNote } from '../money/BudgetAlertsNote'
import { WeekBody } from './week/WeekBody'
import { LifeMenu } from './LifeMenu'

// Week screen for the Life project (spec: docs/HANDOFF-life.md). Local-first:
// reads db.lifeWeeks / db.lifeEntries directly via useLiveQuery, works fully
// offline and signed out. Mutations go through src/lib/lifeSync.ts only. The
// page shell lives here; everything below it is in ./week/.
//
// Order (LF2): Oggi first (today's focus + habits), one "week at a glance"
// line, then the rest (budget alerts, last week, the week body). Past weeks,
// months and the month review live in the Timeline (/life/timeline).

const WEEK_ID = 'life-week'

export function Life() {
  const today = useToday()
  const week = weekKey(parseDayKey(today))
  const [past, setPast] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  // Things appends `?x-things-ids=<JSON array>` to the xSuccess return URL
  // (see lifeReturnUrl in model.ts) — strip it once so the address bar stays
  // clean. `replace: true` so it doesn't leave an extra history entry.
  useEffect(() => {
    if (!searchParams.has('x-things-ids')) return
    const next = new URLSearchParams(searchParams)
    next.delete('x-things-ids')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  // .get() resolves to undefined both while still loading and when no row
  // exists — map "no row" to null so `weekRow === undefined` means loading
  // and `weekRow === null` unambiguously means "no plan yet".
  const weekRow = useLiveQuery(() => db.lifeWeeks.get(week).then((w) => w ?? null), [week])
  const entries = useLiveQuery(() => db.lifeEntries.where('week').equals(week).toArray(), [week])

  if (past) {
    return <PastWeek weekKeyValue={past} onBack={() => setPast(null)} backLabel="← Questa settimana" />
  }

  const header = (
    <PageHeader emoji="🧭" title="Life" subtitle="Oggi, la settimana e il check della domenica. Solo per te.">
      <div className="flex items-center gap-2">
        <Link to="/life/timeline">
          <Button variant="ghost">Timeline</Button>
        </Link>
        <LifeMenu
          items={[
            { to: '/life/import', label: 'Importa' },
            { to: `/life/edit?week=${week}`, label: 'Modifica settimana' },
          ]}
        />
      </div>
    </PageHeader>
  )

  if (weekRow === undefined || entries === undefined) {
    return (
      <div>
        {header}
        <SkeletonList rows={4} rowClassName="h-16" />
      </div>
    )
  }

  return (
    <div>
      {header}
      <DayFocusSection day={today} className="mb-3" />
      <WeekGlance week={week} row={weekRow} entries={entries} targetId={WEEK_ID} />
      <BudgetAlertsNote />
      <LastWeekCard week={week} onOpen={setPast} />
      <section id={WEEK_ID} tabIndex={-1} aria-label="La settimana" className="scroll-mt-4 outline-none">
        {weekRow ? (
          <WeekBody week={week} plan={weekRow.plan} entries={entries} readOnly={false} />
        ) : (
          <>
            <EmptyState
              emoji="🧭"
              title="Nessun piano per questa settimana"
              hint="Importa il piano della settimana per iniziare: incolla il JSON o apri un link di import dal Mac."
            />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button onClick={() => void runSafe(startQuickWeek, 'Salvataggio non riuscito')(week)}>
                Inizia la settimana
              </Button>
              <Link to="/life/import">
                <Button variant="ghost">Importa la settimana</Button>
              </Link>
              <Link to="/life/edit">
                <Button variant="ghost">Crea a mano</Button>
              </Link>
            </div>
          </>
        )}
      </section>
      <div className="mt-6">
        <SyncCard sync={sync} />
      </div>
    </div>
  )
}
