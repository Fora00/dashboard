import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { readHabitsWithChecks } from '../../habits/readHabitChecks'
import { yearPixels, type PixelDay } from './yearPixelsData'

// OF9: the year in pixels, offline on Dexie only. Rows = weeks (Monday first), 7 columns.
const LOOK: Record<string, string> = {
  // Empty is an outline and rest has a dot: told apart from a weak day by shape, not by shade.
  empty: 'border border-slate-300 dark:border-slate-600',
  rest: 'border border-slate-300 bg-[radial-gradient(circle,var(--color-slate-500)_2px,transparent_2.5px)] dark:border-slate-600',
  1: 'bg-emerald-200 dark:bg-emerald-900',
  2: 'bg-emerald-300 dark:bg-emerald-800',
  3: 'bg-emerald-500 dark:bg-emerald-600',
  4: 'bg-emerald-700 dark:bg-emerald-400',
}
const DOW = ['L', 'M', 'M', 'G', 'V', 'S', 'D']
const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']

const title = (d: PixelDay) =>
  `${d.day.slice(8)}/${d.day.slice(5, 7)}: ${d.future ? 'deve ancora venire' : d.rest ? 'riposo' : d.score === null ? 'niente registrato' : `${Math.round(d.score * 100)}% pieno`}`

export function YearPixels() {
  const today = useToday()
  const navigate = useNavigate()
  const [year, setYear] = useState(Number(today.slice(0, 4)))
  const data = useLiveQuery(async () => {
    const { habits, checks } = await readHabitsWithChecks(today)
    return { habits, checks, focus: await db.lifeDayFocus.toArray() }
  }, [today])
  const weeks = useMemo(
    () => (data ? yearPixels(year, today, data.habits, data.checks, data.focus) : undefined),
    [data, year, today],
  )
  const logged = weeks?.flatMap((w) => w.days).filter((d) => d && d.level !== null).length ?? 0

  return (
    <div>
      <PageHeader
        emoji="🟩"
        title="Anno in pixel"
        subtitle="Un quadrato per giorno: quanto è stato pieno (abitudini fatte e Oggi completato). Tocca un giorno per la sua settimana."
        back={{ to: '/life/timeline', label: 'Timeline' }}
      />
      <div className="max-w-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" aria-label="Anno precedente" onClick={() => setYear(year - 1)}>
            ‹
          </Button>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {year} · {logged} giorni registrati
          </p>
          <Button
            variant="ghost"
            aria-label="Anno successivo"
            disabled={year >= Number(today.slice(0, 4))}
            onClick={() => setYear(year + 1)}
          >
            ›
          </Button>
        </div>
        {!weeks ? (
          <SkeletonList rows={6} rowClassName="h-6" />
        ) : (
          <Card className="space-y-1">
            <div className="grid grid-cols-[2rem_repeat(7,14px)] gap-1 text-center text-[10px] text-slate-500 dark:text-slate-400">
              <span />
              {DOW.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            {weeks.map((w, i) => {
              const firstOfMonth = w.days.find((d) => d && d.day.endsWith('-01'))
              return (
                <div key={w.week} className="grid grid-cols-[2rem_repeat(7,14px)] items-center gap-1">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {firstOfMonth || i === 0
                      ? MONTHS[Number((firstOfMonth ?? w.days.find(Boolean)!)!.day.slice(5, 7)) - 1]
                      : ''}
                  </span>
                  {w.days.map((d, j) =>
                    d ? (
                      <button
                        key={d.day}
                        type="button"
                        title={title(d)}
                        aria-label={title(d)}
                        onClick={() => navigate(`/life/timeline?week=${w.week}`)}
                        className={`h-3.5 w-3.5 rounded-sm ${LOOK[d.level ?? (d.rest ? 'rest' : 'empty')]} ${d.day === today ? 'ring-2 ring-slate-500' : ''} ${d.future ? 'opacity-40' : ''}`}
                      />
                    ) : (
                      <span key={j} />
                    ),
                  )}
                </div>
              )
            })}
            <div className="flex items-center justify-end gap-1 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className={`h-3 w-3 rounded-sm ${LOOK.rest}`} />
              <span className="mr-2">riposo</span>
              <span className={`h-3 w-3 rounded-sm ${LOOK.empty}`} />
              <span className="mr-2">niente</span>
              <span>poco</span>
              {([1, 2, 3, 4] as const).map((k) => (
                <span key={k} className={`h-3 w-3 rounded-sm ${LOOK[k]}`} />
              ))}
              <span>pieno</span>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
