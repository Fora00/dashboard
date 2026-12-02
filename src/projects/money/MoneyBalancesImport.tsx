import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { applyBalancesImport } from '../../lib/moneySync'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { LinkErrorsCard, SignedOutNotice } from '../../components/ImportNotices'
import { PageHeader } from '../../components/PageHeader'
import { BALANCES_LINK_MAX_PARAM, decodeBalancesParam, type BalancesPayloadResult } from './balancesLink'
import { planBalancesImport } from './balancesDiff'
import { BalancesImportPreview } from './BalancesImportPreview'

// Patrimonio import screen (MO17): opened from a link printed by
// `npm run life:money-balances-link` (#/soldi/patrimonio/import?d=…). Same flow
// as MoneyImport.tsx: the link only prefills, the preview lists every month of
// the link's range as nuovo / cambiato / invariato / da svuotare with the
// month's total before → after, and nothing is written until the owner taps
// Importa. Local-first: works signed out against Dexie; the normal sync
// carries the rows to the cloud.

export function MoneyBalancesImport() {
  const navigate = useNavigate()
  const session = useAuth()
  // The hook strips `d` from the URL; unpacking is async, so it hands the raw param through.
  // The preview plans with updatedAt 0: applyBalancesImport re-plans with the real time.
  const { text, linkErrors } = useLinkImport({
    maxChars: BALANCES_LINK_MAX_PARAM,
    decode: (d) => ({ ok: true, text: d }),
    tooLarge: 'Link troppo lungo',
  })
  const [result, setResult] = useState<BalancesPayloadResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const stored = useLiveQuery(() => db.moneyBalances.toArray())

  useEffect(() => {
    if (!text) return
    let live = true
    void decodeBalancesParam(text).then((r) => {
      if (live) setResult(r)
    })
    return () => {
      live = false
    }
  }, [text])

  const plan = useMemo(
    () => (result?.ok && stored ? planBalancesImport(result.payload, stored, 0) : null),
    [result, stored],
  )
  const errors = linkErrors ?? (result && !result.ok ? result.errors : null)
  const writes = plan ? plan.upserts.length + plan.deletes.length : 0

  async function apply() {
    if (!result?.ok) return
    setSaving(true)
    setSaveError(null)
    try {
      await applyBalancesImport(result.payload)
      await navigate('/soldi/patrimonio', { replace: true })
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        emoji="📥"
        title="Importa patrimonio"
        subtitle="Saldi di fine mese da ~/life (life:money-balances-link)."
        back={{ to: '/soldi/patrimonio', label: 'Patrimonio' }}
      />
      {session === null && <SignedOutNotice />}
      {!text && !linkErrors && (
        <Card className="text-sm text-slate-600 dark:text-slate-300">
          Apri questa pagina dal link stampato da <code>npm run life:money-balances-link</code>.
        </Card>
      )}
      {errors && <LinkErrorsCard errors={errors} />}
      {plan && (
        <Card className="space-y-4">
          <BalancesImportPreview plan={plan} />
          {saveError && <p className="text-sm text-rose-600 dark:text-rose-400">{saveError}</p>}
          {writes > 0 ? (
            <Button disabled={saving} onClick={() => void apply()}>
              {saving ? 'Importo…' : `Importa (${writes} ${writes === 1 ? 'riga' : 'righe'})`}
            </Button>
          ) : (
            <p className="text-sm font-medium" data-testid="balances-import-nothing">
              Niente da importare: è tutto già aggiornato.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}
