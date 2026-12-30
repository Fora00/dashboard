// Prints the "Oggi" link (#/life/oggi?d=…): 0-3 focus lines plus, when their
// snapshot exists, (opt-in, --chores) the household chores, so one Save on the
// page updates them together. Used by /oggi. Streaks is retired (2026-11-18).
//
//   npm run sync:oggi:link -- <YYYY-MM-DD> "line 1" "line 2" ...  [--chores] [--queue]
//
// Chores
// (only with --chores; the section is switched off for now):
// ~/life/_sync/chores/snapshot.json (chores-sync.py; each chore gets the
// snapshot's asOf). A missing file is skipped. Exit 1 with one error per line
// if the input is invalid — nothing to open.
//
// --queue (IM3) puts the link's `d` in the import queue instead of printing
// the link (scripts/importQueue.ts): `npm run sync:open` then opens one
// page (#/import) with everything queued. Prints one line with counts only,
// never the lines themselves. The queue keeps one link per day: queueing a day
// again replaces that day's link, the other days stay. Saving still appends to
// the day's lines.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DAY_FOCUS_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { encodeDayFocusLink, parseDayFocusJson } from '../src/projects/life/model/index.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const flags = args.filter((a) => a.startsWith('--'))
const [day, ...lines] = args.filter((a) => !a.startsWith('--'))
const read = (file: string): string | null => (existsSync(file) ? readFileSync(file, 'utf8') : null)

const payload: Record<string, unknown> = { day, lines }
const choresRaw = flags.includes('--chores') ? read(join(homedir(), 'life/_sync/chores/snapshot.json')) : null
if (choresRaw) {
  const { asOf, chores } = JSON.parse(choresRaw) as {
    asOf: string
    chores: Record<string, unknown>[]
  }
  payload.chores = chores.map((c) => ({ ...c, asOf }))
}

const result = parseDayFocusJson(JSON.stringify(payload))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const link = encodeDayFocusLink(result.plan)
if (flags.includes('--queue')) {
  const d = link.slice(link.indexOf('?d=') + 3)
  if (d.length > DAY_FOCUS_LINK_MAX_PARAM) {
    console.error(`Too large for a link (${d.length} characters, max ${DAY_FOCUS_LINK_MAX_PARAM})`)
    process.exit(1)
  }
  queuePart('oggi', d, undefined, result.plan.day)
  const n = result.plan.lines.length
  const chores = result.plan.chores ? `, ${result.plan.chores.length} faccende` : ''
  console.log(`Oggi: ${n} ${n === 1 ? 'riga' : 'righe'}${chores}, in coda (npm run sync:open).`)
} else console.log(link)
