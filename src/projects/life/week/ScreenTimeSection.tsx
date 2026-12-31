import { readHabits } from '../../habits/readHabitChecks'
import { useLiveQuery } from 'dexie-react-hooks'
import { setSundayAnswer } from '../../../lib/lifeSync'
import { db, type LifeAnswer } from '../../../lib/db'
import { limitedApps } from '../../habits/habitMeasure'
import { Card } from '../../../components/Card'
import { describeAnswer, formatDuration } from '../format'
import { missingApps, parseDayKey, SCREEN_QUESTIONS, validateAnswer, weekKey, type WeekSummary } from '../model'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { AppsInput, DurationInput } from './SundayQuestion'
import { addDays } from '../../../lib/dates'
import { useToday } from '../../../lib/useToday'
import { screenDaysIn } from '../model/screenDays'
import { ENOUGH_DAYS, weekScreen } from './screenTime'
import { ScreenMeasuredView } from '../screen/ScreenMeasuredView'

type ScreenQuestion = (typeof SCREEN_QUESTIONS)[number]

/** Phone screen time for the week. Where the week is measured (life_screen_days; weekScreen says when) the
 *  measured numbers are shown and nothing is asked. Without enough measured days, the answers typed from iOS
 *  Screen Time: total, daily average, the iPhone's categories (fill only the ones it shows) and the most-used
 *  apps; the questions are fixed (SCREEN_QUESTIONS), not part of the imported plan. The apps in the limits of
 *  the app-limits habits (habitMeasure.ts) always get a locked row each, and the section reads incomplete
 *  until each has minutes. Old typed answers of a measured week stay stored and readable. */
export function ScreenTimeSection({
  week,
  summary,
  open,
  onToggle,
  readOnly,
  editable = !readOnly,
}: {
  week: string
  summary: WeekSummary
  open: boolean
  onToggle: () => void
  readOnly: boolean
  editable?: boolean
}) {
  const today = useToday()
  const habits = useLiveQuery(() => readHabits(today), [today])
  const required = limitedApps(habits ?? [])
  const measuredDays = useLiveQuery(
    async () =>
      screenDaysIn(
        await db.lifeScreenDays.where('id').between(week, addDays(week, 6), true, true).toArray(),
        week,
        addDays(week, 6),
      ),
    [week],
  )
  const currentWeek = weekKey(parseDayKey(today))
  const screen = weekScreen(summary.screen, measuredDays ?? new Map(), required)
  const missing = missingApps(summary.screen.get('screen-apps') ?? null, required)
  const answered = SCREEN_QUESTIONS.filter((q) => summary.screen.has(q.id)).length
  const filled = answered === 0 ? 'vuoto' : `${answered} compilat${answered === 1 ? 'o' : 'i'}`
  const save = (id: string, type: ScreenQuestion['type']) => async (next: LifeAnswer) => {
    if (validateAnswer(type, next)) return
    await setSundayAnswer(week, id, next)
  }

  // Enough measured days: what was typed is only to read.
  const locked = screen.source === 'measured' && screen.days >= ENOUGH_DAYS
  const isMain = (q: ScreenQuestion) => ['screen-total', 'screen-avg', 'screen-apps'].includes(q.id)
  const main = SCREEN_QUESTIONS.filter(isMain)
  const categories = SCREEN_QUESTIONS.filter((q) => !isMain(q))
  const question = (q: ScreenQuestion) => {
    const value = summary.screen.get(q.id) ?? null
    return (
      <div key={`${q.id}:${JSON.stringify(value)}${q.type === 'apps' ? `:${required.join('|')}` : ''}`}>
        <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">{q.label}</p>
        {!editable || locked ? (
          <p className="text-sm text-slate-800 dark:text-slate-100">{describeAnswer(q, value)}</p>
        ) : q.type === 'apps' ? (
          <>
            <AppsInput label={q.label} value={value} onSave={save(q.id, q.type)} required={required} />
            {missing.length > 0 && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                Da compilare (anche 0): {missing.join(', ')}. Servono a verificare i limiti app.
              </p>
            )}
          </>
        ) : (
          <DurationInput label={q.label} value={value} onSave={save(q.id, q.type)} />
        )}
      </div>
    )
  }

  const categoriesFold = (
    <details>
      <summary className="flex min-h-10 cursor-pointer items-center text-sm font-medium text-slate-700 dark:text-slate-200">
        Categorie · {categories.filter((q) => summary.screen.has(q.id)).length}/{categories.length}
      </summary>
      <div className="space-y-3 pt-2">{categories.map(question)}</div>
    </details>
  )
  const total = screen.answers.get('screen-total')
  const average = screen.answers.get('screen-avg')
  const daysText = `${screen.days} giorn${screen.days === 1 ? 'o' : 'i'} su 7`

  return (
    <CollapsibleSection
      title="📱 Tempo schermo"
      summary={
        measuredDays === undefined
          ? ''
          : screen.source === 'measured'
            ? `misurato, ${daysText}`
            : missing.length
              ? `${filled} · mancano ${missing.length} app con limite`
              : filled
      }
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <ScreenMeasuredView mode="week" week={week} />
      {measuredDays === undefined ? null : screen.source === 'measured' ? (
        <Card className="mt-3 space-y-2 text-sm" data-testid="screen-measured">
          <p>
            iPhone: {typeof total === 'number' ? formatDuration(total) : '–'} in tutto
            {typeof average === 'number' && `, ${formatDuration(average)} al giorno`} ({daysText}
            {week === currentWeek && ', settimana in corso'}).
          </p>
          {(answered > 0 || (editable && screen.days < ENOUGH_DAYS)) && (
            <details>
              <summary className="flex min-h-10 cursor-pointer items-center font-medium">
                {answered > 0 ? 'Risposte scritte a mano' : 'Scrivi a mano i dati dell’iPhone'}
              </summary>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                {answered > 0
                  ? 'Restano salvate, ma contano i dati misurati.'
                  : `Servono se il Mac non misura la settimana: con almeno ${ENOUGH_DAYS} giorni misurati contano quelli.`}
              </p>
              <div className="space-y-3">
                {main.map(question)}
                {categoriesFold}
              </div>
            </details>
          )}
        </Card>
      ) : (
        <Card className="mt-3 space-y-3">
          {main.map(question)}
          {categoriesFold}
        </Card>
      )}
    </CollapsibleSection>
  )
}
