import { ProgressBar } from '../../learning/ui/ProgressBar'
import type { LearningCourseWeek, LearningWeek } from '../model'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { LinkRow } from './LinkRow'

const activityOf = (c: LearningCourseWeek) => c.quiz + c.cards + c.practice + c.reviews

/** The week's activity in words (the export has its own English text, describeLearningActivity). */
function activityText(c: LearningCourseWeek): string {
  return [
    c.quiz > 0 && `${c.quiz} quiz (${c.quizCorrect} giust${c.quizCorrect === 1 ? 'o' : 'i'})`,
    c.cards > 0 && `${c.cards} cart${c.cards === 1 ? 'a' : 'e'}`,
    c.practice > 0 && `${c.practice} pratic${c.practice === 1 ? 'a' : 'he'}`,
    c.reviews > 0 && `${c.reviews} nel ripasso`,
  ]
    .filter(Boolean)
    .join(' · ')
}

// The week's Learning activity (quiz answers, cards known, practice, reviews),
// read-only: Learning is where you study. One row on
// the live week, the courses that moved on a past week. The
// progress bar is overall progress NOW; the activity line is the week's.
export function LearningSection({ learning, readOnly }: { learning: LearningWeek | undefined; readOnly: boolean }) {
  if (!learning) return null
  const moved = learning.courses.filter((c) => activityOf(c) > 0)
  const items = moved.reduce((n, c) => n + activityOf(c), 0)
  const summary = learning.active
    ? `${items} element${items === 1 ? 'o' : 'i'} questa settimana`
    : 'ancora niente questa settimana'
  if (!readOnly) return <LinkRow project="learning" title="🎓 Studio" summary={summary} />
  if (moved.length === 0) return null
  return (
    <CollapsibleSection title="🎓 Studio" open onToggle={() => {}} readOnly>
      <ul className="space-y-4">
        {moved.map((c) => (
          <li key={c.courseId} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">
                {c.emoji} {c.title}
              </span>
              <span className="shrink-0 text-slate-500 tabular-nums dark:text-slate-400">
                {c.percent === null ? '' : `${c.percent}%`}
              </span>
            </div>
            {c.noProgress ? null : c.percent === null ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Avanzamento non disponibile: il corso non è su questo dispositivo.
              </p>
            ) : (
              <ProgressBar percent={c.percent} label={`${c.title}: avanzamento`} />
            )}
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Questa settimana: {activityText(c)}
              {c.days.length > 0 && (
                <span className="text-slate-500 dark:text-slate-400">
                  {' '}
                  · {c.days.length} giorn{c.days.length === 1 ? 'o' : 'i'}
                </span>
              )}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Da Learning: si studia lì. L'avanzamento è complessivo, l'attività è di questa settimana.
      </p>
    </CollapsibleSection>
  )
}
