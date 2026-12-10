import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { db, type LifeEngineKey, type LifeEntry } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { FOCUS_RING } from '../../../components/focus'
import { Button } from '../../../components/Button'
import {
  ATTENTION_COLOR,
  ATTENTION_KEYS,
  ATTENTION_SHORT,
  attentionLabel,
  isMondayKey,
  monthOf,
  parseDayKey,
  weekKey,
} from '../model'
import { MonthView } from '../week/MonthView'
import { PastWeek } from '../week/PastWeek'
import {
  buildTimeline,
  dayLabelIt,
  monthLabelIt,
  weekRangeIt,
  type MonthAttention,
  type TimelineMonth,
  type TimelineWeek,
} from './timeline'
import { WeekDetail } from './WeekDetail'

// Life timeline (LF1): every month, newest first, with its lead engine and its
// weeks as compact rows (engines bar, focus done/planned, lens). Tap a row to
// expand the week read-only; "Apri la settimana intera" shows the full week
// page in place. Each month shows its attention (mean engine shares, what the
// old Month page's Attenzione card showed) and "Rivedi il mese" opens the month
// review (habits, engines, export for /month) in place (LF2: History and Month
// left the Life header). Dexie only: works offline and signed out.

export function LifeTimeline() {
  const today = useToday()
  const currentWeek = weekKey(parseDayKey(today))
  const weeks = useLiveQuery(() => db.lifeWeeks.toArray(), [])
  const entries = useLiveQuery(() => db.lifeEntries.toArray(), [])
  const leadRows = useLiveQuery(() => db.lifeEngines.filter((r) => r.lead).toArray(), [])
  const history = useLiveQuery(() => db.lifeEngineWeeks.toArray(), [])
  const [open, setOpen] = useState<string | null>(null)
  // The open week and the open month review live in the URL (?week=YYYY-MM-DD,
  // ?month=YYYY-MM): Back returns to the timeline and a link opens straight there.
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const weekParam = params.get('week')
  const monthParam = params.get('month')
  const full = weekParam && isMondayKey(weekParam) ? weekParam : null
  const review = !full && monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) ? monthParam : null
  const setFull = (w: string) => setParams({ week: w })
  const setReview = (m: string) => setParams({ month: m })
  // In-app back pops the entry we pushed; a deep link has none, so clear the param instead.
  const closeOpen = () => (location.key === 'default' ? setParams({}, { replace: true }) : void navigate(-1))

  const months = useMemo(() => {
    if (!weeks || !entries || !leadRows || !history) return undefined
    const leads = new Map<string, LifeEngineKey>(leadRows.map((r) => [r.month, r.engine]))
    return buildTimeline({ weeks, entries, leads, currentWeek, history })
  }, [weeks, entries, leadRows, history, currentWeek])

  if (full) return <PastWeek weekKeyValue={full} onBack={closeOpen} backLabel="← Timeline" />
  if (review) return <MonthView weeks={weeks} today={today} initialMonth={review} onBack={closeOpen} />

  const used = new Set(months?.flatMap((m) => m.weeks.flatMap((w) => w.segments.map((s) => s.key))) ?? [])

  return (
    <div>
      <PageHeader
        emoji="🧭"
        title="Timeline"
        subtitle="Mesi e settimane, dal più recente: engine, focus e lente. Tocca una settimana per aprirla."
        back={{ to: '/life', label: 'Life' }}
      >
        <Button variant="ghost" onClick={() => setReview(monthOf(today))}>
          Rivedi il mese
        </Button>
        <Button variant="ghost" onClick={() => navigate('/life/anno')}>
          🟩 Anno in pixel
        </Button>
        <Button variant="ghost" onClick={() => navigate('/life/insieme')}>
          🔗 Insieme
        </Button>
      </PageHeader>
      {months === undefined ? (
        <SkeletonList rows={6} rowClassName="h-12" />
      ) : months.length === 0 ? (
        <EmptyState emoji="🗓️" title="Ancora nessuna settimana" hint="Importa o crea una settimana e compare qui." />
      ) : (
        <>
          {used.size > 0 && (
            <ul
              className="mb-4 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300"
              aria-label="Legenda"
            >
              {ATTENTION_KEYS.filter((k) => used.has(k)).map((k) => (
                <li key={k} className="flex items-center gap-1">
                  <span className={`inline-block size-2.5 rounded-sm ${ATTENTION_COLOR[k]}`} />
                  {ATTENTION_SHORT[k]}
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-6">
            {months.map((m) => (
              <MonthSection
                key={m.month}
                month={m}
                currentWeek={currentWeek}
                entries={entries ?? []}
                open={open}
                onToggle={(w) => setOpen((o) => (o === w ? null : w))}
                onOpenWeek={setFull}
                onReview={() => setReview(m.month)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function MonthSection({
  month,
  currentWeek,
  entries,
  open,
  onToggle,
  onOpenWeek,
  onReview,
}: {
  month: TimelineMonth
  currentWeek: string
  entries: readonly LifeEntry[]
  open: string | null
  onToggle: (week: string) => void
  onOpenWeek: (week: string) => void
  onReview: () => void
}) {
  return (
    <section aria-label={monthLabelIt(month.month)} data-testid={`timeline-month-${month.month}`}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">{monthLabelIt(month.month)}</h2>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          Lead:
          {month.lead ? (
            <>
              <span className={`inline-block size-2.5 rounded-sm ${ATTENTION_COLOR[month.lead]}`} aria-hidden />
              <span className="font-medium text-slate-700 dark:text-slate-200">{attentionLabel(month.lead)}</span>
            </>
          ) : (
            <span>—</span>
          )}
        </p>
      </div>
      <div className="mb-2 flex items-center gap-2">
        <MonthAttentionBar attention={month.attention} lead={month.lead} month={month.month} />
        <button
          type="button"
          onClick={onReview}
          aria-label={`Rivedi ${monthLabelIt(month.month)}`}
          className={`flex min-h-10 shrink-0 items-center rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING}`}
        >
          Rivedi ›
        </button>
      </div>
      {month.weeks.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Nessuna settimana ancora.</p>
      ) : (
        <ul className="space-y-1.5">
          {month.weeks.map((w) => (
            <li key={w.week}>
              <WeekRow
                week={w}
                lead={month.lead}
                current={w.week === currentWeek}
                expanded={open === w.week}
                onToggle={() => onToggle(w.week)}
              />
              {open === w.week && (
                <WeekDetail
                  row={w.row}
                  entries={entries.filter((e) => e.week === w.week)}
                  lead={month.lead}
                  onOpenWeek={() => onOpenWeek(w.week)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function WeekRow({
  week,
  lead,
  current,
  expanded,
  onToggle,
}: {
  week: TimelineWeek
  lead: LifeEngineKey | null
  current: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const focus = week.focus ? `${week.focus.done}/${week.focus.total}` : '—'
  const lens = week.lens ? ATTENTION_SHORT[week.lens] : '—'
  const bar = week.hasEngines
    ? week.segments.map((s) => `${attentionLabel(s.key)} ${s.share}%`).join(', ')
    : 'nessun dato'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-label={`Settimana del ${weekRangeIt(week.week)}${current ? ' (questa settimana)' : ''}: engine ${bar}; focus ${focus}; lente ${lens}`}
      data-testid={`timeline-week-${week.week}`}
      data-source={week.source ?? 'none'}
      className={`flex min-h-12 w-full items-center gap-2 rounded-lg border px-3 text-left text-sm transition-colors active:bg-slate-100 dark:active:bg-slate-800 ${FOCUS_RING} ${
        expanded
          ? 'border-slate-400 bg-white dark:border-slate-500 dark:bg-slate-800/80'
          : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-slate-600'
      }`}
    >
      <span className="w-12 shrink-0 text-xs tabular-nums text-slate-600 dark:text-slate-300">
        {current ? <span className="font-semibold">Ora</span> : dayLabelIt(week.week)}
      </span>
      <span
        aria-hidden
        className="flex h-4 min-w-0 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700"
        data-testid="timeline-bar"
      >
        {week.segments.map((s) => (
          <span
            key={s.key}
            style={{ width: `${s.width}%` }}
            className={`${ATTENTION_COLOR[s.key]} ${lead === s.key ? 'ring-2 ring-inset ring-slate-900 dark:ring-white' : ''}`}
          />
        ))}
        {!week.hasEngines && (
          <span className="flex-1 text-center text-[11px] leading-4 text-slate-500 dark:text-slate-400">—</span>
        )}
      </span>
      <span aria-hidden className="w-11 shrink-0 text-right text-xs tabular-nums text-slate-700 dark:text-slate-200">
        ⭐ {focus}
      </span>
      <span aria-hidden className="w-14 shrink-0 truncate text-right text-xs text-slate-600 dark:text-slate-300">
        🔍 {lens}
      </span>
      <span aria-hidden className="shrink-0 text-slate-400">
        {expanded ? '▾' : '▸'}
      </span>
    </button>
  )
}

/** The month's attention as one bar: mean share per engine over its weeks with
 *  engines, the month's lead outlined. */
function MonthAttentionBar({
  attention,
  lead,
  month,
}: {
  attention: MonthAttention | null
  lead: LifeEngineKey | null
  month: string
}) {
  const label = attention
    ? `Attenzione del mese (${attention.weeks} settiman${attention.weeks === 1 ? 'a' : 'e'}): ${attention.segments
        .map((s) => `${attentionLabel(s.key)} ${s.share}%`)
        .join(', ')}`
    : 'Attenzione del mese: nessun dato'
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2" data-testid={`timeline-attention-${month}`}>
      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">Attenzione</span>
      <div
        role="img"
        aria-label={label}
        className="flex h-2.5 min-w-0 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700"
      >
        {attention?.segments.map((s) => (
          <span
            key={s.key}
            style={{ width: `${s.width}%` }}
            className={`${ATTENTION_COLOR[s.key]} ${lead === s.key ? 'ring-2 ring-inset ring-slate-900 dark:ring-white' : ''}`}
          />
        ))}
      </div>
    </div>
  )
}
