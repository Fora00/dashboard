import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { FIGURES } from './figures'
import { foodById } from './foods'
import { GROUP_LABELS, GROUPS, LESSONS, lessonById, searchLessons, termIndex, type LessonGroup } from './techniques'

// Cucina "Tecniche" (CU6): lesson sheets, word index. Local-only typed data (techniques.ts),
// no Dexie, no sync, no network: works offline and signed out. Public.

const MUTED = 'text-xs text-slate-500 dark:text-slate-400'
const LINK = `inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`
const BACK = '/cucina/tecniche'

function chip(on: boolean) {
  return `min-h-10 rounded-lg border px-3 text-sm font-medium ${FOCUS_RING} ${
    on
      ? 'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100'
      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'
  }`
}

export function Tecniche() {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<LessonGroup | undefined>()
  const groups = GROUPS.filter((g) => LESSONS.some((l) => l.group === g))
  const found = searchLessons(q, group)
  const terms = termIndex()

  return (
    <div>
      <PageHeader
        emoji="🔪"
        title="Tecniche"
        subtitle="Tagli e basi di cucina, lezione per lezione"
        back={{ to: '/cucina', label: 'Cucina' }}
      />
      <input
        type="search"
        aria-label="Cerca una tecnica o una parola"
        placeholder="Cerca (brunoise, julienne…)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className={`min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800/50 ${FOCUS_RING}`}
      />
      {groups.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Gruppo">
          <button type="button" aria-pressed={!group} onClick={() => setGroup(undefined)} className={chip(!group)}>
            Tutte
          </button>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={chip(group === g)}
            >
              {GROUP_LABELS[g]}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-4 grid gap-3 sm:grid-cols-2" aria-label="Lezioni">
        {found.map((l) => (
          <li key={l.id}>
            <Link
              to={`${BACK}/${l.id}`}
              data-testid="lesson-card"
              className={`flex min-h-10 gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 ${FOCUS_RING}`}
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
      {found.length === 0 && <p className={`${MUTED} mt-4`}>Nessuna lezione trovata.</p>}

      <section aria-label="Indice delle parole" className="mt-8">
        <h2 className="mb-2 text-sm font-semibold">Indice delle parole</h2>
        <Card>
          <ul className="grid gap-x-4 sm:grid-cols-2" data-testid="term-index">
            {terms.map((t) => (
              <li key={t.term}>
                <Link to={`${BACK}/${t.lessonId}`} className={LINK}>
                  {t.term}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </section>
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
      <PageHeader
        emoji={lesson.emoji}
        title={lesson.title}
        subtitle={lesson.summary}
        back={{ to: BACK, label: 'Tecniche' }}
      />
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
                    {f}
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
