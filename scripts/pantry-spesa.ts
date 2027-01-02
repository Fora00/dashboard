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
// The to-dos are read from the to-dos file (todosFile.ts) and written in Things
// through its URL scheme / AppleScript. A pantry row is written only if it is still as read.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { dayKey } from '../src/lib/dates.ts'
import { MARKER, planSpesa, spesaTodos, type PantryRow, type SpesaAction } from './spesaMatch.ts'
import { supabaseRows } from './supabaseQuery.ts'
import { loadTodos } from './todosFile.ts'

const dryRun = process.argv.includes('--dry-run')
const json = process.argv.includes('--json')
const LISTS = join(homedir(), 'life/_sync/things-lists.tsv')

function readPantry(): PantryRow[] {
  return supabaseRows(
    'select id, name, status, expires, updated_at, state_at from public.cucina_pantry order by id',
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

/** False when the row changed since it was read. */
function restock(item: PantryRow): boolean {
  if (!/^[a-z0-9-]+$/.test(item.id)) throw new Error('Id della dispensa non valido.')
  return (
    supabaseRows(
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
  const todos = spesaTodos(loadTodos(), project, dayKey(new Date()))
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
