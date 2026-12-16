// Prints the measured screen time import link(s) (#/import?screen=…) for the
// file ~/life/_sync/screentime.py writes at every sync (the contract:
// src/projects/life/model/screenDays.ts).
//
//   npm run sync:screen:link -- [dashboard.json] [--since YYYY-MM-DD] [--changed] [--open | --queue]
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
// `npm run sync:open`.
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
import { chunksOrFail, emitParts, fail, linkArgs } from './linkCli.ts'

const args = linkArgs(join(homedir(), 'life/_sync/screentime/dashboard.json'), isScreenDay, 'YYYY-MM-DD')
const result = parseScreenFileJson(readFileSync(args.file, 'utf8'))
if (!result.ok) fail(result.errors)
let days = result.days.filter((d) => !args.since || d.date >= args.since)
const snapshot = join(dirname(args.file), '.dashboard.last-link.json')
if (args.onlyChanged) {
  const before = existsSync(snapshot) ? parseScreenFileJson(readFileSync(snapshot, 'utf8')) : null
  const changed = new Set(changedScreenDays(before?.ok ? before.days : [], days, dayKey(new Date())))
  days = days.filter((d) => changed.has(d.date))
}
if (days.length === 0) {
  console.log('Tempo schermo: nessun giorno cambiato, niente da importare.')
  if (args.onlyChanged) copyFileSync(args.file, snapshot)
  process.exit(0)
}
const chunks = await chunksOrFail(() => chunkScreenDays(days))
const what = `${days.length} ${days.length === 1 ? 'giorno' : 'giorni'}`
const parts = chunks.map((c) => ({
  param: c.param,
  from: c.days[0]!.date,
  to: c.days[c.days.length - 1]!.date,
  url: () => buildHubLink([{ kind: 'screen', d: c.param }]),
}))
// The day count is the queue line's note only (a plain run prints just the links).
await emitParts('Tempo schermo', 'screen', parts, args, args.queue ? what : null)
if (args.onlyChanged) copyFileSync(args.file, snapshot)
