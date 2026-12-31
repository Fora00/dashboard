// Mac → dashboard in one command, no Claude needed: everything the slash
// commands gather mechanically goes into the import queue, then ONE Chrome
// tab (#/import) previews it all and one tap on Importa writes it.
//
//   npm run sync                       every step, then opens the import page
//   npm run sync -- --no-open          queue only (open later with npm run sync:open)
//   npm run sync -- --skip pull,sites  leave steps out (names below)
//   npm run sync -- --only soldi       only these steps (CMD1); same as npm run sync:soldi
//
// Every step also has its own npm name, `sync:<step>` (`sync:habits` = screen + auto),
// which opens the import page at the end the same way (`-- --no-open` to only queue).
//
// Steps, in order; a failed step is reported and never blocks the others:
//   pull     ~/life/_sync/pull.sh with IMPORT_HOLD=1: Readwise, Reader,
//            Calendar, Notion (refresh ~/life only). Its GreenBooks line is
//            cut short by pull.sh's `| head -1`, hence the next step
//   soldi    ~/life/_sync/greenbooks-sync.sh --live with IMPORT_HOLD=1: the
//            CSVs, then Soldi + Patrimonio + Transazioni queued only when they
//            changed. Its output (per-account sums) is hidden: only the queue lines and the errors show
//   engines  ~/life/_sync/engines-history.py, then sync:engines:link --queue
//   sites    sync:sites:link --queue (GitHub Pages repos via gh)
//   things   open Things to-dos tagged 🚨 / 🎯 / 🐌 → today's Oggi lines
//            (Urgenze / focus / In ritardo; lines already there are skipped
//            on Importa). Read-only on Things.
//   ticks    ~/life/_sync/things-ticks.py, then sync:ticks:link --queue: Oggi lines and ⭐
//            whose to-do was closed in Things (read-only on both sides)
//   spesa    Cucina's pantry ↔ the Things shopping project (pantry-spesa.ts, CU18).
//            The one step that writes directly, in Things and in the pantry: equal
//            names only, nothing to import; what is unsure is left to /pantry-reconcile
//   screen   ~/life/_sync/screentime.py, then sync:screen:link --changed --queue
//            (measured screen time per day, HB-AUTO)
//   auto     ~/life/_sync/notion-sessions.py export + chats-reach.py export,
//            then sync:auto:link --changed --queue (sport sessions and people
//            reached per day, HB-AUTO2). screen + auto were `sync:habits`.
//   check    ~/life/_sync/things-check.py: Things health in one line (dead
//            aliases, past deadlines, to-dos stuck 7+ days, to-dos left in
//            completed projects), counts only. Read-only.
// The collectors of screen / auto print only their last line (counts).
// Picking the focus, the week plan and the habits plan stay with /oggi,
// /settimana and Claude. Prints only step names and counts, never titles
// or figures.
import { execFileSync, spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DAY_FOCUS_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { encodeDayFocusLink, parseDayFocusJson } from '../src/projects/life/model/index.ts'
import { queuePart } from './importQueue.ts'
import { moneyOutput } from './moneyCli.ts'
import { oggiLines, parseTagged, THINGS_TAGS } from './syncThings.ts'

const STEPS = ['pull', 'soldi', 'engines', 'sites', 'things', 'ticks', 'spesa', 'screen', 'auto', 'check'] as const
type Step = (typeof STEPS)[number]

const args = process.argv.slice(2)
const noOpen = args.includes('--no-open')
/** The comma list after `--name` or `--name=`; null when the flag is absent. */
function listArg(name: string): Set<string> | null {
  const a = args.find((x) => x === name || x.startsWith(`${name}=`))
  if (!a) return null
  const v = a.includes('=') ? a.split('=')[1] : args[args.indexOf(a) + 1]
  return new Set((v ?? '').split(',').filter(Boolean))
}
const skip = listArg('--skip') ?? new Set<string>()
const only = listArg('--only')
for (const s of [...skip, ...(only ?? [])])
  if (!STEPS.includes(s as Step)) {
    console.error(`Passo sconosciuto: ${s} (passi: ${STEPS.join(', ')})`)
    process.exit(1)
  }
if (only?.size === 0) {
  console.error(`--only senza passi (passi: ${STEPS.join(', ')})`)
  process.exit(1)
}

const LIFE = join(homedir(), 'life')
const DASH = join(import.meta.dirname, '..')
const NODE = process.execPath
const NODE_FLAGS = ['--disable-warning=ExperimentalWarning']

/** Runs a command with its output shown; true when it exited 0. */
function run(cmd: string, cmdArgs: string[], opts: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): boolean {
  const r = spawnSync(cmd, cmdArgs, { stdio: 'inherit', cwd: opts.cwd ?? DASH, env: { ...process.env, ...opts.env } })
  return r.status === 0
}

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function thingsToOggi(): boolean {
  const tags = Object.values(THINGS_TAGS)
    .map((t) => `"${t}"`)
    .join(', ')
  const script = `tell application "Things3"
set out to ""
repeat with tn in {${tags}}
  try
    repeat with td in (to dos of tag tn whose status is open)
      set out to out & tn & tab & (name of td) & linefeed
    end repeat
  end try
end repeat
return out
end tell`
  let out: string
  try {
    out = execFileSync('osascript', ['-e', script], { encoding: 'utf8' })
  } catch (err) {
    console.error(`Things non risponde: ${err instanceof Error ? err.message : String(err)}`)
    return false
  }
  const { lines, dropped } = oggiLines(parseTagged(out))
  if (lines.length === 0) {
    console.log('Oggi: nessun to-do con 🚨 / 🎯 / 🐌.')
    return true
  }
  const result = parseDayFocusJson(JSON.stringify({ day: today(), lines }))
  if (!result.ok) {
    console.error(result.errors.join('\n'))
    return false
  }
  const link = encodeDayFocusLink(result.plan)
  const d = link.slice(link.indexOf('?d=') + 3)
  if (d.length > DAY_FOCUS_LINK_MAX_PARAM) {
    console.error(`Oggi: troppo lungo per un link (${d.length} caratteri, max ${DAY_FOCUS_LINK_MAX_PARAM}).`)
    return false
  }
  queuePart('oggi', d, undefined, result.plan.day)
  const count = (p: (l: string) => boolean) => lines.filter(p).length
  const urgent = count((l) => l.startsWith('!'))
  const late = count((l) => l.startsWith('~'))
  console.log(`Oggi: ${lines.length - urgent - late} focus, ${urgent} urgenze, ${late} in ritardo, in coda.`)
  const over = Object.entries(dropped).filter(([, n]) => n > 0)
  if (over.length > 0)
    console.log(
      `  lasciati fuori (sezione piena): ${over.map(([k, n]) => `${n} ${THINGS_TAGS[k as keyof typeof THINGS_TAGS]}`).join(', ')}`,
    )
  return true
}

/** Runs a collector showing only its last output line (counts), like sync:habits did. */
function quiet(label: string, cmd: string, cmdArgs: string[]): boolean {
  const r = spawnSync(cmd, cmdArgs, { cwd: LIFE, encoding: 'utf8' })
  const last = (t: string | null | undefined) => (t ?? '').trim().split('\n').filter(Boolean).at(-1)
  if (r.status === 0) {
    const out = last(r.stdout)
    // The collector's line may already start with the label ("tempo schermo: …").
    console.log(out?.toLowerCase().startsWith(label.toLowerCase()) ? out : `${label}${out ? `: ${out}` : ''}`)
    return true
  }
  console.error(
    `${label}: ${last(r.stderr) ?? (r.error ? String(r.error) : undefined) ?? last(r.stdout) ?? `uscito con ${r.status}`}`,
  )
  return false
}

/** GreenBooks with its figures hidden: prints only the Soldi / Patrimonio / Transazioni lines and the errors (moneyCli.ts). */
function greenbooks(): boolean {
  const r = spawnSync(join(LIFE, '_sync/greenbooks-sync.sh'), ['--live'], {
    cwd: LIFE,
    encoding: 'utf8',
    env: { ...process.env, IMPORT_HOLD: '1' },
  })
  for (const line of moneyOutput(r.stdout ?? '', r.stderr ?? '', r.status !== 0)) console.log(line)
  if (r.status !== 0) console.error(`greenbooks-sync.sh: uscito con ${r.status ?? r.signal ?? String(r.error)}`)
  return r.status === 0
}

const ACTIONS: Record<Step, () => boolean> = {
  pull: () => run(join(LIFE, '_sync/pull.sh'), [], { cwd: LIFE, env: { IMPORT_HOLD: '1' } }),
  soldi: greenbooks,
  engines: () =>
    run('python3', [join(LIFE, '_sync/engines-history.py')], { cwd: LIFE }) &&
    run(NODE, [...NODE_FLAGS, 'scripts/life-engines-link.ts', '--queue']),
  sites: () => run(NODE, [...NODE_FLAGS, 'scripts/sites-link.ts', '--queue']),
  things: thingsToOggi,
  ticks: () =>
    quiet('Spunte', 'python3', ['_sync/things-ticks.py']) &&
    run(NODE, [...NODE_FLAGS, 'scripts/life-ticks-link.ts', '--queue']),
  spesa: () => run(NODE, [...NODE_FLAGS, 'scripts/pantry-spesa.ts']),
  screen: () =>
    quiet('Tempo schermo', join(LIFE, '_sync/screentime.py'), []) &&
    run(NODE, [...NODE_FLAGS, 'scripts/life-screen-link.ts', '--changed', '--queue']),
  auto: () => {
    // Both collectors run even if one fails: the link takes whichever file is there.
    const sessions = quiet('Sessioni Notion', 'python3', ['_sync/notion-sessions.py', 'export'])
    const chats = quiet('Chat', 'python3', ['_sync/chats-reach.py', 'export'])
    return run(NODE, [...NODE_FLAGS, 'scripts/life-auto-link.ts', '--changed', '--queue']) && sessions && chats
  },
  check: () => run('python3', [join(LIFE, '_sync/things-check.py')], { cwd: LIFE }),
}

const failed: Step[] = []
for (const step of STEPS) {
  if (skip.has(step) || (only && !only.has(step))) continue
  console.log(`\n== ${step}`)
  let ok = false
  try {
    ok = ACTIONS[step]()
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
  }
  if (!ok) {
    failed.push(step)
    console.error(`${step}: non riuscito (gli altri passi continuano).`)
  }
}

console.log('\n== import')
if (noOpen) console.log('In coda: apri con npm run sync:open.')
else if (!run(NODE, [...NODE_FLAGS, 'scripts/import-open.ts'])) failed.push('import' as Step)
if (failed.length > 0) {
  console.error(`\nNon riusciti: ${failed.join(', ')}.`)
  process.exit(1)
}
