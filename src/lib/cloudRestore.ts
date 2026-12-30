import { db } from './db'
import type { Backup } from './backup'
import { engines } from './engines'

// A weekly cloud snapshot (scripts/cloud-backup.ts: one JSON file per remote table) turned into a file that
// Settings → "Importa backup" reads (RV2). Each engine's own fromRow does the mapping, so nothing here knows a
// table by name. Used by scripts/cloud-restore.ts only, never by the app.

type RemoteRow = Record<string, unknown>

export interface CloudRestore {
  backup: Backup
  /** Rows written, per remote table. */
  counts: Record<string, number>
  /** Rows left out because their mapper refused them. */
  unreadable: number
  /** Rows of other accounts, left out (tables with a user_id). */
  others: number
}

/** `read` gives a remote table's rows, or null when the snapshot has no such file. `userId`: whose rows to take
 *  from the per-user tables (a device holds one account's). */
export function cloudSnapshotToBackup(
  read: (remote: string) => RemoteRow[] | null,
  userId: string,
  exportedAt: string,
): CloudRestore {
  const out: CloudRestore = {
    backup: { format: 'dashboard-backup', version: db.verno, exportedAt, tables: {} },
    counts: {},
    unreadable: 0,
    others: 0,
  }
  for (const { sync } of engines) {
    for (const tc of sync.tables) {
      const rows = read(tc.remote)
      if (!rows) continue
      const local: unknown[] = []
      for (const row of rows) {
        if ('user_id' in row && row.user_id !== userId) {
          out.others++
          continue
        }
        try {
          const mapped = tc.fromRow(row)
          if (mapped && mapped.id === row.id) local.push(mapped)
          else out.unreadable++
        } catch {
          out.unreadable++
        }
      }
      out.backup.tables[tc.table().name] = local
      out.counts[tc.remote] = local.length
    }
  }
  return out
}
