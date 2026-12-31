import { Link, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { CollapsibleSection } from '../../components/CollapsibleSection'
import { CucinaHeader } from './CucinaHeader'
import { FIGURES } from './figures'
import { backTo, useBack, useListParams, useSearchText } from '../../lib/listState'
import { foodById } from './foods'
import { GROUP_LABELS, GROUPS, LESSONS, lessonById, searchLessons, termIndex, type Lesson } from './techniques'
import { MUTED } from '../../components/text'

// Cucina "Tecniche" (CU6): lesson sheets, word index. Local-only typed data (techniques.ts),
// no Dexie, no sync, no network: works offline and signed out. Public.

const LINK = `inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`
const BACK = '/cucina/tecniche'

function LessonList({ lessons }: { lessons: readonly Lesson[] }) {
  return (
    <ul className="grid gap-x-4 sm:grid-cols-2">
      {lessons.map((l) => (
        <li key={l.id}>
          <Link
            to={`${BACK}/${l.id}`}
            state={backTo('Tecniche')}
            data-testid="lesson-card"
            className={`flex min-h-10 gap-3 rounded-lg py-2 hover:bg-slate-50 dark:hover:bg-slate-800 ${FOCUS_RING}`}
          >
            <span className="text-2xl" aria-hidden="true">
              {l.emoji}
            </span>
            <span>
              <span className="block text-sm font-semibold">{l.title}</span>
              <span className={`${MUTED} block`}>{l.summary}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Tecniche() {
  const [params, setParams] = useListParams()
  const [q, setQ] = useSearchText(params.get('q') ?? '')
  // One section per group, closed at first (UR1): a search shows its results flat instead.
  const open = new Set((params.get('aperti') ?? '').split(',').filter(Boolean))
  const toggle = (id: string) => {
    const next = new Set(open)
    if (!next.delete(id)) next.add(id)
    setParams({ aperti: [...next].join(',') })
  }
  const groups = GROUPS.filter((g) => LESSONS.some((l) => l.group === g))
  const found = searchLessons(q)
  const terms = termIndex()

  return (
    <div>
      <CucinaHeader />
      <input
        type="search"
        aria-label="Cerca una tecnica o una parola"
        placeholder="Cerca (brunoise, julienne…)"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setParams({ q: e.target.value })
        }}
        className={`min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
      />
      <div className="mt-4">
        {q.trim() ? (
          found.length === 0 ? (
            <p className={MUTED}>Nessuna lezione trovata.</p>
          ) : (
            <LessonList lessons={found} />
          )
        ) : (
          <>
            {groups.map((g) => {
              const lessons = LESSONS.filter((l) => l.group === g)
              return (
                <CollapsibleSection
                  key={g}
                  title={GROUP_LABELS[g]}
                  summary={`${lessons.length} lezioni`}
                  open={open.has(g)}
                  onToggle={() => toggle(g)}
                  readOnly={false}
                >
                  <LessonList lessons={lessons} />
                </CollapsibleSection>
              )
            })}
            <CollapsibleSection
              title="Indice delle parole"
              summary={`${terms.length} parole`}
              open={open.has('parole')}
              onToggle={() => toggle('parole')}
              readOnly={false}
            >
              <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3" data-testid="term-index">
                {terms.map((t) => (
                  <li key={t.term}>
                    <Link to={`${BACK}/${t.lessonId}`} state={backTo('Tecniche')} className={LINK}>
                      {t.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </CollapsibleSection>
          </>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="mb-1 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function Lezione() {
  const { id = '' } = useParams()
  const lesson = lessonById(id)
  const back = useBack({ to: BACK, label: 'Tecniche' })

  if (!lesson) {
    return (
      <div>
        <PageHeader emoji="🔪" title="Lezione non trovata" back={{ to: BACK, label: 'Tecniche' }} />
        <Link to={BACK} className={LINK}>
          Torna alle tecniche
        </Link>
      </div>
    )
  }

  const Figure = lesson.figure ? FIGURES[lesson.figure] : undefined
  const related = (lesson.relatedLessons ?? []).map((r) => lessonById(r)).filter((l) => l !== undefined)

  return (
    <div>
      <PageHeader emoji={lesson.emoji} title={lesson.title} subtitle={lesson.summary} back={back} />
      <p className={MUTED}>{GROUP_LABELS[lesson.group]}</p>
      {Figure && (
        <Card className="mt-3 flex justify-center">
          <Figure />
        </Card>
      )}
      <Section title="Cos’è">
        <p className="text-sm">{lesson.what}</p>
      </Section>
      {lesson.sizes && (
        <Section title="Misure">
          <p className="text-sm" data-testid="lesson-sizes">
            {lesson.sizes}
          </p>
        </Section>
      )}
      {lesson.table && (
        <Section title="Tabella">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" data-testid="lesson-table">
              <thead>
                <tr>
                  {lesson.table.head.map((h) => (
                    <th key={h} className="border-b border-slate-200 py-1 pr-3 font-semibold dark:border-slate-700">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lesson.table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className="border-b border-slate-100 py-1 pr-3 align-top dark:border-slate-800">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <Section title="Perché funziona">
        <p className="text-sm">{lesson.why}</p>
      </Section>
      <Section title="Passi">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          {lesson.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </Section>
      <Section title="Errori tipici">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {lesson.mistakes.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Section>
      {related.length > 0 && (
        <Section title="Lezioni collegate">
          <ul className="flex flex-wrap gap-x-2" data-testid="related-lessons">
            {related.map((l) => (
              <li key={l.id}>
                <Link to={`${BACK}/${l.id}`} className={LINK}>
                  {l.emoji} {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {lesson.relatedFoods && lesson.relatedFoods.length > 0 && (
        <Section title="Alimenti">
          <ul className="flex flex-wrap gap-x-2" data-testid="related-foods">
            {lesson.relatedFoods.map((f) => (
              <li key={f}>
                {foodById(f) ? (
                  <Link to={`/cucina/glossario/${f}`} className={LINK}>
                    {foodById(f)?.name}
                  </Link>
                ) : (
                  <span className="inline-flex min-h-10 items-center px-2 text-sm">{f}</span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
