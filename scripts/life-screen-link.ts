// Prints the measured screen time import link(s) (#/import?screen=…) for the
// file ~/life/_sync/screentime.py writes at every sync (the contract:
// src/projects/life/model/screenDays.ts).
//
//   npm run life:screen-link -- [dashboard.json] [--since YYYY-MM-DD] [--changed] [--open | --queue]
//
// Default file: ~/life/_sync/screentime/dashboard.json. Default range: every
// day in the file, split into several links (whole days, oldest first) when
// one would be too long. --since sends only the days from that date on. Each
// link upserts the days it carries on the dashboard, after a preview and an
// explicit tap; days it does not carry are never deleted. Exit 1 with one
// error per line if the file is invalid. Prints only links and counts, never
// figures.
//
// --changed compares with the copy saved by the last --changed run
// (`.dashboard.last-link.json` next to the file) and sends only the days that
// changed, plus today and yesterday (the iPhone data arrives late); prints
// "nessun giorno cambiato" and no link when there is nothing to send. The copy
// is saved after the links are made. --open opens each link in Chrome; --queue
// puts each part in the import queue (scripts/importQueue.ts) for
// `npm run import:open`.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { dayKey } from '../src/lib/dates.ts'
import { buildHubLink } from '../src/projects/import/hubLink.ts'
import {
  changedScreenDays,
  chunkScreenDays,
  isScreenDay,
  parseScreenFileJson,
} from '../src/projects/life/model/screenDays.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const onlyChanged = args.includes('--changed')
const open = args.includes('--open')
const queue = args.includes('--queue')
const sinceAt = args.indexOf('--since')
const since = sinceAt >= 0 ? args[sinceAt + 1] : undefined
if (sinceAt >= 0 && !isScreenDay(since)) {
  console.error('--since needs a day: --since YYYY-MM-DD')
  process.exit(1)
}
const file =
  args.find((a, i) => !a.startsWith('--') && (sinceAt < 0 || i !== sinceAt + 1)) ??
  join(homedir(), 'life/_sync/screentime/dashboard.json')

const result = parseScreenFileJson(readFileSync(file, 'utf8'))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
let days = result.days.filter((d) => !since || d.date >= since)
const snapshot = join(dirname(file), '.dashboard.last-link.json')
if (onlyChanged) {
  const before = existsSync(snapshot) ? parseScreenFileJson(readFileSync(snapshot, 'utf8')) : null
  const changed = new Set(changedScreenDays(before?.ok ? before.days : [], days, dayKey(new Date())))
  days = days.filter((d) => changed.has(d.date))
}
if (days.length === 0) {
  console.log('Tempo schermo: nessun giorno cambiato, niente da importare.')
  if (onlyChanged) copyFileSync(file, snapshot)
  process.exit(0)
}
let chunks
try {
  chunks = await chunkScreenDays(days)
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
}
const what = `${days.length} ${days.length === 1 ? 'giorno' : 'giorni'}`
if (queue) {
  for (const c of chunks) queuePart('screen', c.param)
  const n = chunks.length > 1 ? ` (${chunks.length} parti)` : ''
  console.log(`Tempo schermo: ${what}, in coda${n} (npm run import:open).`)
} else
  for (const [i, c] of chunks.entries()) {
    if (chunks.length > 1)
      console.log(`# ${i + 1}/${chunks.length}: ${c.days[0]!.date} → ${c.days[c.days.length - 1]!.date}`)
    const url = buildHubLink([{ kind: 'screen', d: c.param }])
    if (open) {
      execFileSync('open', ['-a', 'Google Chrome', url])
      console.log(`aperto in Chrome: ${c.days[0]!.date} → ${c.days[c.days.length - 1]!.date}`)
    } else console.log(url)
  }
if (onlyChanged) copyFileSync(file, snapshot)
