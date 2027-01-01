import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router-dom'
import { db } from '../../lib/db'
import { startQuickWeek, sync } from '../../lib/lifeSync'
import { isQuickWeek } from '../../lib/lifeSync.weekMerge'
import { runSafe } from '../../lib/runSafe'
import { parseDayKey, weekKey } from './model'
import { useToday } from '../../lib/useToday'
import { Button } from '../../components/Button'
import { PageHeader } from '../../components/PageHeader'
import { EmptyState } from '../../components/EmptyState'
import { SkeletonList } from '../../components/Skeleton'
import { useBudgetSummary } from '../money/moneyStatus'
import { BudgetRow } from './week/BudgetRow'
import { LastWeekCard } from './week/LastWeekCard'
import { NextWeekCard } from './week/NextWeekCard'
import { NotesWithoutPlan } from './week/NotesWithoutPlan'
import { PastWeek } from './week/PastWeek'
import { SegmentedTabs } from '../../components/SegmentedTabs'
import { TodayTab } from './week/TodayTab'
import { YesterdayTab, useOpenYesterday } from './week/YesterdayTab'
import { WeekGlance } from './week/WeekGlance'
import { WeekBody } from './week/WeekBody'
import { MoreMenu } from '../../components/MoreMenu'

// Week screen for the Life project (spec: docs/HANDOFF-life.md). Local-first:
// reads db.lifeWeeks / db.lifeEntries directly via useLiveQuery, works fully
// offline and signed out. Mutations go through src/lib/lifeSync.ts only. The
// page shell lives here; everything below it is in ./week/.
//
// Three tabs: Ieri (yesterday's, to close what was left), Oggi (the day's focus,
// habits, mini habit, meals; the default) and Settimana (the week body). The tab is in the URL (?vista=ieri|settimana), so Back returns to it.
// Past weeks, months and the month review live in the Timeline (/life/timeline).

const TAB_ROW = 'mb-4 flex gap-1 rounded-xl bg-slate-100 p-1 lg:max-w-sm dark:bg-slate-800'

type Tab = 'ieri' | 'oggi' | 'settimana'

export function Life() {
  const today = useToday()
  const week = weekKey(parseDayKey(today))
  const [past, setPast] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const vista = searchParams.get('vista')
  const tab: Tab = vista === 'settimana' || vista === 'ieri' ? vista : 'oggi'
  const left = useOpenYesterday(today)
  const tabs: { id: Tab; label: string }[] = [
    { id: 'ieri', label: left > 0 ? `Ieri · ${left}` : 'Ieri' },
    { id: 'oggi', label: 'Oggi' },
    { id: 'settimana', label: 'Settimana' },
  ]
  const showTab = (next: Tab) => {
    setEditing(false)
    setSearchParams(next === 'oggi' ? {} : { vista: next }, { replace: true })
  }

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

  const budget = useBudgetSummary()

  if (past) {
    return <PastWeek weekKeyValue={past} onBack={() => setPast(null)} backLabel="← Questa settimana" />
  }

  const header = (
    <PageHeader sync={sync} emoji="🧭" title="Life">
      <div className="flex items-center gap-2">
        <Link to="/life/timeline">
          <Button variant="ghost">Timeline</Button>
        </Link>
        <MoreMenu
          items={[
            { to: '/life/periodi', label: '📊 Mese, trimestre, anno' },
            { to: '/life/import', label: 'Importa' },
            { to: `/life/edit?week=${week}`, label: 'Modifica settimana' },
            ...(weekRow
              ? [
                  {
                    label: 'Riordina la settimana',
                    onSelect: () => {
                      showTab('settimana')
                      setEditing(true)
                    },
                  },
                ]
              : []),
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
      <LastWeekCard week={week} onOpen={setPast} />
      <NextWeekCard today={today} week={week} />
      <SegmentedTabs label="Vista" options={tabs} value={tab} onChange={showTab} className={TAB_ROW} />
      {tab === 'ieri' ? (
        <YesterdayTab today={today} />
      ) : tab === 'oggi' ? (
        <TodayTab today={today} week={week} plan={weekRow?.plan ?? null} entries={entries} />
      ) : (
        <>
          <WeekGlance week={week} row={weekRow} entries={entries} />
          {weekRow ? (
            <WeekBody
              week={week}
              plan={weekRow.plan}
              entries={entries}
              readOnly={false}
              quick={isQuickWeek(weekRow)}
              editing={editing}
              onEditingDone={() => setEditing(false)}
            />
          ) : (
            <>
              <EmptyState
                emoji="🧭"
                title="Nessun piano per questa settimana"
                hint="Tocca «Inizia la settimana»: riparte dalle regole e dalle domande dell’ultimo piano. Se ne hai uno pronto, importalo."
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
              <div className="mt-6">
                <NotesWithoutPlan week={week} />
                <BudgetRow budget={budget} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
