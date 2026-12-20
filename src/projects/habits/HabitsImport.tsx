import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'
import { HABITS_LINK_MAX_PARAM, decodeHabitsParam, habitsImportView, parseHabitsPlanJson } from './habitsPlan'
import { HabitsImportPreview } from './HabitsImportPreview'
import { applyHabitsImport } from './habitsPlanApply'

// Habits import screen (EN4): opened from the link printed by
// `npm run sync:habits-plan:link` (#/habits/import?d=<base64url>), which only
// prefills; nothing is written until the owner taps Apply. Each row is
// `+ new`, `~ change` (before → after, only changed fields), `no change` or
// invalid; new and changed rows can be unticked. Local-first: works signed
// out against Dexie; the normal sync carries the habits to the other devices.
// The preview (HabitsImportPreview) is shared with the import hub (/import).

export function HabitsImport() {
  const navigate = useNavigate()
  const session = useAuth()
  const { text, linkErrors } = useLinkImport({
    maxChars: HABITS_LINK_MAX_PARAM,
    decode: decodeHabitsParam,
    tooLarge: 'Link too large',
  })
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const habits = useLiveQuery(() => db.habits.toArray())

  const result = useMemo(() => (text.trim() ? parseHabitsPlanJson(text) : null), [text])
  const view = useMemo(() => (result?.ok && habits ? habitsImportView(result.plan, habits) : null), [result, habits])
  const rows = view?.rows ?? null
  const actionable = rows?.filter((r) => r.kind === 'create' || r.kind === 'update' || r.kind === 'remove') ?? []
  const chosen = actionable.filter((r) => !unticked.has(r.key))

  function toggle(key: string) {
    setUnticked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  async function apply() {
    if (!result?.ok || chosen.length === 0) return
    setSaving(true)
    setSaveError(null)
    try {
      await applyHabitsImport(result.plan, new Set(chosen.map((r) => r.key)))
      await navigate('/habits', { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const errors = result && !result.ok ? result.errors : !text.trim() ? linkErrors : null

  return (
    <div>
      <PageHeader
        emoji="📥"
        title="Import habits"
        subtitle="New habits and edits from ~/life (sync:habits-plan:link)."
      />
      {session === null && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          You are not signed in: this stays on this device only.
        </p>
      )}
      {!text.trim() && !linkErrors && (
        <Card className="text-sm text-slate-600 dark:text-slate-300">
          Open this page from the link printed by <code>npm run sync:habits-plan:link</code>.
        </Card>
      )}
      {errors && (
        <Card className="mb-4 space-y-1 text-sm">
          <p className="font-medium text-rose-600 dark:text-rose-400">Invalid link:</p>
          <ul className="list-disc pl-5 text-rose-600 dark:text-rose-400">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Card>
      )}
      {result?.ok && view && (
        <Card className="space-y-3">
          <HabitsImportPreview plan={view} unticked={unticked} onToggle={toggle} />
          {saveError && <p className="text-sm text-rose-600 dark:text-rose-400">{saveError}</p>}
          {actionable.length > 0 ? (
            <Button disabled={saving || chosen.length === 0} onClick={() => void apply()}>
              {saving ? 'Applying…' : `Apply (${chosen.length})`}
            </Button>
          ) : (
            <p className="text-sm font-medium" data-testid="habits-import-nothing">
              Nothing to apply: every habit is already up to date.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}
