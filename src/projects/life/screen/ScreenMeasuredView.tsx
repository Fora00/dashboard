import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeScreenDay, type LifeScreenDayData } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { Card } from '../../../components/Card'
import { categoryMoves, screenDaysIn, screenDuration, screenStats } from '../model/screenDays'
import { useToday } from '../../../lib/useToday'
import { dataLabel } from '../../money/dataDate'
import { MUTED } from '../../../components/text'

// "Schermo": measured screen time in Life (12/12/2026), from life_screen_days
// (imported from ~/life by `npm run sync:screen:link`). Week: one stacked bar
// per day (Mac, iPhone, iPad) with the night under it, Claude Code per day and
// per project, the categories that moved vs the week before, the top iPhone
// apps. Month: one bar per week (per-day averages), the same blocks over the
// month vs the month before. Local-first: Dexie only. With no measured
// day in the period it says how far the data goes; nothing at all if there is none.
// LS1b (2026-12-14, checked on the owner's real data): a partial day (today, in
// progress) keeps its bar, faded and labelled "in corso", but stays out of every
// average and comparison (screenStats); the month's week bars count only the
// days inside the month and say how many when fewer than 7 ("3 gg"), faded
// under MIN_WEEK_DAYS days so a 1–2 day edge week does not read as a full week.

const DAYS_IT = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom']
// Categorical slots (dataviz reference palette), light and dark steps.
const PALETTE =
  '[--sc-mac:#257de0] [--sc-iphone:#f47230] [--sc-ipad:#00b894] dark:[--sc-mac:#338ced] dark:[--sc-iphone:#e76624] dark:[--sc-ipad:#00a888]'
const SERIES = [
  { key: 'mac', label: 'Mac', color: 'var(--sc-mac)' },
  { key: 'iphone', label: 'iPhone', color: 'var(--sc-iphone)' },
  { key: 'ipad', label: 'iPad', color: 'var(--sc-ipad)' },
] as const
/** A month's edge week with fewer measured days than this is drawn faded. */
const MIN_WEEK_DAYS = 3

interface Bar {
  key: string
  label: string
  /** Seconds per series (a day, or a week's per-day average). */
  mac: number
  iphone: number
  ipad: number
  night: number
  claude: number
  messages: number
  measured: boolean
  /** Week: the day was still in progress. */
  partial: boolean
  /** Month: whole days measured in the week (inside the month), null for a day bar. */
  days: number | null
}

function weekBars(days: ReadonlyMap<string, LifeScreenDayData>, monday: string): Bar[] {
  return DAYS_IT.map((label, i) => {
    const key = addDays(monday, i)
    const d = days.get(key)
    return {
      key,
      label,
      mac: d?.mac ?? 0,
      iphone: d?.iphone ?? 0,
      ipad: d?.ipad ?? 0,
      night: d?.night ?? 0,
      claude: d?.claude.active ?? 0,
      messages: d?.claude.messages ?? 0,
      measured: !!d,
      partial: d?.partial ?? false,
      days: null,
    }
  })
}

function monthBars(rows: readonly LifeScreenDay[], mondays: readonly string[], from: string, to: string): Bar[] {
  return mondays.map((monday) => {
    const sunday = addDays(monday, 6)
    const s = screenStats(screenDaysIn(rows, monday < from ? from : monday, sunday > to ? to : sunday))
    return {
      key: monday,
      label: `${Number(monday.slice(8, 10))}/${Number(monday.slice(5, 7))}`,
      mac: s.avg.mac,
      iphone: s.avg.iphone,
      ipad: s.avg.ipad,
      night: s.avg.night,
      claude: s.avg.claude,
      messages: s.avg.messages,
      measured: s.days > 0,
      partial: false,
      days: s.days,
    }
  })
}

function Bars({ bars, perDayNote }: { bars: readonly Bar[]; perDayNote: boolean }) {
  const max = Math.max(1, ...bars.map((b) => b.mac + b.iphone + b.ipad))
  const H = 120
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height: H }} role="img" aria-label="Tempo schermo per giorno">
        {bars.map((b) => {
          const total = b.mac + b.iphone + b.ipad
          const faded = b.partial || (b.days !== null && b.days < MIN_WEEK_DAYS)
          return (
            <div
              key={b.key}
              className={`flex h-full min-w-0 flex-1 flex-col justify-end ${faded ? 'opacity-45' : ''}`}
              title={
                b.measured
                  ? `${b.label}: ${screenDuration(total)}${b.partial ? ' (in corso)' : ''}`
                  : `${b.label}: non misurato`
              }
            >
              {b.measured ? (
                SERIES.filter((s) => b[s.key] > 0)
                  .reverse()
                  .map((s) => (
                    <div
                      key={s.key}
                      className="w-full border-t-2 border-white first:rounded-t-[4px] dark:border-slate-900"
                      style={{ height: `${(b[s.key] / max) * 100}%`, background: s.color }}
                      title={`${b.label} · ${s.label}: ${screenDuration(b[s.key])}`}
                    />
                  ))
              ) : (
                <div className="h-1 w-full rounded bg-slate-200 dark:bg-slate-700" />
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex gap-1.5">
        {bars.map((b) => (
          <div
            key={b.key}
            className="min-w-0 flex-1 text-center text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
          >
            <div>{b.label}</div>
            <div className="font-medium text-slate-700 dark:text-slate-200">
              {b.measured ? screenDuration(b.mac + b.iphone + b.ipad).replace(' min', 'm') : '–'}
            </div>
            <div title="notte (23–6)">
              {b.partial
                ? 'in corso'
                : b.measured && b.night > 0
                  ? `🌙 ${screenDuration(b.night).replace(' min', 'm')}`
                  : ''}
            </div>
            {b.days !== null && b.measured && b.days < 7 && <div>{b.days} gg</div>}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        {SERIES.filter((s) => bars.some((b) => b[s.key] >= 30)).map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
        <span>🌙 notte (23–6)</span>
        {perDayNote && <span>media al giorno, per settimana</span>}
      </div>
    </div>
  )
}

/** Measured screen time of a week (Monday key) or a month ('YYYY-MM'). */
export function ScreenMeasuredView(props: { mode: 'week'; week: string } | { mode: 'month'; month: string }) {
  const range = useMemo(() => {
    if (props.mode === 'week')
      return { from: props.week, to: addDays(props.week, 6), prevFrom: addDays(props.week, -7) }
    const [y, m] = props.month.split('-').map(Number) as [number, number]
    const last = new Date(y, m, 0).getDate()
    const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
    return { from: `${props.month}-01`, to: `${props.month}-${String(last).padStart(2, '0')}`, prevFrom: `${prev}-01` }
  }, [props])
  const today = useToday()
  const stored = useLiveQuery(
    async () => ({
      rows: await db.lifeScreenDays.where('id').between(range.prevFrom, range.to, true, true).toArray(),
      newest: (await db.lifeScreenDays.orderBy('id').last())?.id ?? null,
    }),
    [range.prevFrom, range.to],
  )
  if (!stored) return null
  const { rows, newest } = stored
  const days = screenDaysIn(rows, range.from, range.to)
  // Never measured: nothing to say. Measured, but not here: say how far the data goes, an empty period is not zero.
  if (days.size === 0)
    return newest === null ? null : (
      <p className={MUTED} data-testid="screen-measured-none">
        🖥️ Schermo non misurato in quest{props.mode === 'week' ? 'a settimana' : 'o mese'}
        {newest < range.from ? ` · ${dataLabel(newest, today)}` : ''}.
      </p>
    )
  // The days between the last one measured and yesterday are unknown, not free of screen.
  const behind = newest !== null && newest < range.to && newest < addDays(today, -1)
  const s = screenStats(days)
  const before = screenStats(screenDaysIn(rows, range.prevFrom, addDays(range.from, -1)))
  const moves = categoryMoves(s, before)
  let bars: Bar[]
  if (props.mode === 'week') bars = weekBars(days, props.week)
  else {
    const mondays: string[] = []
    const first = new Date(`${range.from}T12:00:00`)
    let monday = addDays(range.from, -((first.getDay() + 6) % 7))
    while (monday <= range.to) {
      mondays.push(monday)
      monday = addDays(monday, 7)
    }
    bars = monthBars(rows, mondays, range.from, range.to)
  }
  const projects = Object.entries(s.projects).sort((a, b) => b[1] - a[1])
  return (
    <Card className={`space-y-4 ${PALETTE}`} data-testid="screen-measured-view">
      <div>
        <h3 className="text-sm font-semibold">🖥️ Schermo misurato</h3>
        <p className={MUTED} data-testid="screen-measured-summary">
          {s.days === 0
            ? 'Solo la giornata in corso: medie e confronti arrivano quando è finita.'
            : `${s.days} ${s.days === 1 ? 'giorno misurato' : 'giorni misurati'} · al giorno Mac ${screenDuration(s.avg.mac)}, iPhone ${screenDuration(s.avg.iphone)}${s.avg.ipad >= 30 ? `, iPad ${screenDuration(s.avg.ipad)}` : ''}, notte ${screenDuration(s.avg.night)}${s.partialDays ? ' · un giorno in corso, non contato' : ''}`}
          {behind && ` · ${dataLabel(newest, today)}`}
        </p>
      </div>
      <Bars bars={bars} perDayNote={props.mode === 'month'} />
      {s.days > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <section aria-label="Claude Code">
            <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Claude Code
            </h4>
            <p className="mt-1 text-sm">
              {screenDuration(s.avg.claude)} attivo e {Math.round(s.avg.messages)} messaggi al giorno
              {s.total.nightMessages > 0 ? ` · ${s.total.nightMessages} di notte` : ''}
            </p>
            {projects.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-sm" aria-label="Per progetto, in tutto">
                <li className={MUTED}>per progetto, in tutto</li>
                {projects.slice(0, 5).map(([p, sec]) => (
                  <li key={p} className="flex min-h-7 justify-between gap-2">
                    <span className="truncate">{p}</span>
                    <span className="text-slate-500 tabular-nums dark:text-slate-400">{screenDuration(sec)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-label="App iPhone">
            <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              App iPhone più usate
            </h4>
            <ul className="mt-1 space-y-0.5 text-sm">
              {s.iphoneApps.slice(0, 5).map((a) => (
                <li key={a.app} className="flex min-h-7 justify-between gap-2">
                  <span className="truncate">{a.app}</span>
                  <span className="text-slate-500 tabular-nums dark:text-slate-400">
                    {screenDuration(a.seconds / s.days)}/giorno
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      {moves.length > 0 && (
        <section aria-label="Categorie">
          <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Categorie che si sono mosse ({props.mode === 'week' ? 'vs settimana prima' : 'vs mese prima'}, al giorno)
          </h4>
          <ul className="mt-1 space-y-0.5 text-sm">
            {moves.map((m) => (
              <li key={m.category} className="flex min-h-7 justify-between gap-2">
                <span className="truncate">{m.category}</span>
                <span className="tabular-nums">
                  {screenDuration(m.before)} → {screenDuration(m.now)}{' '}
                  <span
                    className={
                      m.now > m.before ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                    }
                  >
                    {m.now > m.before ? '▲' : '▼'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  )
}
