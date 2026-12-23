import { useLiveQuery } from 'dexie-react-hooks'
import { setSundayAnswer } from '../../../lib/lifeSync'
import { db, type LifeAnswer } from '../../../lib/db'
import { limitedApps } from '../../habits/habitMeasure'
import { Card } from '../../../components/Card'
import { describeAnswer } from '../format'
import { missingApps, SCREEN_QUESTIONS, validateAnswer, type WeekSummary } from '../model'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { AppsInput, DurationInput } from './SundayQuestion'
import { Button } from '../../../components/Button'
import { addDays } from '../../../lib/dates'
import { serializeApps } from '../../../lib/appUsage'
import { measuredSundayAnswers, screenDaysIn, screenDuration, SUNDAY_CATEGORY_IDS } from '../model/screenDays'
import { ScreenMeasuredView } from '../screen/ScreenMeasuredView'

type ScreenQuestion = (typeof SCREEN_QUESTIONS)[number]

/** Phone screen time for the week (from iOS Screen Time): total, daily
 *  average, the iPhone's categories (fill only the ones it shows) and the
 *  most-used apps. Always available — the
 *  questions are fixed (SCREEN_QUESTIONS), not part of the imported plan.
 *  The apps in the limits of the app-limits habits (habitMeasure.ts) always
 *  get a locked row each, and the section reads incomplete until each has minutes.
 *  When the week has measured screen time (life_screen_days), "Usa i valori
 *  misurati" fills the empty total, average and apps answers from it (iPhone),
 *  still editable; answered questions are never overwritten. */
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
  const habits = useLiveQuery(() => db.habits.toArray(), [])
  const required = limitedApps(habits ?? [])
  const measuredDays = useLiveQuery(
    async () => screenDaysIn(await db.lifeScreenDays.toArray(), week, addDays(week, 6)),
    [week],
  )
  const measured = measuredDays ? measuredSundayAnswers(measuredDays, required) : null
  const empty = (id: string) => (summary.screen.get(id) ?? null) === null
  const canFill = measured !== null && ['screen-total', 'screen-avg', 'screen-apps', ...SUNDAY_CATEGORY_IDS].some(empty)
  async function fillMeasured() {
    if (!measured) return
    if (empty('screen-total')) await setSundayAnswer(week, 'screen-total', measured.total)
    if (empty('screen-avg')) await setSundayAnswer(week, 'screen-avg', measured.avg)
    if (empty('screen-apps')) await setSundayAnswer(week, 'screen-apps', serializeApps(measured.apps))
    for (const id of SUNDAY_CATEGORY_IDS) if (empty(id)) await setSundayAnswer(week, id, measured.categories[id] ?? 0)
  }
  const missing = missingApps(summary.screen.get('screen-apps') ?? null, required)
  const answered = SCREEN_QUESTIONS.filter((q) => summary.screen.has(q.id)).length
  const filled = answered === 0 ? 'vuoto' : `${answered} compilat${answered === 1 ? 'o' : 'i'}`
  const save = (id: string, type: ScreenQuestion['type']) => async (next: LifeAnswer) => {
    if (validateAnswer(type, next)) return
    await setSundayAnswer(week, id, next)
  }

  const isMain = (q: ScreenQuestion) => ['screen-total', 'screen-avg', 'screen-apps'].includes(q.id)
  const main = SCREEN_QUESTIONS.filter(isMain)
  const categories = SCREEN_QUESTIONS.filter((q) => !isMain(q))
  const question = (q: ScreenQuestion) => {
    const value = summary.screen.get(q.id) ?? null
    return (
      <div key={`${q.id}:${JSON.stringify(value)}${q.type === 'apps' ? `:${required.join('|')}` : ''}`}>
        <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">{q.label}</p>
        {!editable ? (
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

  return (
    <CollapsibleSection
      title="📱 Tempo schermo"
      summary={missing.length ? `${filled} · mancano ${missing.length} app con limite` : filled}
      open={open}
      onToggle={onToggle}
      readOnly={readOnly}
    >
      <ScreenMeasuredView mode="week" week={week} />
      <Card className="mt-3 space-y-3">
        {measured && (
          <div
            className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            data-testid="screen-measured"
          >
            <p>
              Misurato ({measured.days} {measured.days === 1 ? 'giorno' : 'giorni'}, iPhone): totale{' '}
              {screenDuration(measured.total * 60)}, media {screenDuration(measured.avg * 60)} al giorno.
            </p>
            {editable && canFill && (
              <Button variant="ghost" onClick={() => void fillMeasured()}>
                Usa i valori misurati
              </Button>
            )}
            {editable && canFill && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Riempie solo le risposte vuote (totale, media, categorie, app più usate) con i dati dell’iPhone; le
                categorie sono approssimate (chat e dating in Social, browser in Utilità, il resto in Altro). Poi le
                correggi qui sotto.
              </p>
            )}
          </div>
        )}
        {main.map(question)}
        <details>
          <summary className="flex min-h-10 cursor-pointer items-center text-sm font-medium text-slate-700 dark:text-slate-200">
            Categorie · {categories.filter((q) => summary.screen.has(q.id)).length}/{categories.length}
          </summary>
          <div className="space-y-3 pt-2">{categories.map(question)}</div>
        </details>
      </Card>
    </CollapsibleSection>
  )
}
