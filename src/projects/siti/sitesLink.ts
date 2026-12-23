import { deflateParam, inflateParam } from '../../lib/deflateLink.ts'
import { normalizeUrl } from '../../lib/normalizeUrl.ts'
import type { SitePagesStatus } from '../../lib/db.ts'
import { IMPORT_BASE } from '../../lib/importBase.ts'

// Siti import link (SI1): scripts/sites-link.ts asks GitHub (gh CLI, on the
// Mac) for the owner's repos with Pages and prints
// `#/siti/import?d=<base64url(deflate-raw(UTF-8 JSON))>`; /siti/import decodes
// it, previews it against the device and writes only on a tap. Same transport
// as the Soldi links (moneyLink.ts, balancesLink.ts), its own format tag.
//
// One link always carries the WHOLE list: a repo missing from it is marked
// "gone from GitHub" on import, so the list is never split across links (a
// split would flag the other half as gone). The script refuses a list that
// does not fit instead.
//
// Wire JSON: { v: 'sites-1', fetchedAt: epochMs,
//              rows: [[repo, url, description, private 0|1, pushedAt | null,
//                      pagesStatus | null, pagesBuiltAt | null], ...] }
// No token or secret is ever part of it.
// Pure apart from CompressionStream/DecompressionStream (browsers and node 22+).

export const SITES_LINK_VERSION = 'sites-1'

/** Longest `d` the import screen accepts (and the script prints), same as the Soldi links. */
export const SITES_LINK_MAX_PARAM = 20_000
/** Most repos one link may carry. */
export const MAX_SITES = 500
/** Caps mirrored by supabase/migrations/20261126180000_sites.sql. */
export const MAX_REPO_LENGTH = 200
export const MAX_DESCRIPTION_LENGTH = 2000
export const MAX_URL_LENGTH = 2000

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/

/** One repo with GitHub Pages, as GitHub describes it (the GitHub fields of a Site). */
export interface SiteFromGithub {
  /** `owner/name` */
  repo: string
  url: string
  description: string
  private: boolean
  pushedAt: number | null
  pagesStatus: SitePagesStatus | null
  pagesBuiltAt: number | null
}

export interface SitesPayload {
  /** When the script read GitHub (epoch ms). */
  fetchedAt: number
  sites: SiteFromGithub[]
}

type WireRow = [string, string, string, 0 | 1, number | null, SitePagesStatus | null, number | null]

export function isRepoName(v: unknown): v is string {
  return typeof v === 'string' && v.length >= 3 && v.length <= MAX_REPO_LENGTH && REPO_RE.test(v)
}

/** GitHub's Pages build status → ours: queued counts as building, anything unknown as null. */
export function pagesStatusFrom(github: unknown): SitePagesStatus | null {
  if (github === 'built' || github === 'errored' || github === 'building') return github
  if (github === 'queued') return 'building'
  return null
}

/** A GitHub deployment status state (Pages built by an Actions workflow) → ours. */
export function pagesStatusFromDeployment(state: unknown): SitePagesStatus | null {
  if (state === 'success') return 'built'
  if (state === 'failure' || state === 'error') return 'errored'
  if (state === 'in_progress' || state === 'queued' || state === 'pending') return 'building'
  return null
}

/** The repo's short name (`owner/name` → `name`). */
export function repoShortName(repo: string): string {
  const i = repo.indexOf('/')
  return i >= 0 ? repo.slice(i + 1) : repo
}

export function sitesPayloadJson(p: SitesPayload): string {
  const rows: WireRow[] = p.sites.map((s) => [
    s.repo,
    s.url,
    s.description,
    s.private ? 1 : 0,
    s.pushedAt,
    s.pagesStatus,
    s.pagesBuiltAt,
  ])
  return JSON.stringify({ v: SITES_LINK_VERSION, fetchedAt: p.fetchedAt, rows })
}

/** The `d` parameter for a payload. */
export async function encodeSitesParam(p: SitesPayload): Promise<string> {
  return deflateParam(sitesPayloadJson(p))
}

/** `${base}#/siti/import?d=…`. Throws when the whole list does not fit one link (never split, see above). */
export async function encodeSitesLink(p: SitesPayload, base: string = IMPORT_BASE): Promise<string> {
  const d = await encodeSitesParam(p)
  if (d.length > SITES_LINK_MAX_PARAM)
    throw new Error(`The list is too large for one link (${d.length} characters, max ${SITES_LINK_MAX_PARAM})`)
  return `${base}#/siti/import?d=${d}`
}

export type SitesPayloadResult = { ok: true; payload: SitesPayload } | { ok: false; errors: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const isTimeOrNull = (v: unknown): v is number | null => v === null || isTime(v)

/** Validate the payload JSON (the link's content). Never trusts the script: every row is re-checked. */
export function parseSitesPayloadJson(text: string): SitesPayloadResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['Il link è rovinato (non è JSON)'] }
  }
  if (!isObj(raw) || raw.v !== SITES_LINK_VERSION)
    return { ok: false, errors: [`Formato del link sconosciuto (serve v ${SITES_LINK_VERSION})`] }
  const errors: string[] = []
  const err = (m: string) => errors.push(m)
  if (!isTime(raw.fetchedAt)) err('fetchedAt deve essere un orario in millisecondi')
  const sites: SiteFromGithub[] = []
  const seen = new Set<string>()
  if (!Array.isArray(raw.rows)) err('rows deve essere un elenco')
  else if (raw.rows.length > MAX_SITES) err(`Troppi siti (${raw.rows.length}, max ${MAX_SITES})`)
  else
    raw.rows.forEach((r, i) => {
      const at = `rows[${i}]`
      if (!Array.isArray(r) || r.length !== 7) {
        err(`${at} deve essere [repo, url, description, private, pushedAt, pagesStatus, pagesBuiltAt]`)
        return
      }
      const [repo, url, description, priv, pushedAt, pagesStatus, pagesBuiltAt] = r as unknown[]
      const before = errors.length
      if (!isRepoName(repo)) err(`${at}: repo deve essere proprietario/nome`)
      const cleanUrl = typeof url === 'string' && url.length <= MAX_URL_LENGTH ? normalizeUrl(url) : null
      if (!cleanUrl || cleanUrl.length > MAX_URL_LENGTH) err(`${at}: url deve essere un indirizzo http(s)`)
      if (typeof description !== 'string' || description.length > MAX_DESCRIPTION_LENGTH)
        err(`${at}: description deve essere un testo di massimo ${MAX_DESCRIPTION_LENGTH} caratteri`)
      if (priv !== 0 && priv !== 1) err(`${at}: private deve essere 0 o 1`)
      if (!isTimeOrNull(pushedAt)) err(`${at}: pushedAt deve essere un orario o null`)
      if (pagesStatus !== null && pagesStatusFrom(pagesStatus) !== pagesStatus)
        err(`${at}: pagesStatus deve essere built, errored, building o null`)
      if (!isTimeOrNull(pagesBuiltAt)) err(`${at}: pagesBuiltAt deve essere un orario o null`)
      if (errors.length > before) return
      const key = (repo as string).toLowerCase()
      if (seen.has(key)) {
        err(`${at}: ${repo as string} è ripetuto`)
        return
      }
      seen.add(key)
      sites.push({
        repo: repo as string,
        url: cleanUrl!,
        description: description as string,
        private: priv === 1,
        pushedAt: pushedAt as number | null,
        pagesStatus: pagesStatus as SitePagesStatus | null,
        pagesBuiltAt: pagesBuiltAt as number | null,
      })
    })
  if (errors.length > 0) return { ok: false, errors }
  sites.sort((a, b) => a.repo.localeCompare(b.repo))
  return { ok: true, payload: { fetchedAt: raw.fetchedAt as number, sites } }
}

/** Decode a `d` parameter back to a validated payload. Never writes anything. */
export async function decodeSitesParam(d: string): Promise<SitesPayloadResult> {
  const r = await inflateParam(d)
  return r.ok ? parseSitesPayloadJson(r.text) : r
}
