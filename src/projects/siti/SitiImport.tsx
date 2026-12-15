import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { applySitesImport } from '../../lib/sitiSync'
import { useAuth } from '../../lib/useAuth'
import { useLinkImport } from '../../lib/useLinkImport'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { LinkErrorsCard, SignedOutNotice } from '../../components/ImportNotices'
import { PageHeader } from '../../components/PageHeader'
import { SITES_LINK_MAX_PARAM, decodeSitesParam, type SitesPayloadResult } from './sitesLink'
import { planSitesImport } from './sitesMerge'
import { SitesImportPreview } from './SitesImportPreview'

// Siti import screen (SI1): opened from the link printed by
// `npm run sync:sites:link` (#/siti/import?d=…). Same flow as the Soldi import
// screens: the link only prefills, the preview lists the new, updated and gone
// repos by name, and nothing is written until the owner taps Importa.
// Local-first: works signed out against Dexie; the normal sync carries the
// rows to the cloud.

export function SitiImport() {
  const navigate = useNavigate()
  const session = useAuth()
  // The hook strips `d` from the URL; unpacking is async, so it hands the raw param through.
  const { text, linkErrors } = useLinkImport({
    maxChars: SITES_LINK_MAX_PARAM,
    decode: (d) => ({ ok: true, text: d }),
    tooLarge: 'Link troppo lungo',
  })
  const [result, setResult] = useState<SitesPayloadResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const stored = useLiveQuery(() => db.sites.toArray())

  useEffect(() => {
    if (!text) return
    let live = true
    void decodeSitesParam(text).then((r) => {
      if (live) setResult(r)
    })
    return () => {
      live = false
    }
  }, [text])

  // The preview plans with now = 0; applySitesImport re-plans with the real time.
  const plan = useMemo(
    () => (result?.ok && stored ? planSitesImport(result.payload, stored, 0) : null),
    [result, stored],
  )
  const errors = linkErrors ?? (result && !result.ok ? result.errors : null)
  const writes = plan?.upserts.length ?? 0

  async function apply() {
    if (!result?.ok) return
    setSaving(true)
    setSaveError(null)
    try {
      await applySitesImport(result.payload)
      await navigate('/siti', { replace: true })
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
        title="Importa siti"
        subtitle="I repo con GitHub Pages, da npm run sync:sites:link."
        back={{ to: '/siti', label: 'Siti' }}
      />
      {session === null && <SignedOutNotice />}
      {!text && !linkErrors && (
        <Card className="text-sm text-slate-600 dark:text-slate-300">
          Apri questa pagina dal link stampato da <code>npm run sync:sites:link</code>.
        </Card>
      )}
      {errors && <LinkErrorsCard errors={errors} />}
      {plan && (
        <Card className="space-y-4">
          <SitesImportPreview plan={plan} />
          {saveError && <p className="text-sm text-rose-600 dark:text-rose-400">{saveError}</p>}
          {writes > 0 ? (
            <Button disabled={saving} onClick={() => void apply()}>
              {saving ? 'Importo…' : 'Importa'}
            </Button>
          ) : (
            <p className="text-sm font-medium" data-testid="sites-import-nothing">
              Niente da importare: è tutto già aggiornato.
            </p>
          )}
        </Card>
      )}
    </div>
  )
}
