// Snapshot of the hosted Supabase data onto this Mac, so the cloud is never
// the only copy (the devices' Dexie copies are the other):
//
//   npm run backup:cloud
//
// Read-only: every table of the `public` schema becomes one JSON file of its
// rows, plus manifest.json (date, row counts). The schema itself is the
// migrations in supabase/migrations/. Storage files (Local Transfer) are
// temporary and not copied.
//
// Destination: $DASHBOARD_BACKUP_DIR, default ~/Backups/dashboard-cloud, one
// folder per day (YYYY-MM-DD, a second run the same day replaces it). Written
// to a temp folder first and renamed only when every table succeeded, so a
// failed run (offline, paused project, CLI not logged in) leaves the previous
// snapshots untouched. Keeps the newest KEEP snapshots. The folder is 0700:
// it holds the owner's private data and never goes to git or the cloud.
//
// Weekly run: the launchd agent described in docs/ARCHITECTURE.md.
import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KEEP = 12
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dest = process.env.DASHBOARD_BACKUP_DIR ?? join(homedir(), 'Backups', 'dashboard-cloud')

function query(sql: string): Record<string, unknown>[] {
  const out = execFileSync('npx', ['supabase', 'db', 'query', '--remote', '--read-only', '-o', 'json', sql], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  // A plain shell gets a bare array; an agent session (AI_AGENT set) gets
  // { boundary, rows, warning }.
  const parsed = JSON.parse(out) as unknown
  const rows = Array.isArray(parsed) ? parsed : (parsed as { rows?: unknown }).rows
  if (!Array.isArray(rows)) throw new Error('unexpected CLI output (no rows)')
  return rows as Record<string, unknown>[]
}

const now = new Date()
const pad = (n: number) => String(n).padStart(2, '0')
const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

mkdirSync(dest, { recursive: true, mode: 0o700 })
chmodSync(dest, 0o700)
const tmp = join(dest, `.${day}.tmp`)
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp, { mode: 0o700 })

try {
  const tables = query(
    "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1",
  ).map((r) => String(r.table_name))
  if (tables.length === 0) throw new Error('no tables found')

  const counts: Record<string, number> = {}
  for (const t of tables) {
    if (!/^[a-z_][a-z0-9_]*$/.test(t)) throw new Error(`unexpected table name: ${t}`)
    const rows = query(`select * from public."${t}" order by 1`)
    writeFileSync(join(tmp, `${t}.json`), JSON.stringify(rows, null, 1) + '\n', { mode: 0o600 })
    counts[t] = rows.length
  }
  writeFileSync(
    join(tmp, 'manifest.json'),
    JSON.stringify({ format: 'dashboard-cloud-backup', exportedAt: now.toISOString(), tables: counts }, null, 2) + '\n',
    { mode: 0o600 },
  )

  const final = join(dest, day)
  rmSync(final, { recursive: true, force: true })
  renameSync(tmp, final)

  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  console.log(`Cloud backup: ${tables.length} tables, ${total} rows → ${final}`)
} catch (err) {
  rmSync(tmp, { recursive: true, force: true })
  const e = err as Error & { stderr?: string }
  console.error(`backup:cloud failed: ${e.stderr?.trim() || e.message}. Previous snapshots left untouched.`)
  process.exit(1)
}

// Retention: only folders named like a date are ever removed.
const snapshots = readdirSync(dest)
  .filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n))
  .sort()
for (const old of snapshots.slice(0, Math.max(0, snapshots.length - KEEP))) {
  rmSync(join(dest, old), { recursive: true, force: true })
}
