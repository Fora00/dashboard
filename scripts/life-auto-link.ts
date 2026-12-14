// Prints the automatic-habits import link(s) (#/import?auto-days=…, HB-AUTO2)
// for the two per-day count files made on the Mac (the contracts:
// src/projects/life/model/autoDays.ts):
//
//   npm run life:auto-link -- [--sessions FILE] [--reach FILE] [--since YYYY-MM-DD] [--changed] [--open | --queue]
//
// Defaults: ~/life/_sync/notion-sessions/dashboard.json (sessions done in
// Notion, per day and sport) and ~/life/_sync/chats-reach/dashboard.json
// (people reached in 1:1 chats per day). A missing file is skipped with one
// line; an invalid one stops with its errors (exit 1). Both are merged by day
// into one link (split into parts when too long, whole days, oldest first);
// the hub upserts each day merged per key, never deletes. --since sends only
// the days from that date on. Prints only links and counts, never names.
//
// --changed compares each file with the copy saved by its last --changed run
// (`.<name>.last-link.json` next to it: `.dashboard.last-link.json` for the defaults) and sends only the days that
// changed, plus today and yesterday (today still grows; a session or a chat
// may arrive late). A day that had sessions in the copy and has none now is
// sent as 0. "nessun giorno cambiato" and no link when there is nothing to
// send. The copies are saved after the links are made. --open opens each link
// in Chrome; --queue puts each part in the import queue (scripts/importQueue.ts)
// for `npm run import:open`.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { dayKey } from '../src/lib/dates.ts'
import { buildHubLink } from '../src/projects/import/hubLink.ts'
import {
  autoDaysTotals,
  changedAutoDays,
  chunkAutoDays,
  isAutoDay,
  mergeAutoDays,
  parseAutoFileJson,
  type AutoFileDay,
  type AutoSource,
} from '../src/projects/life/model/autoDays.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const onlyChanged = args.includes('--changed')
const open = args.includes('--open')
const queue = args.includes('--queue')
const valueOf = (flag: string): string | undefined => {
  const i = args.indexOf(flag)
  return i >= 0 ? args[i + 1] : undefined
}
const since = valueOf('--since')
if (args.includes('--since') && !isAutoDay(since)) {
  console.error('--since needs a day: --since YYYY-MM-DD')
  process.exit(1)
}
const files: { kind: AutoSource; file: string; label: string }[] = [
  {
    kind: 'sessions',
    file: valueOf('--sessions') ?? join(homedir(), 'life/_sync/notion-sessions/dashboard.json'),
    label: 'Sessioni Notion',
  },
  {
    kind: 'reach',
    file: valueOf('--reach') ?? join(homedir(), 'life/_sync/chats-reach/dashboard.json'),
    label: 'Chat',
  },
]

const today = dayKey(new Date())
const lists: AutoFileDay[][] = []
const snapshots: { file: string; snapshot: string }[] = []
for (const { kind, file, label } of files) {
  if (!existsSync(file)) {
    console.log(`${label}: file non trovato, saltato.`)
    continue
  }
  const result = parseAutoFileJson(readFileSync(file, 'utf8'))
  if (!result.ok || result.kind !== kind) {
    console.error(`${label}: ${result.ok ? `kind "${result.kind}", serve "${kind}"` : result.errors.join('\n')}`)
    process.exit(1)
  }
  let days = result.days
  // `.dashboard.last-link.json` for the default files (one per folder), named after the file otherwise.
  const snapshot = join(dirname(file), `.${basename(file, '.json')}.last-link.json`)
  if (onlyChanged) {
    const before = existsSync(snapshot) ? parseAutoFileJson(readFileSync(snapshot, 'utf8')) : null
    days = changedAutoDays(kind, before?.ok && before.kind === kind ? before.days : [], days, today)
  }
  if (since) days = days.filter((d) => d.date >= since)
  lists.push(days)
  snapshots.push({ file, snapshot })
}

const saveSnapshots = () => {
  if (onlyChanged) for (const s of snapshots) copyFileSync(s.file, s.snapshot)
}
const days = mergeAutoDays(...lists)
if (days.length === 0) {
  console.log('Abitudini automatiche: nessun giorno cambiato, niente da importare.')
  saveSnapshots()
  process.exit(0)
}
let chunks
try {
  chunks = await chunkAutoDays(days)
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
}
const t = autoDaysTotals(days)
const what = [
  `${days.length} ${days.length === 1 ? 'giorno' : 'giorni'}`,
  t.sessionDays ? `sessioni: ${t.sessionDays} gg (arrampicata ${t.climb}, corsa ${t.run})` : '',
  t.reachDays ? `chat: ${t.reachDays} gg (${t.reach} persone)` : '',
]
  .filter(Boolean)
  .join(', ')
if (queue) {
  for (const c of chunks) queuePart('auto-days', c.param)
  const n = chunks.length > 1 ? ` (${chunks.length} parti)` : ''
  console.log(`Abitudini automatiche: ${what}, in coda${n} (npm run import:open).`)
} else {
  console.log(`Abitudini automatiche: ${what}.`)
  for (const [i, c] of chunks.entries()) {
    if (chunks.length > 1)
      console.log(`# ${i + 1}/${chunks.length}: ${c.days[0]!.date} → ${c.days[c.days.length - 1]!.date}`)
    const url = buildHubLink([{ kind: 'auto-days', d: c.param }])
    if (open) {
      execFileSync('open', ['-a', 'Google Chrome', url])
      console.log(`aperto in Chrome: ${c.days[0]!.date} → ${c.days[c.days.length - 1]!.date}`)
    } else console.log(url)
  }
}
saveSnapshots()
