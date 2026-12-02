import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../../lib/db'
import type { LifeChoreEntry } from '../../lib/db'
import { applyDayFocusImport } from '../../lib/lifeSync'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { dayKey, decodeDayFocusParam, parseDayFocusJson, weekKey } from './model'
import { planDayFocusImport } from './dayFocusPlan'
import { DayFocusImportPreview } from './DayFocusImportPreview'
import { DAY_FOCUS_LINK_MAX_PARAM } from './linkLimits'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'

// "Oggi" import screen: opened from the /oggi command's link
// (#/life/oggi?d=<base64url>), which only prefills; nothing is written until
// the owner taps Save. Saving APPENDS to that day's lines (a title already
// there is skipped; see dayFocusPlan.ts); the normal sync then carries them to
// the phone. The preview is shared with the import hub (/import).

export function LifeToday() {
  const navigate = useNavigate()
  const session = useAuth()
  const { text, linkErrors } = useLinkImport({
    maxChars: DAY_FOCUS_LINK_MAX_PARAM,
    decode: decodeDayFocusParam,
    tooLarge: 'Link troppo grande',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const result = useMemo(() => (text.trim() ? parseDayFocusJson(text) : null), [text])
  const day = result?.ok ? result.plan.day : null
  const hasChores = result?.ok === true && result.plan.chores !== undefined
  const stored = useLiveQuery(
    async () => ({
      dayRows: day ? await db.lifeDayFocus.where('day').equals(day).toArray() : [],
      chores: hasChores ? ((await db.lifeEntries.filter((e) => e.kind === 'chore').toArray()) as LifeChoreEntry[]) : [],
      // Read with the rows (not during render): the chore plan needs this week and today.
      week: weekKey(),
      today: dayKey(new Date()),
    }),
    [day, hasChores],
  )
  const preview = useMemo(
    () =>
      result?.ok && stored
        ? planDayFocusImport(result.plan, stored.dayRows, stored.chores, stored.week, stored.today)
        : null,
    [result, stored],
  )

  async function save() {
    if (!result?.ok) return
    setSaving(true)
    setSaveError(null)
    try {
      await applyDayFocusImport(result.plan)
      await navigate('/life', { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  const errors = result && !result.ok ? result.errors : !text.trim() ? linkErrors : null

  return (
    <div>
      <PageHeader emoji="☀️" title="Oggi" subtitle="Focus del giorno e faccende (da /oggi)." />
      {session === null && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          Non hai fatto l'accesso: resta solo su questo dispositivo, il telefono non lo vedrà.
        </p>
      )}
      {errors && (
        <Card className="mb-4 space-y-1 text-sm">
          <p className="font-medium text-rose-600 dark:text-rose-400">Link non valido:</p>
          <ul className="list-disc pl-5 text-rose-600 dark:text-rose-400">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Card>
      )}
      {result?.ok && preview && (
        <Card className="space-y-3">
          <DayFocusImportPreview plan={preview} />
          {saveError && <p className="text-sm text-rose-600 dark:text-rose-400">{saveError}</p>}
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? 'Salvo…' : 'Salva'}
          </Button>
        </Card>
      )}
    </div>
  )
}
