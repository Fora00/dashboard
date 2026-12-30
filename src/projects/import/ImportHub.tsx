import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useAuth } from '../../lib/useAuth'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { LinkErrorList, SignedOutNotice } from '../../components/ImportNotices'
import { PageHeader } from '../../components/PageHeader'
import { hasHubParams, parseHubParams, type HubKindId } from './hubLink'
import { IMPORT_KINDS } from './importKinds'

// Import hub (IM1-IM5): #/import?oggi=<d>&week=<d>&habits=<d>&sites=<d>&money=<d>&balances=<d>, opened
// by `npm run sync:open` on the Mac with everything the link scripts queued
// (--queue). One section per kind present, each with the same preview as the
// kind's own page and a checkbox; one Importa writes the checked sections in
// order, each on its own (a failure does not stop the next one). Nothing is
// written before the tap. A refused section shows its errors and does not
// block the others; a failed or unchecked one can still be imported from the
// same page. Local-first: works signed out against Dexie; the normal
// sync carries the rows to the cloud.

type Decoded = { state: 'loading' } | { state: 'ok'; payloads: unknown[] } | { state: 'error'; errors: string[] }

interface Section {
  id: HubKindId
  decoded: Decoded
}

type Outcome =
  | { state: 'done' }
  | { state: 'failed'; error: string; done: number; of: number }
  | { state: 'skipped' }
  | { state: 'nothing' }

/** Decodes every part of a section; any bad part refuses the section (errors prefixed by part when several). */
async function decodeSection(id: HubKindId, parts: string[]): Promise<Decoded> {
  const results = await Promise.all(parts.map((d) => IMPORT_KINDS[id].decode(d)))
  const errors = results.flatMap((r, i) =>
    r.ok ? [] : r.errors.map((e) => (parts.length > 1 ? `Parte ${i + 1}: ${e}` : e)),
  )
  if (errors.length > 0) return { state: 'error', errors }
  return { state: 'ok', payloads: results.map((r) => (r.ok ? r.payload : null)) }
}

export function ImportHub() {
  const session = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [sections, setSections] = useState<Section[] | null>(null)
  const [unchecked, setUnchecked] = useState<ReadonlySet<HubKindId>>(new Set())
  const [saving, setSaving] = useState(false)
  const [outcomes, setOutcomes] = useState<Partial<Record<HubKindId, Outcome>> | null>(null)
  const query = searchParams.toString()
  // Bumped at every new link: a decode finishing for an older link is dropped. (Not an effect cleanup:
  // stripping the params changes `query` and would cancel the decodes of the link just read.)
  const generation = useRef(0)

  // Read the params once, strip them from the URL (replace: they don't linger in history), then decode.
  useEffect(() => {
    const search = new URLSearchParams(query)
    if (!hasHubParams(search)) return
    const parsed = parseHubParams(search)
    setSearchParams({}, { replace: true })
    setUnchecked(new Set())
    setOutcomes(null)
    setSections(
      parsed.map((s) => ({
        id: s.id,
        decoded: s.errors.length > 0 ? { state: 'error', errors: s.errors } : { state: 'loading' },
      })),
    )
    const gen = ++generation.current
    for (const s of parsed) {
      if (s.errors.length > 0) continue
      void decodeSection(s.id, s.parts).then((decoded) => {
        if (gen === generation.current)
          setSections((cur) => cur?.map((x) => (x.id === s.id ? { ...x, decoded } : x)) ?? null)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const ids = sections?.map((s) => s.id) ?? []
  const idsKey = ids.join(',')
  // Tagged with the sections it was read for: useLiveQuery keeps the previous result while a new link's
  // query runs, and another kind's rows must never reach this kind's plan.
  const stored = useLiveQuery(
    async () => ({ key: idsKey, rows: await Promise.all(ids.map((id) => IMPORT_KINDS[id].load())) }),
    [idsKey],
  )

  // Plans per section (one per part), against what is on the device now; null while loading or refused.
  const plans = useMemo(
    () =>
      sections?.map((s, i) => {
        if (s.decoded.state !== 'ok' || !stored || stored.key !== sections.map((x) => x.id).join(',')) return null
        const k = IMPORT_KINDS[s.id]
        return s.decoded.payloads.map((p) => k.plan(p, stored.rows[i]))
      }) ?? [],
    [sections, stored],
  )
  const writesOf = (i: number) => {
    const s = sections?.[i]
    const p = plans[i]
    return s && p ? p.reduce<number>((n, plan) => n + IMPORT_KINDS[s.id].writes(plan), 0) : 0
  }
  const ready = sections !== null && sections.every((s, i) => s.decoded.state === 'error' || plans[i] !== null)
  const anyValid = sections?.some((s) => s.decoded.state === 'ok') ?? false
  const selected =
    sections?.filter((s, i) => !unchecked.has(s.id) && outcomes?.[s.id]?.state !== 'done' && writesOf(i) > 0) ?? []
  const totalWrites = sections?.reduce((n, _s, i) => n + writesOf(i), 0) ?? 0

  async function apply() {
    if (!sections) return
    setSaving(true)
    const out: Partial<Record<HubKindId, Outcome>> = {}
    for (const [i, s] of sections.entries()) {
      if (s.decoded.state !== 'ok') continue
      // A second tap (after a failure, or for a section left out) only takes what is still to import.
      const before = outcomes?.[s.id]
      if (before?.state === 'done') out[s.id] = before
      else if (writesOf(i) === 0) out[s.id] = { state: 'nothing' }
      else if (unchecked.has(s.id)) out[s.id] = { state: 'skipped' }
      else {
        let done = 0
        try {
          // Chunks in URL order: each replaces exactly the months it covers.
          for (const p of s.decoded.payloads) {
            await IMPORT_KINDS[s.id].apply(p)
            done++
          }
          out[s.id] = { state: 'done' }
        } catch (err) {
          out[s.id] = {
            state: 'failed',
            error: err instanceof Error ? err.message : String(err),
            done,
            of: s.decoded.payloads.length,
          }
        }
      }
    }
    setOutcomes(out)
    setSaving(false)
  }

  function toggle(id: HubKindId) {
    setUnchecked((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div>
      <PageHeader emoji="📥" title="Importa" subtitle="Tutto quello che il Mac ha messo in coda, in una pagina." />
      {session === null && <SignedOutNotice />}
      {sections === null && (
        <Card className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Apri questa pagina dal link di <code>npm run sync:open</code> sul Mac: raccoglie in un solo link quello che
            gli script hanno messo in coda con <code>--queue</code> (oggi, settimana, abitudini, siti, soldi,
            patrimonio).
          </p>
          <p>Controlli l’anteprima di ogni parte e importi tutto con un tocco.</p>
        </Card>
      )}
      {outcomes && (
        <Card className="mb-4 space-y-2 text-sm" data-testid="import-results">
          {sections
            ?.filter((s) => outcomes[s.id])
            .map((s) => (
              <OutcomeRow key={s.id} id={s.id} outcome={outcomes[s.id]!} />
            ))}
        </Card>
      )}
      <div className="space-y-4">
        {sections?.map((s, i) => {
          const k = IMPORT_KINDS[s.id]
          const p = plans[i]
          const writes = writesOf(i)
          const canWrite = s.decoded.state === 'ok' && writes > 0
          return (
            <Card key={s.id} className="space-y-4" data-testid={`import-section-${s.id}`}>
              <label
                className={`-m-2 flex min-h-10 items-center gap-3 rounded-lg p-2 ${canWrite ? 'cursor-pointer' : ''}`}
              >
                <input
                  type="checkbox"
                  className={`size-5 shrink-0 accent-(--accent) ${FOCUS_RING}`}
                  checked={canWrite && !unchecked.has(s.id)}
                  disabled={!canWrite || saving}
                  onChange={() => toggle(s.id)}
                  aria-label={`Importa ${k.title}`}
                />
                <span className="font-semibold">{k.title}</span>
                <span className="ml-auto text-xs text-slate-500 dark:text-slate-400" data-testid="import-section-state">
                  {s.decoded.state === 'error'
                    ? 'link non valido'
                    : p === null
                      ? 'carico…'
                      : writes === 0
                        ? 'già aggiornato'
                        : `${writes} ${writes === 1 ? 'riga' : 'righe'}`}
                </span>
              </label>
              {s.decoded.state === 'error' && (
                <div className="space-y-1 text-sm">
                  <LinkErrorList errors={s.decoded.errors} />
                </div>
              )}
              {p?.map((plan, j) => (
                <div key={j} className="space-y-4">
                  {p.length > 1 && (
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Parte {j + 1} di {p.length}
                    </h3>
                  )}
                  <k.Preview plan={plan} />
                </div>
              ))}
            </Card>
          )
        })}
        {ready && anyValid && (!outcomes || saving || selected.length > 0) && (
          <Card>
            {totalWrites === 0 ? (
              <p className="text-sm font-medium" data-testid="import-nothing">
                Niente da importare: è tutto già aggiornato.
              </p>
            ) : (
              <Button className="w-full" disabled={saving || selected.length === 0} onClick={() => void apply()}>
                {saving ? 'Importo…' : outcomes ? 'Importa quello che manca' : 'Importa'}
              </Button>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}

function OutcomeRow({ id, outcome }: { id: HubKindId; outcome: Outcome }) {
  const k = IMPORT_KINDS[id]
  const text =
    outcome.state === 'done'
      ? `✓ ${k.title}: importato`
      : outcome.state === 'failed'
        ? `${k.title}: ${outcome.done > 0 ? `importato in parte, ${outcome.done} di ${outcome.of}` : 'non importato'} (${outcome.error}). Puoi riprovare qui sotto.`
        : outcome.state === 'skipped'
          ? `${k.title}: non selezionato`
          : `${k.title}: già aggiornato`
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-x-3" data-testid={`import-result-${id}`}>
      <span
        className={
          outcome.state === 'done'
            ? 'font-medium text-emerald-700 dark:text-emerald-400'
            : outcome.state === 'failed'
              ? 'font-medium text-rose-600 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-300'
        }
      >
        {text}
      </span>
      <Link
        to={k.to}
        className={`ml-auto inline-flex min-h-10 items-center rounded-lg px-2 text-sm text-slate-600 underline hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 ${FOCUS_RING}`}
      >
        Apri {k.title}
      </Link>
    </div>
  )
}
