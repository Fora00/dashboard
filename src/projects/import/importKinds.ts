import type { ComponentType } from 'react'
import { db } from '../../lib/db'
import { applyBalancesImport, applyMoneyImport } from '../../lib/moneySync'
import { applySitesImport } from '../../lib/sitiSync'
import { decodeBalancesParam } from '../money/balancesLink'
import { planBalancesImport } from '../money/balancesDiff'
import { BalancesImportPreview } from '../money/BalancesImportPreview'
import { planMoneyImport } from '../money/moneyDiff'
import { decodeMoneyParam } from '../money/moneyLink'
import { MoneyImportPreview } from '../money/MoneyImportPreview'
import { decodeSitesParam } from '../siti/sitesLink'
import { planSitesImport } from '../siti/sitesMerge'
import { SitesImportPreview } from '../siti/SitesImportPreview'
import type { HubKindId } from './hubLink'

// What the import hub (/import) needs per kind: how to decode one `d` param,
// what is on the device now, the plan (preview with updatedAt 0: the apply
// function re-plans with the real time), the rows it writes, the preview, and
// the write itself. New kind = an id in hubLink.ts HUB_KINDS + one entry here.

type Decoded<P> = { ok: true; payload: P } | { ok: false; errors: string[] }

export interface ImportKind<P, S, Plan> {
  /** Section title. */
  title: string
  /** The kind's own page, linked after the import. */
  to: string
  decode: (d: string) => Promise<Decoded<P>>
  /** What is on the device now (read in a live query). */
  load: () => Promise<S>
  plan: (payload: P, stored: S) => Plan
  /** Rows this plan would write; 0 = already up to date. */
  writes: (plan: Plan) => number
  Preview: ComponentType<{ plan: Plan }>
  apply: (payload: P) => Promise<unknown>
}

export type AnyImportKind = ImportKind<unknown, unknown, unknown>

/** Type-checks a kind against its own payload/plan types, then erases them for the registry. */
const kind = <P, S, Plan>(k: ImportKind<P, S, Plan>) => k as unknown as AnyImportKind

export const IMPORT_KINDS: Record<HubKindId, AnyImportKind> = {
  sites: kind({
    title: 'Siti',
    to: '/siti',
    decode: decodeSitesParam,
    load: () => db.sites.toArray(),
    plan: (p, stored) => planSitesImport(p, stored, 0),
    writes: (plan) => plan.upserts.length,
    Preview: SitesImportPreview,
    apply: applySitesImport,
  }),
  money: kind({
    title: 'Soldi',
    to: '/soldi',
    decode: decodeMoneyParam,
    load: () => db.moneyTotals.toArray(),
    plan: (p, stored) => planMoneyImport(p, stored, 0),
    writes: (plan) => plan.upserts.length + plan.deletes.length,
    Preview: MoneyImportPreview,
    apply: applyMoneyImport,
  }),
  balances: kind({
    title: 'Patrimonio',
    to: '/soldi/patrimonio',
    decode: decodeBalancesParam,
    load: () => db.moneyBalances.toArray(),
    plan: (p, stored) => planBalancesImport(p, stored, 0),
    writes: (plan) => plan.upserts.length + plan.deletes.length,
    Preview: BalancesImportPreview,
    apply: applyBalancesImport,
  }),
}
