import { useState } from 'react'
import type { LifePlan } from '../../../lib/db'
import { weekExportFileName } from '../model'
import { markExported } from '../lateEdit'
import { saveTextFile, shareOrCopy } from '../../../lib/share'
import { useFlash } from '../../../lib/useFlash'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { CollapsibleSection } from '../../../components/CollapsibleSection'
import { useWeekExport } from './useWeekExport'

export function ExportSection({
  plan,
  open,
  onToggle,
  readOnly,
}: {
  plan: LifePlan
  open: boolean
  onToggle: () => void
  readOnly: boolean
}) {
  return (
    <CollapsibleSection title="📋 Esporta" summary="per /settimana" open={open} onToggle={onToggle} readOnly={readOnly}>
      <ExportBody plan={plan} />
    </CollapsibleSection>
  )
}

/** Mounted only while the section is open: the export is prepared then, not at every visit of the week. */
function ExportBody({ plan }: { plan: LifePlan }) {
  // "Copied ✓" on the button for 2s; when the clipboard is unavailable the
  // text is shown in a textarea instead (fallbackText).
  const [copied, flashCopied] = useFlash(2000)
  const [fallbackText, setFallbackText] = useState<string | null>(null)
  const md = useWeekExport(plan)
  const loading = md === undefined

  async function doExport() {
    if (md === undefined) return
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(md)
        markExported(plan.week)
        setFallbackText(null)
        flashCopied()
        return
      } catch {
        // fall through to the textarea fallback below
      }
    }
    markExported(plan.week)
    setFallbackText(md)
  }

  // OF3: the week as a file (iPhone: AirDrop / Save to Files; desktop: download),
  // named like ~/life's saved exports so it can be filed with no connection.
  const [saved, flashSaved] = useFlash(2000)
  async function doSaveFile() {
    if (md === undefined) return
    try {
      const outcome = await saveTextFile(md, weekExportFileName(plan.week), { title: `Week of ${plan.week}` })
      if (outcome !== 'cancelled') {
        markExported(plan.week)
        flashSaved()
      }
    } catch {
      // nothing to fall back to: the copy button still works
    }
  }

  async function doShare() {
    if (md === undefined) return
    try {
      const outcome = await shareOrCopy(md, { title: `Week of ${plan.week}` })
      if (outcome !== 'cancelled') markExported(plan.week)
      if (outcome === 'copied') flashCopied()
    } catch {
      // cancelled or unavailable — nothing to do
    }
  }

  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  return (
    <>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        Copia un riepilogo della settimana (focus, abitudini, risposte della domenica, check-in, attività, cibo, eventi
        salvati e «Ci vado» della prossima settimana) da incollare in /settimana sul Mac. Esportare da domenica in poi
        chiude anche le risposte in ritardo di questa settimana su questo dispositivo.
      </p>
      <Card className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Button disabled={loading} onClick={() => void doExport()}>
            {loading ? 'Preparo…' : copied && fallbackText === null ? 'Copiato ✓' : '📋 Esporta la settimana'}
          </Button>
          <Button variant="ghost" disabled={loading} onClick={() => void doSaveFile()}>
            {saved ? 'Salvato ✓' : '💾 Salva come file'}
          </Button>
          {canShare && (
            <Button variant="ghost" disabled={loading} onClick={() => void doShare()}>
              Condividi
            </Button>
          )}
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Senza rete: salva come file e mandalo al Mac con AirDrop (finisce in Download).
        </p>
        {canShare && (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Condividere manda la settimana, cibo ed eventi salvati compresi, fuori dall'app.
          </p>
        )}
        {fallbackText !== null && (
          <textarea
            readOnly
            aria-label="Testo esportato della settimana"
            value={fallbackText}
            rows={6}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        )}
      </Card>
    </>
  )
}
