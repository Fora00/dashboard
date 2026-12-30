// Cucina's pantry ↔ the Things shopping project, both ways (CU18):
//
//   npm run sync:spesa                               do it, counts only (a step of `npm run sync`)
//   node scripts/pantry-spesa.ts --dry-run --json    the plan with names, for /pantry-reconcile
//
//   pantry low / out          → a to-do in the project (note "Dalla Dispensa")
//   to-do ticked in Things    → "c'è" in the pantry, old expiry cleared
//   "Preso" in the app        → the to-do this sync made is completed
//   the two disagree          → nothing: counted here, asked by /pantry-reconcile
//
// The rules are in spesaMatch.ts: equal names only, never a guess. No question
// is asked, so it only does what can be undone: it never deletes, and never
// closes a to-do written by hand. The project's id is private: it is read from
// ~/life/_sync/things-lists.tsv (alias `spesa`), like things-add.sh does.
// Things is read from its database, read-only (AppleScript cannot list a
// project's logged to-dos quickly) and written through its URL scheme /
// AppleScript. A pantry row is written only if it is still as read.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { MARKER, planSpesa, type PantryRow, type SpesaAction, type SpesaTodo } from './spesaMatch.ts'

const dryRun = process.argv.includes('--dry-run')
const json = process.argv.includes('--json')
const DASH = join(import.meta.dirname, '..')
const LISTS = join(homedir(), 'life/_sync/things-lists.tsv')
const THINGS = join(homedir(), 'Library/Group Containers/JLMPQHK86H.com.culturedcode.ThingsMac')

function sql(query: string, mode: '--read-only' | '--yes'): Record<string, unknown>[] {
  const out = execFileSync('npx', ['supabase', 'db', 'query', '--remote', mode, '-o', 'json', query], {
    cwd: DASH,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return (JSON.parse(out.slice(out.indexOf('{'))) as { rows: Record<string, unknown>[] }).rows
}

function readPantry(): PantryRow[] {
  return sql(
    'select id, name, status, expires, updated_at, state_at from public.cucina_pantry order by id',
    '--read-only',
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    status: r.status as PantryRow['status'],
    expires: r.expires as string | null,
    updatedAt: Number(r.updated_at),
    stateAt: Number(r.state_at),
  }))
}

function projectId(): string {
  const id = readFileSync(LISTS, 'utf8')
    .split('\n')
    .map((l) => l.split('\t'))
    .find(([alias]) => alias === 'spesa')?.[1]
  if (!id) throw new Error('Alias "spesa" non trovato in ~/life/_sync/things-lists.tsv.')
  return id
}

function readSpesa(project: string): SpesaTodo[] {
  const dir = readdirSync(THINGS).find((d) => d.startsWith('ThingsData-'))
  if (!dir) throw new Error('Database di Things non trovato.')
  const db = new DatabaseSync(join(THINGS, dir, 'Things Database.thingsdatabase/main.sqlite'), { readOnly: true })
  try {
    const live = db.prepare('select 1 from TMTask where uuid = ? and type = 1 and status = 0 and trashed = 0')
    if (!live.get(project)) throw new Error('Il progetto Spesa non è più aperto in Things.')
    // status: 0 open, 2 cancelled, 3 completed. Under a heading, `project` is empty.
    const rows = db
      .prepare(
        `select uuid, title, notes, status, trashed, startDate, creationDate, stopDate, userModificationDate from TMTask
         where type = 0 and rt1_recurrenceRule is null
           and (project = ? or heading in (select uuid from TMTask where type = 2 and project = ?))`,
      )
      .all(project, project)
    // startDate is packed: year << 16 | month << 12 | day << 7.
    const now = new Date()
    const today = (now.getFullYear() << 16) | ((now.getMonth() + 1) << 12) | (now.getDate() << 7)
    const ms = (v: unknown) => Math.round(Number(v ?? 0) * 1000)
    return rows.map((r) => {
      const state = r.status === 3 ? 'bought' : r.status === 2 || r.trashed === 1 ? 'dropped' : 'open'
      return {
        id: String(r.uuid),
        name: String(r.title ?? ''),
        state,
        ours: String(r.notes ?? '').includes(MARKER),
        planned: Number(r.startDate ?? 0) > today,
        createdAt: ms(r.creationDate),
        closedAt: state === 'open' ? null : ms(r.stopDate ?? r.userModificationDate),
      }
    })
  } finally {
    db.close()
  }
}

/** False when the row changed since it was read. */
function restock(item: PantryRow): boolean {
  if (!/^[a-z0-9-]+$/.test(item.id)) throw new Error('Id della dispensa non valido.')
  return (
    sql(
      `update public.cucina_pantry set status = 'ok', expires = null, updated_at = greatest((extract(epoch from now()) * 1000)::bigint, updated_at + 1) where id = '${item.id}' and updated_at = ${item.updatedAt} returning id`,
      '--yes',
    ).length === 1
  )
}

function addTodo(item: PantryRow, project: string): void {
  const title = item.name.charAt(0).toUpperCase() + item.name.slice(1)
  const params = Object.entries({ title, notes: MARKER, 'list-id': project })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')
  execFileSync('open', ['-g', `things:///add?${params}`])
}

function completeTodo(id: string): void {
  const script = `on run argv
  tell application "Things3" to set status of to do id (item 1 of argv) to completed
end run`
  execFileSync('osascript', ['-e', script, id])
}

function apply(a: SpesaAction, project: string): boolean {
  if (a.kind === 'restock') return restock(a.item)
  if (a.kind === 'add') addTodo(a.item, project)
  if (a.kind === 'complete') completeTodo(a.todo.id)
  return true
}

function main(): void {
  const project = projectId()
  const todos = readSpesa(project)
  const items = readPantry()
  const plan = planSpesa(items, todos)
  if (json) {
    const since = Date.now() - 14 * 24 * 60 * 60 * 1000
    const recent = todos.filter((t) => t.state === 'open' || (t.state === 'bought' && (t.closedAt ?? 0) > since))
    console.log(JSON.stringify({ plan, items, todos: recent }, null, 1))
  }
  if (dryRun) {
    if (!json) for (const a of plan) console.log(`${a.kind}  ${a.item.name}${'todo' in a ? ` ← ${a.todo.name}` : ''}`)
    return
  }
  const done = { restock: 0, add: 0, complete: 0 }
  let failed = 0
  for (const a of plan) {
    if (a.kind === 'ask') continue
    try {
      if (apply(a, project)) done[a.kind]++
      else failed++
    } catch {
      failed++
    }
  }
  const ask = plan.filter((a) => a.kind === 'ask').length
  console.log(
    `Spesa: ${done.add} aggiunti in Things, ${done.complete} chiusi, ${done.restock} di nuovo in dispensa` +
      (ask ? `, ${ask} da decidere con /pantry-reconcile` : '') +
      (failed ? `, ${failed} non riusciti` : '') +
      '.',
  )
  if (failed) process.exitCode = 1
}

try {
  main()
} catch (err) {
  const e = err as { stderr?: string; message?: string }
  console.error(`Spesa: ${(e.stderr || e.message || String(err)).trim()}`)
  process.exitCode = 1
}
