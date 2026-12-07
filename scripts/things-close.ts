// Dashboard → Things: the Oggi lines ticked done (or cancelled) on the
// dashboard complete (or cancel) the open Things to-do with the same title.
//
//   npm run things:close                 preview, then asks before touching Things
//   npm run things:close -- --dry-run    preview only
//   npm run things:close -- --yes        no question (for scripts, or `!` in Claude Code:
//                                        without a terminal it never asks, it stops)
//   npm run things:close -- --days 7     look back N days (default 14)
//
// Reads life_day_focus read-only from the hosted Supabase (`npx supabase db
// query --linked --read-only`, the CLI already logged in on the Mac). A title
// matches an OPEN to-do whose name, without emoji prefix, equals it (case
// ignored), like `npm run sync` writes them; no match or several matches are
// listed and left alone, never guessed — except a repeating to-do (template
// without activation date + one active instance): the active one is closed.
// A template (no activation date, in Upcoming = TMCalendarListSource) is never
// closed, even as the only match. A title whose latest Oggi line is
// still open (carried over to a later day) is left alone. Writes to Things
// only after the confirmation: status → completed / canceled, nothing else.
// Shows titles: it is meant to be run by the owner in his own terminal.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { planClose, type FocusRow, type OpenTodo } from './thingsCloseMatch.ts'
import { cleanTitle } from './syncThings.ts'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const yes = args.includes('--yes')
const daysArg = args.indexOf('--days')
const days = daysArg >= 0 ? Number(args[daysArg + 1]) : 14
if (!Number.isInteger(days) || days < 0 || days > 365) {
  console.error('--days vuole un numero di giorni (0-365).')
  process.exit(1)
}
const DASH = join(import.meta.dirname, '..')

function readFocus(): FocusRow[] {
  const sql = `select day::text as day, title, done, cancelled from life_day_focus where day >= current_date - ${days}`
  let out: string
  try {
    out = execFileSync('npx', ['supabase', 'db', 'query', '--linked', '--read-only', '-o', 'json', sql], {
      cwd: DASH,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (err) {
    const e = err as { stderr?: string }
    console.error(`Supabase non risponde (offline? CLI non loggata?):\n${(e.stderr ?? String(err)).trim()}`)
    process.exit(1)
  }
  return (JSON.parse(out.slice(out.indexOf('{'))) as { rows: FocusRow[] }).rows
}

const SEP = '\u001f'

/** Open to-dos whose name contains each title (the exact check is planClose's). */
function findOpen(titles: string[]): Map<string, OpenTodo[]> {
  const script = `on run argv
  set out to ""
  tell application "Things3"
    repeat with i from 1 to count of argv
      set t to item i of argv
      repeat with td in (to dos whose name contains t and status is open)
        set a to activation date of td
        set act to (a is not missing value) and (a ≤ (current date))
        set tid to id of td
        set tpl to (a is missing value) and ((count of (to dos of list id "TMCalendarListSource" whose id is tid)) > 0)
        set out to out & i & "${SEP}" & tid & "${SEP}" & act & "${SEP}" & tpl & "${SEP}" & (name of td) & linefeed
      end repeat
    end repeat
  end tell
  return out
end run`
  const out = execFileSync('osascript', ['-e', script, ...titles.map(cleanTitle)], { encoding: 'utf8' })
  const map = new Map<string, OpenTodo[]>(titles.map((t) => [t, []]))
  for (const line of out.split('\n')) {
    const [i, id, act, tpl, name] = line.split(SEP)
    const title = titles[Number(i) - 1]
    if (title !== undefined && id && name !== undefined)
      map.get(title)?.push({ id, name, active: act === 'true', template: tpl === 'true' })
  }
  return map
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
let candidates: Map<string, OpenTodo[]>
try {
  candidates = findOpen(closedTitles)
} catch (err) {
  console.error(`Things non risponde: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
}

const plans = planClose(rows, candidates)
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
