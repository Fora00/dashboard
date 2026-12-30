import { db, type LinkItem } from './db'
import { createCloudSync, type TableSync } from './cloudSync'
import { displayHost, displayPath } from './idn'
import { normalizeUrl } from './normalizeUrl'

export { normalizeUrl }

// Local-first sync for the links project, built on the generic engine in
// cloudSync.ts, following the model in docs/NEW_PROJECT.md.

interface LinkRow {
  id: string
  url: string
  title: string
  notes: string
  read: boolean
  tags: string[]
  created_at: number
  updated_at: number
}

const linksTable: TableSync<LinkItem, LinkRow> = {
  remote: 'links',
  table: () => db.links,
  columns: 'id, url, title, notes, read, tags, created_at, updated_at',
  realtime: true,
  updatedAt: (l) => l.updatedAt,
  toRow: (l) => ({
    id: l.id,
    url: l.url,
    title: l.title,
    notes: l.notes,
    read: l.read === 1,
    // `?? []` guards one real case: a row queued in the outbox under Dexie v8
    // still has no tags (the v9 upgrade rewrites the links table, not queued
    // outbox payloads), and pushing undefined into a NOT NULL column would
    // dead-letter the entry.
    tags: l.tags ?? [],
    created_at: l.createdAt,
    updated_at: l.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    url: r.url,
    title: r.title,
    notes: r.notes,
    read: r.read ? 1 : 0,
    // A row written before the tags column existed (or by an older client)
    // comes back null/absent — never let that reach Dexie's multiEntry index.
    tags: r.tags ?? [],
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'links',
  tables: [linksTable],
})

// --- URL helpers -------------------------------------------------------
// normalizeUrl (src/lib/normalizeUrl.ts, re-exported above) is the single
// source of truth for both addLink() and the page's Add-button validation (and
// the Siti import link). Never fetches the page for a real title — this must work
// offline, and a cross-origin fetch would be CORS-blocked anyway.

export function defaultTitle(url: string): string {
  const parsed = new URL(url)
  const host = displayHost(parsed.hostname).replace(/^www\./, '')
  const path = parsed.pathname === '/' ? '' : displayPath(parsed.pathname).replace(/\/$/, '')
  return (host + path).slice(0, 300)
}

// --- Local mutations (used by the UI; safe with or without sync) -----------

export async function addLink(rawUrl: string): Promise<void> {
  const url = normalizeUrl(rawUrl)
  if (!url) return
  const now = Date.now()
  const link: LinkItem = {
    id: crypto.randomUUID(),
    url,
    title: defaultTitle(url),
    notes: '',
    read: 0,
    tags: [],
    createdAt: now,
    updatedAt: now,
  }
  await engine.upsert('links', link)
}

// --- Tag helpers -------------------------------------------------------
// normalizeTag is the single source of truth for what a tag looks like: the
// UI and the mutations below both go through it, so "Work", " work " and
// "WORK" can only ever produce the one tag `work`.

/** Max tags per link — mirrored by the links_tags_max_count SQL constraint. */
const MAX_TAGS = 10
/** Max chars per tag — mirrored by the links_tags_max_length SQL constraint. */
const MAX_TAG_LENGTH = 30

/** Trim, lowercase, collapse internal whitespace. Null if empty or too long. */
export function normalizeTag(raw: string): string | null {
  const tag = raw.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!tag || tag.length > MAX_TAG_LENGTH) return null
  return tag
}

/**
 * Edit the link as stored right now, not the caller's copy: two quick edits (a
 * note saved on blur by the same tap that marks it read) must not undo each
 * other. `edit` returns the changed fields, or null to write nothing; a link
 * deleted meanwhile stays deleted.
 */
async function patchLink(id: string, edit: (current: LinkItem) => Partial<LinkItem> | null): Promise<void> {
  await db.transaction('rw', db.links, db.outbox, async () => {
    const current = await db.links.get(id)
    const patch = current && edit(current)
    if (!patch) return
    await engine.upsert('links', { ...current, ...patch, updatedAt: Date.now() })
  })
}

/** Add a tag to a link. No-ops if invalid, already present, or the link is full. */
export async function addTag(link: LinkItem, raw: string): Promise<void> {
  const tag = normalizeTag(raw)
  if (!tag) return
  await patchLink(link.id, ({ tags }) =>
    tags.includes(tag) || tags.length >= MAX_TAGS ? null : { tags: [...tags, tag] },
  )
}

/** Remove a tag from a link. No-ops if the link doesn't carry it. */
export async function removeTag(link: LinkItem, tag: string): Promise<void> {
  await patchLink(link.id, ({ tags }) => (tags.includes(tag) ? { tags: tags.filter((t) => t !== tag) } : null))
}

/**
 * Rename a tag on every link that carries it. If a link already has the target
 * tag this is a merge for that link (it just loses `from`). Read + writes run
 * in one transaction and go through the engine's upsertMany, so every changed
 * link gets its outbox entry and a fresh updatedAt. A rename swaps one tag for
 * one tag, so the per-link cap can't be exceeded. Returns links changed.
 */
export async function renameTag(rawFrom: string, rawTo: string): Promise<number> {
  const from = normalizeTag(rawFrom)
  const to = normalizeTag(rawTo)
  if (!from || !to || from === to) return 0
  return db.transaction('rw', db.links, db.outbox, async () => {
    const affected = await db.links.where('tags').equals(from).toArray()
    if (affected.length === 0) return 0
    const now = Date.now()
    const updated = affected.map((link) => {
      const tags: string[] = []
      for (const t of link.tags ?? []) {
        const next = t === from ? to : t
        if (!tags.includes(next)) tags.push(next)
      }
      return { ...link, tags, updatedAt: now }
    })
    await engine.upsertMany('links', updated)
    return updated.length
  })
}

export async function toggleRead(link: LinkItem): Promise<void> {
  await patchLink(link.id, (current) => ({ read: current.read === 0 ? 1 : 0 }))
}

export async function updateLink(link: LinkItem, patch: { title?: string; notes?: string }): Promise<void> {
  await patchLink(link.id, (current) => {
    const { title = current.title, notes = current.notes } = patch
    return title === current.title && notes === current.notes ? null : { title, notes }
  })
}

export async function deleteLink(id: string): Promise<void> {
  await engine.remove('links', id)
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
