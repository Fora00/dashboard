import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { applyTxImport } from '../../lib/moneySync'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { LinkErrorsCard, SignedOutNotice } from '../../components/ImportNotices'
import { PageHeader } from '../../components/PageHeader'
import { TX_LINK_MAX_PARAM, decodeTxParam, type TxPayloadResult } from './txLink'
import { planTxImport } from './txDiff'
import { TxImportPreview } from './TxImportPreview'

// Transactions import screen (MO20): opened from a link printed by
// `npm run sync:transazioni:link` (#/soldi/transazioni/import?d=…). Same flow as
// MoneyBalancesImport.tsx: the link only prefills, the preview lists every
// month of the link's range with its transactions new / changed / removed, and
// nothing is written until the owner taps Importa. Local-first: works signed
// out against Dexie; the normal sync carries the rows to the cloud.

export function MoneyTxImport() {
  const navigate = useNavigate()
  const session = useAuth()
  // The hook strips `d` from the URL; unpacking is async, so it hands the raw param through.
  // The preview plans with updatedAt 0: applyTxImport re-plans with the real time.
  const { text, linkErrors } = useLinkImport({
    maxChars: TX_LINK_MAX_PARAM,
    decode: (d) => ({ ok: true, text: d }),
    tooLarge: 'Link troppo lungo',
  })
  const [result, setResult] = useState<TxPayloadResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const stored = useLiveQuery(() => db.moneyTransactions.toArray())

  useEffect(() => {
    if (!text) return
    let live = true
    void decodeTxParam(text).then((r) => {
      if (live) setResult(r)
    })
    return () => {
      live = false
    }
  }, [text])

  const plan = useMemo(() => (result?.ok && stored ? planTxImport(result.payload, stored, 0) : null), [result, stored])
  const errors = linkErrors ?? (result && !result.ok ? result.errors : null)
  const writes = plan ? plan.upserts.length + plan.deletes.length : 0

  async function apply() {
    if (!result?.ok) return
    setSaving(true)
    setSaveError(null)
    try {
      await applyTxImport(result.payload)
      await navigate('/soldi', { replace: true })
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
        title="Importa transazioni"
        subtitle="Le singole transazioni da ~/life (sync:transazioni:link)."
        back={{ to: '/soldi', label: 'Soldi' }}
      />
      {session === null && <SignedOutNotice />}
      {!text && !linkErrors && (
        <Card className="text-sm text-slate-600 dark:text-slate-300">
          Apri questa pagina dal link stampato da <code>npm run sync:transazioni:link</code> (in ~/life).
          {stored !== undefined && (
            <span className="mt-1 block" data-testid="tx-import-stored">
              {stored.length === 0
                ? 'Ancora nessuna transazione importata.'
                : `Transazioni già importate: ${stored.length}.`}
            </span>
          )}
        </Card>
      )}
      {errors && <LinkErrorsCard errors={errors} />}
      {plan && (
        <Card className="space-y-4">
          <TxImportPreview plan={plan} />
          {saveError && <p className="text-sm text-rose-600 dark:text-rose-400">{saveError}</p>}
          {writes > 0 ? (
            <Button disabled={saving} onClick={() => void apply()}>
              {saving ? 'Importo…' : `Importa (${writes} ${writes === 1 ? 'riga' : 'righe'})`}
            </Button>
          ) : (
            <p className="text-sm font-medium" data-testid="tx-import-nothing">
              Niente da importare: è tutto già aggiornato.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}
