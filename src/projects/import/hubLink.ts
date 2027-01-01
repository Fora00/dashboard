import { HABITS_LINK_MAX_PARAM } from '../habits/habitsPlan.ts'
import { HABIT_HISTORY_LINK_MAX_PARAM } from '../habits/habitHistoryImport.ts'
import { DAY_FOCUS_LINK_MAX_PARAM, ENGINES_LINK_MAX_PARAM, WEEK_LINK_MAX_PARAM } from '../life/linkLimits.ts'
import { IMPORT_BASE } from '../../lib/importBase.ts'
import { BALANCES_LINK_MAX_PARAM } from '../money/balancesLink.ts'
import { MONEY_LINK_MAX_PARAM } from '../money/moneyLink.ts'
import { TX_LINK_MAX_PARAM } from '../money/txLink.ts'
import { SITES_LINK_MAX_PARAM } from '../siti/sitesLink.ts'
import { SCREEN_LINK_MAX_PARAM } from '../life/model/screenDays.ts'
import { AUTO_LINK_MAX_PARAM } from '../life/model/autoDays.ts'
import { TICKS_LINK_MAX_PARAM } from '../life/model/ticks.ts'

// Import hub (IM1-IM5): one page,
// #/import?oggi=<d>&week=<d>&engines=<d>&habits=<d>&sites=<d>&money=<d>&money=<d>&balances=<d>&transactions=<d>&screen=<d>&auto-days=<d>&ticks=<d>,
// that previews every queued import at once. Each value is EXACTLY the `d`
// param of the kind's own page (/life/oggi, /life/import, /habits/import,
// /siti/import, /soldi/import, /soldi/patrimonio/import, /soldi/transazioni/import): same codec, same
// max length. The three Soldi ones have no page any more (RV13): their links redirect here (ImportRedirect.tsx). `engines` (EA1b) has no page of its own: the hub is its page. This file is the
// pure part shared by the page (ImportHub.tsx) and the Mac scripts
// (scripts/importQueue.ts, scripts/import-open.ts): no React, no Dexie.
//
// New kind = one entry here (id = URL param, order = section order) plus its
// registration in importKinds.tsx (decoder, preview, apply).

export const HUB_KINDS = [
  // The day's focus picked by /oggi, one part per day: after days offline there
  // are several, applied oldest first. A newer run for the same day replaces that day in the queue
  // (its `key`, scripts/importQueue.ts).
  { id: 'oggi', multiple: true, maxChars: DAY_FOCUS_LINK_MAX_PARAM },
  // A whole Life week from /settimana, replacing that week's plan: the latest one wins.
  { id: 'week', multiple: false, maxChars: WEEK_LINK_MAX_PARAM },
  // The engine history (~/life/_sync/dashboard/engines-history.json) always carries every past week, upserted
  // by week: the latest one wins.
  { id: 'engines', multiple: false, maxChars: ENGINES_LINK_MAX_PARAM },
  // The habits plan (~/life/_sync/habits-plan.json) is rewritten as a whole each time: the latest one wins.
  { id: 'habits', multiple: false, maxChars: HABITS_LINK_MAX_PARAM },
  // HB-AUTO B2: changes of habits made before their history existed, reconstructed from Life (habit_versions,
  // source 'ricostruito'). Content-derived ids: the latest one wins, importing it again writes nothing new.
  { id: 'habit-history', multiple: false, maxChars: HABIT_HISTORY_LINK_MAX_PARAM },
  // One link always carries the whole repo list (a repo missing from it is marked gone), so never more than one.
  { id: 'sites', multiple: false, maxChars: SITES_LINK_MAX_PARAM },
  // Long histories are split into contiguous chunks: they repeat, applied in URL order.
  { id: 'money', multiple: true, maxChars: MONEY_LINK_MAX_PARAM },
  { id: 'balances', multiple: true, maxChars: BALANCES_LINK_MAX_PARAM },
  // Single transactions (MO20): split by whole months, each part replacing the months it covers.
  { id: 'transactions', multiple: true, maxChars: TX_LINK_MAX_PARAM },
  // Measured screen time (Mac, iPhone, Claude Code) by day: long histories are split by days, applied in URL
  // order, each part upserting the days it carries.
  { id: 'screen', multiple: true, maxChars: SCREEN_LINK_MAX_PARAM },
  // HB-AUTO2: per-day counts for the automatic habits (Notion sessions, chats reached), split by days, each part
  // upserting the days it carries merged per key.
  { id: 'auto-days', multiple: true, maxChars: AUTO_LINK_MAX_PARAM },
  // Oggi lines closed in Things (~/life/_sync/things-ticks.py), always the whole recent list: the latest one wins.
  { id: 'ticks', multiple: false, maxChars: TICKS_LINK_MAX_PARAM },
] as const

export type HubKindId = (typeof HUB_KINDS)[number]['id']

export function isHubKind(v: unknown): v is HubKindId {
  return HUB_KINDS.some((k) => k.id === v)
}

/** One section of the hub: the raw `d` params of one kind, in URL order, or why the section is refused. */
export interface HubSectionParams {
  id: HubKindId
  parts: string[]
  /** Non-empty: the section is refused as a whole (the others still import). */
  errors: string[]
}

/**
 * The hub's sections from the query string, in HUB_KINDS order; kinds absent from the URL are left out,
 * unknown params ignored. A single kind repeated, or a part over the kind's max length, refuses that
 * section only. Decoding the parts (async) is the page's job.
 */
export function parseHubParams(search: URLSearchParams): HubSectionParams[] {
  const out: HubSectionParams[] = []
  for (const k of HUB_KINDS) {
    const parts = search.getAll(k.id).filter((d) => d !== '')
    if (parts.length === 0) continue
    const errors: string[] = []
    if (!k.multiple && parts.length > 1) errors.push(`${parts.length} link di questo tipo: ne serve uno solo`)
    parts.forEach((d, i) => {
      if (d.length > k.maxChars)
        errors.push(parts.length > 1 ? `Parte ${i + 1}: link troppo lungo` : 'Link troppo lungo')
    })
    out.push({ id: k.id, parts, errors })
  }
  return out
}

/** True when the query string carries at least one hub param. */
export function hasHubParams(search: URLSearchParams): boolean {
  return HUB_KINDS.some((k) => search.has(k.id))
}

/** One queued part: a kind and its `d` param. */
export interface HubPart {
  kind: HubKindId
  d: string
  /** What the part covers (oggi: its day), when a newer part for the same thing must replace it in the queue. */
  key?: string
}

/**
 * `${base}#/import?…` for some parts: kinds in HUB_KINDS order, repeats in the given order, and for a
 * single kind only its LAST part (the newest snapshot wins). The `d` params are base64url, so they go in
 * as they are.
 */
export function buildHubLink(parts: HubPart[], base: string = IMPORT_BASE): string {
  const query: string[] = []
  for (const k of HUB_KINDS) {
    const own = parts.filter((p) => p.kind === k.id)
    const kept = k.multiple ? own : own.slice(-1)
    for (const p of kept) query.push(`${k.id}=${encodeURIComponent(p.d)}`)
  }
  return `${base}#/import?${query.join('&')}`
}
