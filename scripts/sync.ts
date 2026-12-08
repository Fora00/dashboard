// Mac → dashboard in one command, no Claude needed: everything the slash
// commands gather mechanically goes into the import queue, then ONE Chrome
// tab (#/import) previews it all and one tap on Importa writes it.
//
//   npm run sync                 every step, then opens the import page
//   npm run sync -- --no-open    queue only (open later with npm run import:open)
//   npm run sync -- --skip pull,sites   leave steps out (names below)
//
// Steps, in order; a failed step is reported and never blocks the others:
//   pull     ~/life/_sync/pull.sh with IMPORT_HOLD=1: Readwise, Reader,
//            Calendar, Notion (refresh ~/life only). Its GreenBooks line is
//            cut short by pull.sh's `| head -1`, hence the next step
//   soldi    ~/life/_sync/greenbooks-sync.sh --live with IMPORT_HOLD=1: the
//            CSVs, then Soldi + Patrimonio queued only when they changed.
//            Its output (per-account sums) is hidden: only the queue lines show
//   engines  ~/life/_sync/engines-history.py, then life:engines-link --queue
//   sites    sites:link --queue (GitHub Pages repos via gh)
//   things   open Things to-dos tagged 🚨 / 🎯 / 🐌 → today's Oggi lines
//            (Urgenze / focus / In ritardo; lines already there are skipped
//            on Importa). Read-only on Things.
//   check    ~/life/_sync/things-check.py: Things health in one line (dead
//            aliases, past deadlines, to-dos stuck 7+ days, to-dos left in
//            completed projects), counts only. Read-only.
// Picking the focus, the week plan and the habits plan stay with /oggi,
// /settimana and Claude. Prints only step names and counts, never titles
// or figures.
import { execFileSync, spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DAY_FOCUS_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { encodeDayFocusLink, parseDayFocusJson } from '../src/projects/life/model/index.ts'
import { queuePart } from './importQueue.ts'
import { oggiLines, parseTagged, THINGS_TAGS } from './syncThings.ts'

const STEPS = ['pull', 'soldi', 'engines', 'sites', 'things', 'check'] as const
type Step = (typeof STEPS)[number]

const args = process.argv.slice(2)
const noOpen = args.includes('--no-open')
const skipArg = args.find((a) => a.startsWith('--skip'))
const skipList = skipArg?.includes('=') ? skipArg.split('=')[1] : skipArg ? args[args.indexOf(skipArg) + 1] : ''
const skip = new Set((skipList ?? '').split(',').filter(Boolean))
for (const s of skip)
  if (!STEPS.includes(s as Step)) {
    console.error(`Passo sconosciuto: ${s} (passi: ${STEPS.join(', ')})`)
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
  queuePart('oggi', d)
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

/** GreenBooks with its figures hidden: prints only the Soldi/Patrimonio queue lines and failures. */
function greenbooks(): boolean {
  const r = spawnSync(join(LIFE, '_sync/greenbooks-sync.sh'), ['--live'], {
    cwd: LIFE,
    encoding: 'utf8',
    env: { ...process.env, IMPORT_HOLD: '1' },
  })
  const keep = /^(Soldi|Patrimonio):|failed/
  for (const line of `${r.stdout ?? ''}\n${r.stderr ?? ''}`.split('\n')) if (keep.test(line)) console.log(line)
  if (r.status !== 0) console.error(`greenbooks-sync.sh: uscito con ${r.status ?? r.signal}`)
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
  check: () => run('python3', [join(LIFE, '_sync/things-check.py')], { cwd: LIFE }),
}

const failed: Step[] = []
for (const step of STEPS) {
  if (skip.has(step)) continue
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
if (noOpen) console.log('In coda: apri con npm run import:open.')
else if (!run(NODE, [...NODE_FLAGS, 'scripts/import-open.ts'])) failed.push('import' as Step)
if (failed.length > 0) {
  console.error(`\nNon riusciti: ${failed.join(', ')}.`)
  process.exit(1)
}
