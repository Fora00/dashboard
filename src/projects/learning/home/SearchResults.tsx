// Search results: words of the Vocabolario, then every course (engine/courseSearch.ts). A course hit opens the module
// at its tab/section, a word opens the Vocabolario on it; both offer the way back to these results.
import { Link } from 'react-router-dom'
import { Card } from '../../../components/Card'
import { FOCUS_RING_INSET } from '../../../components/focus'
import { backTo } from '../../../lib/listState'
import { loadedCourse } from '../courses/registry'
import { useVisibleCourses } from './useVisibleCourses'
import { searchThemes } from '../vocab/search'
import { LANG_FLAG, LANG_LABEL } from '../vocab/types'
import { useAllowedLangs } from '../vocab/useAllowedLangs'
import { useThemes } from '../vocab/useThemes'
import { countCourseHits, searchCourses, type CourseHit } from '../engine/courseSearch'

const KIND_LABEL: Record<CourseHit['kind'], string> = {
  module: 'Modulo',
  section: 'Lezione',
  lesson: 'Lezione',
  quiz: 'Quiz',
  card: 'Flashcard',
  practice: 'Pratica',
}

const hitLink = (h: CourseHit) =>
  `/learning/${h.course.id}/${h.module.id}?tab=${h.tab}${h.section === undefined ? '' : `&sec=${h.section}`}`

/** Words shown before "altre N": the courses' results must stay in sight. */
const MAX_WORDS = 5

function VocabResults({ query }: { query: string }) {
  const { themes } = useThemes()
  const langs = useAllowedLangs()
  const hits = query.trim().length < 2 ? [] : searchThemes(themes ?? [], query, langs, 'all')
  if (hits.length === 0) return null
  return (
    <section aria-labelledby="learning-parole">
      <h2 id="learning-parole" className="mb-2 px-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
        🗂️ Vocabolario
      </h2>
      <Card className="divide-y divide-slate-200 overflow-hidden p-0! dark:divide-slate-800">
        {hits.slice(0, MAX_WORDS).map(({ word }) => (
          <Link
            key={word.id}
            // By its Italian headword: it is found whatever languages are chosen there.
            to={`/learning/vocabolario?q=${encodeURIComponent(word.it)}`}
            state={backTo('Risultati')}
            className={`flex min-h-12 flex-col justify-center px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`}
          >
            <span className="font-medium">{word.it}</span>
            <span className="flex flex-wrap gap-x-3 text-sm text-slate-600 dark:text-slate-400">
              {langs.map((l) =>
                word[l] ? (
                  <span key={l}>
                    <span role="img" aria-label={LANG_LABEL[l]}>
                      {LANG_FLAG[l]}
                    </span>{' '}
                    <span lang={l}>{word[l].w}</span>
                  </span>
                ) : null,
              )}
            </span>
          </Link>
        ))}
        {hits.length > MAX_WORDS && (
          <Link
            to={`/learning/vocabolario?q=${encodeURIComponent(query.trim())}`}
            state={backTo('Risultati')}
            className={`flex min-h-10 items-center px-4 text-sm text-slate-600 underline underline-offset-2 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 ${FOCUS_RING_INSET}`}
          >
            Altre {hits.length - MAX_WORDS} parole nel Vocabolario
          </Link>
        )}
      </Card>
    </section>
  )
}

export function SearchResults({ query, ready }: { query: string; ready: number }) {
  // Only the courses this viewer sees; those already loaded (all of them once `ready` reaches the total).
  const { metas, vocab } = useVisibleCourses()
  const loaded = metas.map((m) => loadedCourse(m.id)).filter((c) => c !== undefined)
  const hits = searchCourses(loaded, query)
  const total = hits.length < 60 ? hits.length : countCourseHits(loaded, query)
  const loading = ready < metas.length
  return (
    <div className="flex flex-col gap-2">
      {vocab && <VocabResults query={query} />}
      <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
        {query.trim().length < 2
          ? 'Scrivi almeno 2 lettere.'
          : `${total} risultati nei corsi${total > hits.length ? ` (primi ${hits.length})` : ''}${loading ? ` · carico i corsi ${ready}/${metas.length}…` : ''}`}
      </p>
      <ul className="flex flex-col gap-2">
        {hits.map((h, i) => (
          <li key={i}>
            <Link to={hitLink(h)} state={backTo('Risultati')} className="block rounded-xl focus-visible:outline-none">
              <Card className="flex flex-col gap-1 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {h.course.emoji} {h.course.title} · {h.module.title} · {KIND_LABEL[h.kind]}
                </p>
                <p className="text-sm font-medium">{h.label}</p>
                {h.snippet && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {h.snippet.before}
                    <mark className="rounded bg-amber-100 px-0.5 text-inherit dark:bg-amber-500/30">
                      {h.snippet.match}
                    </mark>
                    {h.snippet.after}
                  </p>
                )}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
