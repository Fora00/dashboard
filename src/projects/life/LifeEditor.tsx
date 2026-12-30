import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { db, type LifePlan } from '../../lib/db'
import { editWeek, templateBefore } from '../../lib/lifeSync'
import { useAuth } from '../../lib/useAuth'
import { dayKey, isMondayKey, validatePlan, weekKey, withCheckinIds } from './model'
import { PlanPreview } from './PlanPreview'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { SkeletonList } from '../../components/Skeleton'
import { CheckinsSection } from './editor/CheckinsSection'
import { FocusSection } from './editor/FocusSection'
import { RulesSection } from './editor/RulesSection'
import {
  newKey,
  questionToRow,
  taskToRow,
  type CheckinRow,
  type FocusRow,
  type QuestionRow,
  type RuleRow,
  type TaskRow,
} from './editor/rows'
import { SundaySection } from './editor/SundaySection'
import { TasksSection } from './editor/TasksSection'

// Form-based plan editor (spec: docs/HANDOFF-life.md, ROADMAP "Plan editor,
// 'By hand'"). Builds the same LifePlan shape LifeImport parses from pasted
// JSON, then reuses validatePlan + the shared <PlanPreview> for the
// diff-then-confirm step. Nothing is written until Confirm — validatePlan
// re-checks on save the same way importWeek() and editWeek() do, so this can never write
// an invalid plan.
//
// Ids: every focus/task/question keeps its existing id on edit
// (never regenerated) and gets a short random one on add — never shown.
// Rules and check-ins have no id in the schema; a local-only key is used
// for React list rendering and is never sent to the plan.

export function LifeEditor() {
  const navigate = useNavigate()
  const session = useAuth()
  const [searchParams] = useSearchParams()
  const weekParam = searchParams.get('week')
  const week = weekParam ?? weekKey()
  const validWeek = isMondayKey(week)

  const existing = useLiveQuery(
    () => (validWeek ? db.lifeWeeks.get(week).then((w) => w ?? null) : null),
    [week, validWeek],
  )
  // Only worth loading once we know this week is blank.
  const previous = useLiveQuery(
    () => (validWeek && existing === null ? templateBefore(week).then((p) => p ?? null) : null),
    [week, validWeek, existing],
  )

  const [initialized, setInitialized] = useState(false)

  const [focus, setFocus] = useState<FocusRow[]>([])
  const [rules, setRules] = useState<RuleRow[]>([])
  const [tasks, setTasks] = useState<TaskRow[]>([])
  const [sundayCheck, setSundayCheck] = useState<QuestionRow[]>([])
  const [checkins, setCheckins] = useState<CheckinRow[]>([])

  const [errors, setErrors] = useState<string[] | null>(null)
  const [previewPlan, setPreviewPlan] = useState<LifePlan | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Prefill exactly once, once we know which start state applies (existing
  // plan / blank-with-a-copy-offer / blank). Re-running this on every
  // useLiveQuery tick (e.g. a background sync pull) would clobber in-progress
  // edits, hence the `initialized` guard.
  useEffect(() => {
    if (!validWeek || initialized) return
    if (existing === undefined) return
    if (existing) {
      const plan = existing.plan
      // oxlint-disable-next-line react/set-state-in-effect -- one-shot prefill from the Dexie plan, guarded by `initialized`
      setFocus(plan.focus.map((f) => ({ id: f.id, title: f.title })))
      setRules(plan.rules.map((r) => ({ key: newKey(), text: r })))
      setTasks(plan.tasks.map(taskToRow))
      setSundayCheck(plan.sundayCheck.map(questionToRow))
      setCheckins(
        withCheckinIds(plan).checkins.map((c) => ({
          id: c.id,
          date: c.date,
          label: c.label,
        })),
      )
      setInitialized(true)
      return
    }
    // existing === null: blank start. Still wait for `previous` to resolve
    // so the "Copy the last plan" offer doesn't flash in after the form renders.
    if (previous === undefined) return
    setInitialized(true)
  }, [validWeek, initialized, existing, previous])

  function copyLastWeek() {
    if (!previous) return
    const plan = previous
    setRules(plan.rules.map((r) => ({ key: newKey(), text: r })))
    setSundayCheck(plan.sundayCheck.map(questionToRow))
    const today = dayKey(new Date())
    setCheckins(
      withCheckinIds(plan)
        .checkins.filter((c) => c.date >= today)
        .map((c) => ({ id: c.id, date: c.date, label: c.label })),
    )
  }

  function buildRawPlan(): unknown {
    return {
      version: 1,
      week,
      focus: focus.map((f) => ({ id: f.id, title: f.title })),
      rules: rules.map((r) => r.text),
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        when: t.whenMode === 'date' ? t.whenDate || null : t.whenMode === 'keyword' ? t.whenKeyword : null,
        deadline: t.deadline || null,
        area: t.area.trim() || null,
        project: t.project.trim() || null,
        ...(t.listId ? { listId: t.listId } : {}),
        tags: t.tags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        notes: t.notes,
      })),
      sundayCheck: sundayCheck.map((q) => ({ id: q.id, label: q.label, type: q.type })),
      checkins: checkins.map((c) => ({
        id: c.id,
        date: c.date,
        label: c.label,
      })),
      // Not editable by hand: an edit keeps the imported recap.
      ...(existing?.plan.recap ? { recap: existing.plan.recap } : {}),
      // Same for the mini habit; a new week keeps the one of the last plan, as startQuickWeek does.
      ...((existing?.plan ?? previous)?.playbook ? { playbook: (existing?.plan ?? previous)?.playbook } : {}),
      ...(existing?.plan.engines ? { engines: existing.plan.engines } : {}),
    }
  }

  function handleSave() {
    const result = validatePlan(buildRawPlan())
    if (!result.ok) {
      setErrors(result.errors)
      setPreviewPlan(null)
      return
    }
    setErrors(null)
    setPreviewPlan(result.plan)
  }

  async function confirm() {
    if (!previewPlan) return
    setSaving(true)
    setSaveError(null)
    try {
      await editWeek(previewPlan)
      await navigate('/life?vista=settimana')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  if (!validWeek) {
    return (
      <div>
        <PageHeader emoji="🧭" title="Crea la settimana" subtitle="Crea o modifica a mano il piano di una settimana." />
        <Card className="text-sm text-rose-600 dark:text-rose-400">
          "{week}" non è un lunedì: il parametro della settimana deve essere il lunedì (AAAA-MM-GG).
        </Card>
      </div>
    )
  }

  if (!initialized) {
    return (
      <div>
        <PageHeader emoji="🧭" title="Crea la settimana" subtitle={`Settimana del ${week}`} />
        <SkeletonList rows={4} rowClassName="h-16" />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        emoji="🧭"
        title={existing ? 'Modifica settimana' : 'Crea la settimana'}
        subtitle={`Settimana del ${week}`}
      />

      {session === null && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          Non hai fatto l’accesso: questa settimana resta solo su questo dispositivo.
        </p>
      )}

      {previewPlan ? (
        <PlanPreview
          plan={previewPlan}
          existingPlan={existing?.plan ?? null}
          saving={saving}
          saveError={saveError}
          onConfirm={() => void confirm()}
          confirmLabel="Conferma"
          extraActions={
            <Button variant="ghost" onClick={() => setPreviewPlan(null)} disabled={saving}>
              ← Torna alla modifica
            </Button>
          }
        />
      ) : (
        <>
          {!existing && previous && (
            <Card className="mb-4 space-y-2 text-sm">
              <p className="text-slate-600 dark:text-slate-300">
                Il piano della settimana del {previous.week} ha regole e domande della domenica da cui partire.
              </p>
              <Button variant="ghost" onClick={copyLastWeek}>
                Copia l’ultimo piano
              </Button>
            </Card>
          )}

          {errors && (
            <Card className="mb-4 space-y-1 text-sm">
              <p className="font-medium text-rose-600 dark:text-rose-400">Questa non è una settimana valida:</p>
              <ul className="list-disc space-y-0.5 pl-5 text-rose-600 dark:text-rose-400">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </Card>
          )}

          <FocusSection focus={focus} setFocus={setFocus} />
          <RulesSection rules={rules} setRules={setRules} />
          <SundaySection sundayCheck={sundayCheck} setSundayCheck={setSundayCheck} />
          <CheckinsSection checkins={checkins} setCheckins={setCheckins} />
          <TasksSection tasks={tasks} setTasks={setTasks} />

          <div className="mt-2 mb-6">
            <Button onClick={handleSave}>Salva</Button>
          </div>
        </>
      )}
    </div>
  )
}
