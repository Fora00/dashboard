// Dashboard → Things: the Oggi lines ticked done (or cancelled) on the
// dashboard complete (or cancel) the open Things to-do with the same title.
//
//   npm run sync:close                 preview, then asks before touching Things
//   npm run sync:close -- --dry-run    preview only
//   npm run sync:close -- --yes        no question (for scripts, or `!` in Claude Code:
//                                        without a terminal it never asks, it stops)
//   npm run sync:close -- --days 7     look back N days (default 14)
//
// Reads life_day_focus read-only from the hosted Supabase (supabaseQuery.ts,
// the CLI already logged in on the Mac). A title
// matches an OPEN to-do whose name, without emoji prefix, equals it (case
// ignored), like `npm run sync` writes them; no match or several matches are
// listed and left alone, never guessed (of several, a single one planned for
// today or before is the one). The to-dos are read from the to-dos file
// (todosFile.ts), which leaves out the models of repeating ones. A title whose latest Oggi line is
// still open (carried over to a later day) is left alone. Writes to Things
// only after the confirmation: status → completed / canceled, nothing else.
// Shows titles: it is meant to be run by the owner in his own terminal.
import { execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { dayKey } from '../src/lib/dates.ts'
import { openTodos, planClose, type FocusRow, type OpenTodo } from './thingsCloseMatch.ts'
import { supabaseRows } from './supabaseQuery.ts'
import { cleanTitle } from './syncThings.ts'
import { loadTodos } from './todosFile.ts'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const yes = args.includes('--yes')
const daysArg = args.indexOf('--days')
const days = daysArg >= 0 ? Number(args[daysArg + 1]) : 14
if (!Number.isInteger(days) || days < 0 || days > 365) {
  console.error('--days vuole un numero di giorni (0-365).')
  process.exit(1)
}

function readFocus(): FocusRow[] {
  const sql = `select day::text as day, title, done, cancelled from life_day_focus where day >= current_date - ${days}`
  try {
    return supabaseRows(sql) as unknown as FocusRow[]
  } catch (err) {
    const e = err as { stderr?: string; message?: string }
    console.error(
      `Supabase non risponde (offline? CLI non loggata?):\n${(e.stderr || e.message || String(err)).trim()}`,
    )
    process.exit(1)
  }
}

function setStatus(id: string, status: 'completed' | 'canceled'): void {
  const script = `on run argv
  tell application "Things3" to set status of to do id (item 1 of argv) to ${status}
end run`
  execFileSync('osascript', ['-e', script, id])
}

const rows = readFocus()
const closedTitles = [
  ...new Set(rows.filter((r) => (r.done || r.cancelled) && cleanTitle(r.title)).map((r) => r.title)),
]
if (closedTitles.length === 0) {
  console.log(`Nessuna riga di Oggi fatta o annullata negli ultimi ${days} giorni.`)
  process.exit(0)
}
let open: Map<string, OpenTodo[]>
try {
  open = openTodos(loadTodos(), dayKey(new Date()))
} catch (err) {
  console.error(`To-do non letti: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
}

const plans = planClose(rows, open)
const todo = plans.filter((p) => p.kind === 'close')
const verb = { complete: '✓ completa', cancel: '✗ annulla' } as const
for (const p of todo) console.log(`${verb[p.action]}  ${p.title}`)
const ambiguous = plans.filter((p) => p.kind === 'ambiguous')
for (const p of ambiguous) console.log(`?  ${p.title} (${p.count} to-do aperti con questo nome: lasciato stare)`)
const missing = plans.filter((p) => p.kind === 'missing').length
if (missing > 0) console.log(`${missing} già chiusi in Things o non trovati: niente da fare.`)

if (todo.length === 0) {
  console.log('Niente da chiudere in Things.')
  process.exit(0)
}
if (dryRun) {
  console.log('(--dry-run: Things non è stato toccato)')
  process.exit(0)
}
if (!yes && !process.stdin.isTTY) {
  // No terminal to answer in (e.g. `!` inside Claude Code): never hang on the question.
  console.log('Nessun terminale per confermare: rilancia con --yes per procedere (Things non è stato toccato).')
  process.exit(0)
}
if (!yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(`Procedo con ${todo.length} in Things? [s/N] `)).trim().toLowerCase()
  rl.close()
  if (answer !== 's' && answer !== 'si' && answer !== 'sì' && answer !== 'y') {
    console.log('Annullato: Things non è stato toccato.')
    process.exit(0)
  }
}
let failed = 0
for (const p of todo) {
  try {
    setStatus(p.todo.id, p.action === 'complete' ? 'completed' : 'canceled')
  } catch (err) {
    failed++
    console.error(`Non riuscito: ${p.title} (${err instanceof Error ? err.message : String(err)})`)
  }
}
console.log(`Things: ${todo.length - failed} chiusi${failed ? `, ${failed} non riusciti` : ''}.`)
if (failed) process.exit(1)
