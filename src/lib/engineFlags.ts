import { readJSON, readString, removeKey, writeJSON, writeString } from './safeStorage'

// What a cloudSync engine remembers on this device lives under keys named after its first table
// (seedKey and holdKey in cloudSync.ts). When engines are merged, the old ones' keys move here once.

interface Hold {
  rows: number
  pushed: string[]
}

function readHold(key: string): Hold | null {
  return readJSON<Hold | null>(
    key,
    (raw) => {
      const h = raw as Partial<Hold> | null
      if (!h || typeof h.rows !== 'number' || !Array.isArray(h.pushed)) return null
      return { rows: h.rows, pushed: h.pushed.filter((p) => typeof p === 'string') }
    },
    null,
  )
}

/** Call before creating the merged engine. Safe to run at every start: the old keys are gone after the first. */
export function carryEngineFlags(projectId: string, from: readonly string[], to: string): void {
  const seed = (table: string) => `dashboard.sync-seed.${projectId}.${table}`
  const hold = (table: string) => `dashboard.sync-empty.${projectId}.${table}`
  for (const table of from) {
    // One table waiting for a union makes the whole first pull a union: it only adds, never deletes.
    if (readString(seed(table)) === '1') writeString(seed(to), '1')
    removeKey(seed(table))
    const old = readHold(hold(table))
    if (old) {
      const mine = readHold(hold(to))
      writeJSON(hold(to), {
        rows: old.rows + (mine?.rows ?? 0),
        pushed: [...new Set([...(mine?.pushed ?? []), ...old.pushed])],
      })
    }
    removeKey(hold(table))
  }
}
