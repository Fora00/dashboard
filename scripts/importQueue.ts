// The Mac-side import queue (IM1). Instead of opening one Chrome tab per
// import link, the link scripts (life-oggi-link.ts, life-link.ts,
// life-engines-link.ts, life-habits-link.ts, sites-link.ts, life-money-link.ts,
// life-money-balances-link.ts, life-money-tx-link.ts) run with --queue put each part here, and
// `npm run sync:open` (import-open.ts) opens ONE #/import?… page with all of
// them, then keeps what it sent as the last batch (sent/), for `sync:open -- --again`.
//
// Queue dir: ~/Library/Caches/dashboard-import-queue/ (0700), one file per part
// (0600), named `<epoch ms, 15 digits>-<counter, 6 digits>-<pid>.json` so the
// names sort in queue order; content `{ "kind": …, "d": …, "key"?: … }` where d is
// exactly the `d` param of the kind's own import page and key says what it covers. The figures inside d never
// leave the Mac except through the opened link (URL fragment, never sent to a
// server). Every function takes the dir, so tests use a temp dir.
import { chmodSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { HUB_KINDS, isHubKind, type HubKindId, type HubPart } from '../src/projects/import/hubLink.ts'

export const QUEUE_DIR = join(homedir(), 'Library/Caches/dashboard-import-queue')

const FILE_RE = /^\d{15}-\d{6}-\d+\.json$/
const PARAM_RE = /^[A-Za-z0-9_-]+$/

let counter = 0

/**
 * Queue one part (a kind and its `d` param). A `key` (oggi: the day) makes it replace only an earlier
 * part of the same kind and key. Returns the file written.
 */
export function queuePart(kind: HubKindId, d: string, dir: string = QUEUE_DIR, key?: string): string {
  if (!isHubKind(kind)) throw new Error(`Unknown import kind: ${String(kind)}`)
  if (!PARAM_RE.test(d)) throw new Error('The d param must be base64url')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  chmodSync(dir, 0o700)
  counter = (counter + 1) % 1_000_000
  const name = `${String(Date.now()).padStart(15, '0')}-${String(counter).padStart(6, '0')}-${process.pid}.json`
  const file = join(dir, name)
  // Write then rename, so sync:open never reads a half-written part.
  const tmp = `${file}.tmp`
  writeFileSync(tmp, JSON.stringify({ kind, d, key }), { mode: 0o600 })
  renameSync(tmp, file)
  return file
}

export interface QueueContents {
  /** The parts in queue order: a single kind keeps only its latest part, a keyed part (oggi, by day) the
   *  latest of its key, and the keyed parts of a kind go in key order (oldest day first). */
  parts: HubPart[]
  /** Every queue file read, valid or not: what markSent sets aside after the open. */
  files: string[]
  /** Files skipped as unreadable or invalid. */
  skipped: number
}

/** The queue, oldest first. A missing dir is an empty queue. */
export function readQueue(dir: string = QUEUE_DIR): QueueContents {
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    return { parts: [], files: [], skipped: 0 }
  }
  const files = names
    .filter((n) => FILE_RE.test(n))
    .sort()
    .map((n) => join(dir, n))
  const all: HubPart[] = []
  let skipped = 0
  for (const f of files) {
    try {
      const v = JSON.parse(readFileSync(f, 'utf8')) as { kind?: unknown; d?: unknown; key?: unknown }
      if (isHubKind(v.kind) && typeof v.d === 'string' && PARAM_RE.test(v.d))
        all.push({ kind: v.kind, d: v.d, ...(typeof v.key === 'string' ? { key: v.key } : {}) })
      else skipped++
    } catch {
      skipped++
    }
  }
  // A single kind carries a whole snapshot each time: the latest one wins. So does a newer part with the same key.
  const single = new Set<string>(HUB_KINDS.filter((k) => !k.multiple).map((k) => k.id))
  const replaces = (q: HubPart, p: HubPart) =>
    q.kind === p.kind && (single.has(p.kind) || (p.key !== undefined && q.key === p.key))
  const parts = all.filter((p, i) => !all.slice(i + 1).some((q) => replaces(q, p)))
  // Only parts of one kind move among themselves (the link groups by kind); parts without a key come first.
  const byKey = (kind: HubKindId) =>
    parts.filter((p) => p.kind === kind).sort((a, b) => (a.key ?? '').localeCompare(b.key ?? ''))
  const sorted = new Map(HUB_KINDS.map((k) => [k.id as HubKindId, byKey(k.id)]))
  return { parts: parts.map((p) => sorted.get(p.kind)!.shift()!), files, skipped }
}

/** Where the last opened batch waits, in case it was never imported (sync:open --again). */
const sentDir = (dir: string) => join(dir, 'sent')

/** The given queue files are in an opened link: kept as the last batch, in place of the one before. The
 *  page can't tell the Mac what was really imported, so nothing is thrown away at the open. */
export function markSent(dir: string = QUEUE_DIR, files?: string[]): void {
  const moving = files ?? readQueue(dir).files
  if (moving.length === 0) return
  const sent = sentDir(dir)
  rmSync(sent, { recursive: true, force: true })
  mkdirSync(sent, { recursive: true, mode: 0o700 })
  for (const f of moving) renameSync(f, join(sent, basename(f)))
}

/** Put the last opened batch back in the queue (the names keep its parts before the newer ones). Returns
 *  how many files came back. */
export function requeueSent(dir: string = QUEUE_DIR): number {
  const { files } = readQueue(sentDir(dir))
  for (const f of files) renameSync(f, join(dir, basename(f)))
  return files.length
}

/** Remove the given queue files (default: every part in the queue). */
export function clearQueue(dir: string = QUEUE_DIR, files?: string[]): void {
  for (const f of files ?? readQueue(dir).files) rmSync(f, { force: true })
}
