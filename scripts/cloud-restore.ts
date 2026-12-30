// The way back from npm run backup:cloud (RV2):
//
//   npm run backup:restore               the newest snapshot
//   npm run backup:restore -- 2026-12-20 that day's
//
// Writes dashboard-backup-from-cloud-<day>.json next to the snapshots (0600: private data). Nothing is sent or
// changed anywhere: the owner then imports the file in Settings → Backup → "Importa backup". When and in what
// order: docs/OFFLINE.md, "Restoring the cloud copy".
//
// The mappers live in the app (src/lib), so Vite loads them as it does for the tests.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
// The app's database module wants an IndexedDB to exist; nothing is stored in it.
import 'fake-indexeddb/auto'

type Row = Record<string, unknown>
/** src/lib/cloudRestore.ts, typed here: importing its types would pull the whole app into the scripts' tsconfig. */
interface CloudRestore {
  cloudSnapshotToBackup: (
    read: (remote: string) => Row[] | null,
    userId: string,
    exportedAt: string,
  ) => { backup: unknown; counts: Record<string, number>; unreadable: number; others: number }
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dest = process.env.DASHBOARD_BACKUP_DIR ?? join(homedir(), 'Backups', 'dashboard-cloud')

function fail(message: string): never {
  console.error(`backup:restore: ${message}`)
  process.exit(1)
}

const days = existsSync(dest)
  ? readdirSync(dest)
      .filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n))
      .sort()
  : []
const day = process.argv[2] ?? days.at(-1)
if (!day || !days.includes(day)) fail(`no snapshot ${day ?? ''} in ${dest} (there are: ${days.join(', ') || 'none'})`)

const read = (table: string): Record<string, unknown>[] | null => {
  const file = join(dest, day, `${table}.json`)
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>[]) : null
}

// Whose rows: the one account with home preferences that is not a guest.
const guests = new Set(
  [...(read('project_members') ?? []), ...(read('learning_course_grants') ?? [])].map((r) => r.user_id),
)
const accounts = [...new Set((read('project_prefs') ?? []).map((r) => String(r.user_id)))].filter((u) => !guests.has(u))
const userId = process.env.DASHBOARD_USER_ID ?? (accounts.length === 1 ? accounts[0]! : null)
if (!userId) fail(`${accounts.length} possible accounts: set DASHBOARD_USER_ID (Supabase → Authentication → Users)`)

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { cloudSnapshotToBackup } = (await server.ssrLoadModule('/src/lib/cloudRestore.ts')) as CloudRestore
  const manifest = JSON.parse(readFileSync(join(dest, day, 'manifest.json'), 'utf8')) as { exportedAt: string }
  const { backup, counts, unreadable, others } = cloudSnapshotToBackup(read, userId, manifest.exportedAt)
  const file = join(dest, `dashboard-backup-from-cloud-${day}.json`)
  writeFileSync(file, JSON.stringify(backup), { mode: 0o600 })
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  console.log(`${total} rows from ${Object.keys(counts).length} tables → ${file}`)
  if (others > 0) console.log(`${others} rows of other accounts left out`)
  if (unreadable > 0) console.log(`⚠️ ${unreadable} rows could not be read and are NOT in the file`)
  console.log('Next: Settings → Backup → Importa backup (docs/OFFLINE.md, "Restoring the cloud copy").')
} finally {
  await server.close()
}
