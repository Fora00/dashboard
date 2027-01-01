// Ripasso page (/learning/ripasso, ?corso=<id> for one course) and "5 minuti" (?cinque=1: what is due, then new cards
// of the course last opened). Queue logic: engine/review.ts; writes: learningSync.ts.
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Chip } from '../../../components/Chip'
import { FOCUS_RING } from '../../../components/focus'
import { useCourseAccess } from '../../../lib/learningAccess'
import { answerReviewQuiz, gradeReview, setCardKnown, setCardsLater } from '../../../lib/learningSync'
import { useOnline } from '../../../lib/useOnline'
import { useToday } from '../../../lib/useToday'
import { CourseLoading } from '../ui/CourseLoading'
import { HtmlText } from '../engine/HtmlText'
import {
  DAILY_LIMIT,
  freshCards,
  gradeDays,
  SESSION_ITEMS,
  sessionPlan,
  type Grade,
  type Queue,
  type QueueItem,
} from '../engine/review'
import { grantLabel } from '../engine/access'
import { useCourseState, useLastPosition } from '../engine/store'
import { useCourse } from '../engine/useCourse'
import { FlipActions } from '../ui/FlipCard'
import { lookup, missingCount, useReviewQueue, type Shown } from './content'
import { BackLink } from '../../../components/PageHeader'

const COURSE_PARAM = 'corso'
/** How many more after the day's limit, each time it is asked. */
const EXTRA = 10

// --- Page ---------------------------------------------------------------------------------------

const GRADES: { grade: Grade; label: string; cls: string }[] = [
  {
    grade: 'again',
    label: 'Di nuovo',
    cls: 'bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300',
  },
  {
    grade: 'hard',
    label: 'Difficile',
    cls: 'bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300',
  },
  {
    grade: 'easy',
    label: 'Facile',
    cls: 'bg-emerald-500/10 text-emerald-800 hover:bg-emerald-500/20 dark:text-emerald-300',
  },
]

const days = (n: number) => (n === 1 ? 'domani' : `tra ${n} giorni`)

function Item({
  item,
  shown,
  isNew,
  onGrade,
  onNew,
  onPick,
  onNext,
}: {
  item: QueueItem
  shown: Shown
  /** A card never met: "Lo so" / "Non ancora" instead of the grades. */
  isNew: boolean
  onGrade: (grade: Grade) => void
  onNew: (known: boolean) => void
  onPick: (picked: number, quiz: NonNullable<Shown['quiz']>) => void
  onNext: () => void
}) {
  const [flipped, setFlipped] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const quiz = shown.quiz
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {shown.context}
        {quiz ? ' · quiz sbagliato' : ''}
      </p>
      <div className="flex min-h-40 flex-col justify-center gap-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/50">
        <div className="text-xl leading-snug font-medium">{shown.front}</div>
        <div aria-live="polite" className="empty:hidden">
          {flipped && shown.back && (
            <div className="border-t border-slate-200 pt-3 text-base leading-relaxed dark:border-slate-700">
              {shown.back}
            </div>
          )}
        </div>
      </div>

      {quiz ? (
        <>
          <div className="flex flex-col gap-2">
            {quiz.options.map((o, j) => {
              const tone =
                picked === null
                  ? 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                  : j === quiz.answer
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                    : j === picked
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10'
                      : 'border-slate-200 opacity-60 dark:border-slate-700'
              return (
                <button
                  key={j}
                  type="button"
                  disabled={picked !== null}
                  aria-pressed={j === picked}
                  onClick={() => {
                    setPicked(j)
                    onPick(j, quiz)
                  }}
                  className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left text-sm disabled:cursor-default ${FOCUS_RING} ${tone}`}
                >
                  <span>
                    <HtmlText html={o} />
                  </span>
                  {picked !== null && j === quiz.answer && <span aria-label="risposta corretta">✓</span>}
                  {j === picked && j !== quiz.answer && <span aria-label="risposta sbagliata">✗</span>}
                </button>
              )
            })}
          </div>
          <div role="status">
            {picked !== null && (
              <p className="text-sm text-slate-700 dark:text-slate-300">
                <strong>{picked === quiz.answer ? 'Esatto: esce dal ripasso.' : 'Non ancora: torna domani.'}</strong>{' '}
                <HtmlText html={quiz.explanation} />
              </p>
            )}
          </div>
          {picked !== null && <Button onClick={onNext}>Avanti</Button>}
        </>
      ) : flipped && isNew ? (
        <FlipActions flipped hint="" onKnown={() => onNew(true)} onLater={() => onNew(false)} />
      ) : flipped ? (
        <div className="grid grid-cols-3 gap-2">
          {GRADES.map((g) => (
            <button
              key={g.grade}
              type="button"
              onClick={() => onGrade(g.grade)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-lg px-2 text-sm font-medium ${FOCUS_RING} ${g.cls}`}
            >
              {g.label}
              <span className="text-xs font-normal opacity-80">{days(gradeDays(item.step, g.grade))}</span>
            </button>
          ))}
        </div>
      ) : (
        <Button onClick={() => setFlipped(true)}>Mostra la risposta</Button>
      )}
    </div>
  )
}

/** What is due but can't be shown here: said, never hidden behind "niente da ripassare". */
function Missing({ q }: { q: Queue }) {
  const online = useOnline()
  const n = missingCount(q)
  if (n === 0) return null
  return (
    <Card className="flex flex-col items-start gap-2">
      <p className="text-sm">
        <span aria-hidden>📥 </span>
        <strong>{n} da ripassare</strong> in corsi non scaricati su questo dispositivo:{' '}
        {q.missing.map((m) => `${grantLabel([m.courseId])} (${m.count})`).join(', ')}.
      </p>
      {online ? (
        // A full reload: a failed import() can stay failed for the life of the page.
        <Button variant="ghost" onClick={() => window.location.reload()}>
          Riprova
        </Button>
      ) : (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Quando torni online, premi «Scarica per offline» in Learning.
        </p>
      )}
    </Card>
  )
}

/**
 * New cards for "5 minuti": the course last opened, from the module where you are. `undefined` while loading.
 * `none` says why there are no (more) of them.
 */
function useFreshCards(on: boolean): { cards: QueueItem[]; none: string } | undefined {
  const last = useLastPosition(useCourseAccess())
  const { course, status } = useCourse(on ? last?.courseId : undefined)
  const state = useCourseState(last?.courseId ?? '')
  return useMemo(() => {
    if (!on) return { cards: [], none: '' }
    if (last === null)
      return { cards: [], none: 'Le carte nuove vengono dall’ultimo corso che hai aperto: aprine uno in Learning.' }
    if (!last || !state || status === 'loading') return undefined
    const name = grantLabel([last.courseId])
    return course
      ? {
          cards: freshCards(course, state, last.moduleId),
          none: `Le carte di ${name} le hai già viste tutte: apri un altro corso per averne di nuove.`,
        }
      : { cards: [], none: `Le carte nuove di ${name} non ci sono: il corso non è scaricato su questo dispositivo.` }
  }, [on, last, state, status, course])
}

/** One go at the queue. Its state is only what was answered in it: the answers themselves are saved on the tap. */
function Session({
  day,
  five,
  firstLimit,
  onAgain,
}: {
  day: string
  five: boolean
  firstLimit: number
  /** Another "5 minuti", with the day's limit moved on. */
  onAgain: (limit: number) => void
}) {
  const [params, setParams] = useSearchParams()
  const course = five ? null : params.get(COURSE_PARAM)
  const [limit, setLimit] = useState(firstLimit)
  const q = useReviewQueue(day, limit, course)
  const newCards = useFreshCards(five)
  /** Answered in this session: they leave at once, without waiting for the database to say so. */
  const [answered, setAnswered] = useState<{ reviews: string[]; fresh: string[] }>({ reviews: [], fresh: [] })
  /** A quiz question just answered: it stays, with its explanation, until "Avanti". */
  const [held, setHeld] = useState<{ item: QueueItem; label: string } | null>(null)
  const [currentId, setCurrentId] = useState('')

  // The new cards may still be loading while there is something to review.
  if (!q || (!newCards && q.items.length === 0)) return <CourseLoading />

  const reviews = q.items.filter((i) => !answered.reviews.includes(i.id))
  const fresh = (newCards?.cards ?? []).filter((i) => !answered.fresh.includes(i.id))
  const done = { reviews: answered.reviews.length, fresh: answered.fresh.length }
  const plan = five
    ? sessionPlan({ reviews: reviews.length, fresh: fresh.length }, done)
    : { reviews: reviews.length, fresh: 0 }
  const list = [...reviews.slice(0, plan.reviews), ...fresh.slice(0, plan.fresh)]
  // The item on screen stays there while the list changes under it (a sync, a course that lands late).
  const current = held?.item ?? list.find((i) => i.id === currentId) ?? list[0]
  if (current && current.id !== currentId) setCurrentId(current.id)
  const shown = current && lookup(current)
  const isNew = current !== undefined && fresh.includes(current)
  const label =
    held?.label ??
    (five
      ? `${done.reviews + done.fresh + 1} di ${done.reviews + done.fresh + list.length}${isNew ? ' · carta nuova' : ''}`
      : `Oggi ${q.doneToday + 1} di ${Math.min(q.limit, q.doneToday + q.items.length)}`)

  const setCourse = (id: string | null) => {
    setHeld(null)
    setParams(
      (prev) => {
        if (id) prev.set(COURSE_PARAM, id)
        else prev.delete(COURSE_PARAM)
        return prev
      },
      { replace: true },
    )
  }
  const reviewed = (i: QueueItem) => setAnswered((a) => ({ ...a, reviews: [...a.reviews, i.id] }))
  const met = (i: QueueItem) => setAnswered((a) => ({ ...a, fresh: [...a.fresh, i.id] }))
  const name = course && grantLabel([course])
  const missing = missingCount(q)
  const more = Math.min(EXTRA, q.dueCount)

  return (
    <>
      {!five && (q.courses.length > 1 || course) && (
        <div role="group" aria-label="Corso" className="flex flex-wrap gap-2">
          <Chip active={!course} onClick={() => setCourse(null)}>
            Tutti
          </Chip>
          {q.courses.map((c) => (
            <Chip
              key={c.courseId}
              active={course === c.courseId}
              count={c.count}
              onClick={() => setCourse(course === c.courseId ? null : c.courseId)}
            >
              {grantLabel([c.courseId])}
            </Chip>
          ))}
          {course && !q.courses.some((c) => c.courseId === course) && (
            <Chip active count={0} onClick={() => setCourse(null)}>
              {name}
            </Chip>
          )}
        </div>
      )}
      {current && shown ? (
        <>
          <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400" aria-live="polite">
            {label}
          </p>
          <Item
            key={current.id}
            item={current}
            shown={shown}
            isNew={isNew}
            onGrade={(grade) => {
              void gradeReview(current, grade, day)
              reviewed(current)
            }}
            onNew={(known) => {
              if (known) void setCardKnown(current.courseId, current.moduleId, current.itemId, true)
              else void setCardsLater(current.courseId, current.moduleId, [current.itemId], day)
              met(current)
            }}
            onPick={(picked, quiz) => {
              setHeld({ item: current, label })
              void answerReviewQuiz(current, picked, quiz, day)
              reviewed(current)
            }}
            onNext={() => setHeld(null)}
          />
        </>
      ) : five ? (
        <Card className="flex flex-col items-start gap-2">
          <p className="font-medium">
            {done.reviews + done.fresh > 0
              ? `Fatto ✓ (${done.reviews + done.fresh})`
              : q.dueCount > 0
                ? 'Per oggi basta così'
                : missing > 0
                  ? 'Qui non c’è altro da ripassare'
                  : 'Niente da ripassare e nessuna carta nuova'}
          </p>
          {q.dueCount > 0 || fresh.length > 0 ? (
            <Button onClick={() => onAgain(q.doneToday + SESSION_ITEMS)}>Altri 5 minuti</Button>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">{newCards?.none}</p>
          )}
        </Card>
      ) : (
        <Card className="flex flex-col items-start gap-2">
          <p className="font-medium">
            {q.doneToday > 0 && !course
              ? `Fatto per oggi ✓ (${q.doneToday})`
              : q.dueCount > 0
                ? 'Per oggi basta così'
                : missing > 0
                  ? 'Qui non c’è altro da ripassare'
                  : `Niente da ripassare oggi${name ? ` in ${name}` : ''}`}
          </p>
          {q.dueCount > 0 ? (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {q.dueCount === 1 ? 'Ne resta 1 in scadenza' : `Ne restano ${q.dueCount} in scadenza`}
                {name ? ` in ${name}` : ''}: puoi continuare o lasciarli ai prossimi giorni, {DAILY_LIMIT} al giorno.
              </p>
              <Button onClick={() => setLimit(q.doneToday + EXTRA)}>Ancora {more}</Button>
            </>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Entrano qui le flashcard e le parole del Vocabolario che segni «Lo so» o «Non ancora», e le domande del
              quiz sbagliate.
            </p>
          )}
        </Card>
      )}
      <Missing q={q} />
    </>
  )
}

export default function ReviewPage() {
  const day = useToday()
  const [params] = useSearchParams()
  const five = params.get('cinque') === '1'
  const [again, setAgain] = useState({ day, n: 0, limit: DAILY_LIMIT })
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink to="/learning">Learning</BackLink>
        <h1 className="text-2xl font-semibold tracking-tight">{five ? '⏱️ 5 minuti' : '🔁 Ripasso'}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {five
            ? 'Prima quello che è in scadenza, poi carte nuove dell’ultimo corso che hai aperto.'
            : `Flashcard, parole del Vocabolario e domande sbagliate, quando è il momento di rivederle: ${DAILY_LIMIT} al giorno, di più se vuoi.`}
        </p>
      </div>
      {/* A new day, or "Altri 5 minuti", is a new session. */}
      <Session
        key={`${day}:${five}:${again.n}`}
        day={day}
        five={five}
        firstLimit={five && again.day === day ? again.limit : DAILY_LIMIT}
        onAgain={(limit) => setAgain((a) => ({ day, n: a.n + 1, limit }))}
      />
    </div>
  )
}
