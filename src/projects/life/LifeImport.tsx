import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../../lib/db'
import { importWeek, planOverStored } from '../../lib/lifeSync'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { decodeImportParam, parseWeekJson, type ParseResult } from './model'
import { PlanPreview } from './PlanPreview'
import { WEEK_LINK_MAX_PARAM } from './linkLimits'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { PageHeader } from '../../components/PageHeader'

// Import screen (spec: docs/HANDOFF-life.md 2.1). Paste JSON, or open with
// `?d=<base64url>` (from encodeImportLink / scripts/life-link.ts) to prefill
// — the link never auto-saves, it only prefills the same preview-then-Save
// flow. Nothing is written until the owner taps Save. The import hub (/import)
// shows the same preview (WeekImportPreview) for a queued week link.

// Hard cap on pasted/linked input, checked before decode and JSON.parse.
const MAX_INPUT_CHARS = WEEK_LINK_MAX_PARAM
const TOO_LARGE = 'Il testo è troppo grande (oltre 200 KB) per essere una settimana.'

export function LifeImport() {
  const navigate = useNavigate()
  const session = useAuth()
  const { text, setText, linkErrors, setLinkErrors } = useLinkImport({
    maxChars: MAX_INPUT_CHARS,
    decode: decodeImportParam,
    tooLarge: TOO_LARGE,
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const result = useMemo<ParseResult | null>(
    () => (text.trim() && text.length <= MAX_INPUT_CHARS ? parseWeekJson(text) : null),
    [text],
  )
  const planWeek = result?.ok ? result.plan.week : null
  const existing = useLiveQuery(() => (planWeek ? db.lifeWeeks.get(planWeek).then((w) => w ?? null) : null), [planWeek])

  async function save() {
    if (!result?.ok) return
    setSaving(true)
    setSaveError(null)
    try {
      await importWeek(result.plan)
      await navigate('/life?vista=settimana', { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        emoji="🧭"
        title="Importa la settimana"
        subtitle="Incolla il JSON della settimana o apri un link di import."
      />

      {session === null && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
          Non hai fatto l’accesso: questa settimana resta solo su questo dispositivo.
        </p>
      )}

      <div className="mb-4">
        <Link to="/life/edit">
          <Button variant="ghost">✍️ Crea a mano</Button>
        </Link>
      </div>

      {/* From lg: the JSON on the left, the preview (or errors) beside it. */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setLinkErrors(null)
            }}
            placeholder={
              '{ "version": 1, "week": "2026-01-05", "focus": [], "rules": [], "tasks": [], "sundayCheck": [], "checkins": [] }'
            }
            aria-label="JSON della settimana"
            rows={10}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="mb-4 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono lg:h-[28rem] text-xs placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-(color:--accent-ring) focus:outline-none dark:border-slate-700 dark:bg-slate-800"
          />

          {text.length > MAX_INPUT_CHARS && (
            <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{TOO_LARGE}</p>
          )}
        </div>
        <div>
          {linkErrors && !text.trim() && (
            <Card className="mb-4 space-y-1 text-sm">
              <p className="font-medium text-rose-600 dark:text-rose-400">Il link di import non si legge:</p>
              <ul className="list-disc space-y-0.5 pl-5 text-rose-600 dark:text-rose-400">
                {linkErrors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </Card>
          )}

          {result && !result.ok && (
            <Card className="mb-4 space-y-1 text-sm">
              <p className="font-medium text-rose-600 dark:text-rose-400">Questa non è una settimana valida:</p>
              <ul className="list-disc space-y-0.5 pl-5 text-rose-600 dark:text-rose-400">
                {result.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </Card>
          )}

          {result?.ok && (
            <PlanPreview
              plan={planOverStored(result.plan, existing).plan}
              warnings={result.warnings}
              existingPlan={existing?.plan ?? null}
              saving={saving}
              saveError={saveError}
              onConfirm={() => void save()}
            />
          )}
        </div>
      </div>
    </div>
  )
}
