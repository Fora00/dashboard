import { Link } from 'react-router-dom'
import { Button } from '../../../components/Button'
import { FOCUS_RING } from '../../../components/focus'
import { HtmlText } from '../engine/HtmlText'
import { figures } from '../figures/figures'
import { moduleProgress, type CourseState } from '../engine/progress'
import { pickedShown } from '../engine/quizAnswer'
import { useConfirm } from '../../../lib/confirm'
import { answerQuiz, resetQuiz, resetWrongQuiz } from '../../../lib/learningSync'
import type { CourseModule } from '../engine/types'

interface Props {
  courseId: string
  mod: CourseModule
  state: CourseState
}

export function QuizTab({ courseId, mod, state }: Props) {
  const confirm = useConfirm()
  const answers = new Map(
    state.quiz.filter((a) => a.courseId === courseId && a.moduleId === mod.id).map((a) => [a.itemId, a]),
  )
  const right = moduleProgress(courseId, mod, state).quiz.done
  const ids = new Set(mod.quiz.map((q) => q.id))
  const wrong = [...answers.values()].filter((a) => a.correct !== 1 && ids.has(a.itemId)).length
  const resetAll = async () => {
    const ok = await confirm({
      title: 'Rifare tutto il quiz?',
      body: 'Cancella tutte le risposte di questo modulo, anche quelle giuste.',
      confirmLabel: 'Rifai tutto',
      danger: true,
    })
    if (ok) await resetQuiz(courseId, mod.id)
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span aria-live="polite" className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
          {right} / {mod.quiz.length} corrette
        </span>
        <div className="flex flex-wrap gap-2">
          {wrong > 0 && (
            <Button variant="ghost" onClick={() => void resetWrongQuiz(courseId, mod.id)}>
              Rifai le sbagliate ({wrong})
            </Button>
          )}
          <Button variant="ghost" onClick={() => void resetAll()} disabled={answers.size === 0}>
            Rifai tutto
          </Button>
        </div>
      </div>

      {wrong > 0 && (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Le domande sbagliate tornano anche in{' '}
          <Link to="/learning/ripasso" className="font-medium underline underline-offset-2">
            🔁 Ripasso
          </Link>
          , finché non le indovini.
        </p>
      )}

      {mod.quiz.map((q, i) => {
        const a = answers.get(q.id)
        // Shown slot of the stored pick (null = a legacy wrong answer whose option can't be known any more).
        const picked = a ? pickedShown(q, a) : null
        return (
          <fieldset key={q.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <legend className="sr-only">Domanda {i + 1}</legend>
            <p className="font-medium">
              {i + 1}. <HtmlText html={q.q} />
            </p>
            {q.fig && figures[q.fig] && <div className="mt-3 [&_svg]:mx-auto [&_svg]:max-w-sm">{figures[q.fig]}</div>}
            <div
              className={
                q.optionFigs ? 'mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3' : 'mt-3 flex flex-col gap-2'
              }
            >
              {q.options.map((o, j) => {
                const isRight = j === q.answer
                const isPicked = picked === j
                const tone = !a
                  ? 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:bg-slate-800'
                  : isRight
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                    : isPicked
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10'
                      : 'border-slate-200 opacity-60 dark:border-slate-700'
                return (
                  <button
                    key={j}
                    type="button"
                    disabled={!!a}
                    aria-pressed={isPicked}
                    onClick={() => void answerQuiz(courseId, mod.id, q.id, j, q)}
                    className={`flex min-h-10 w-full ${q.optionFigs ? 'flex-col' : ''} items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left text-sm disabled:cursor-default ${FOCUS_RING} ${tone}`}
                  >
                    {q.optionFigs?.[j] && figures[q.optionFigs[j]] && (
                      <span className="block w-full max-w-40 [&_svg]:h-auto [&_svg]:w-full">
                        {figures[q.optionFigs[j]]}
                      </span>
                    )}
                    <span>
                      <HtmlText html={o} />
                    </span>
                    {a && isRight && <span aria-label="risposta corretta">✓</span>}
                    {a && isPicked && !isRight && <span aria-label="risposta sbagliata">✗</span>}
                  </button>
                )
              })}
            </div>
            {/* Always there, so the outcome is announced when it arrives. */}
            <div role="status">
              {a && (
                <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                  <strong>{a.correct === 1 ? 'Esatto.' : 'Non proprio.'}</strong> <HtmlText html={q.explanation} />
                </p>
              )}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
