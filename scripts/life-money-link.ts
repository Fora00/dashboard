// Prints the Soldi import link(s) (#/soldi/import?d=…) for the monthly totals
// CSV that ~/life/_sync/money-totals.py writes at every GreenBooks sync.
//
//   npm run life:money-link -- [monthly-totals.csv] [--since YYYY-MM] [--changed] [--open | --queue]
//
// Default CSV: ~/life/money/data/monthly-totals.csv. Default range: the whole
// history (it compresses to one link; years are split into several links,
// oldest first, only when it would not fit). --since sends only the months
// from YYYY-MM on. Each link replaces exactly the months it covers on the
// dashboard, after a preview and an explicit tap. Exit 1 with one error per
// line if the CSV is invalid. Prints only links, never figures.
//
// MO16, for the GreenBooks sync in ~/life: --changed compares the CSV with the
// copy saved by the last --changed run (`.monthly-totals.last-link.csv` next to
// it) and sends only from the first changed month, or prints "nessun mese
// cambiato" and no link; the copy is saved after the links are made. --open
// opens each link in Chrome (the owner checks the preview and taps Importa).
// --queue (IM1) puts each link's `d` in the import queue instead
// (scripts/importQueue.ts): `npm run import:open` then opens one page with
// everything queued. If a link is left unopened, a plain run (whole history) catches up.
//
// 12/12/2026: every row also carries its macro and uber, from the map in
// ~/life (category-macros.tsv and category-groups.tsv next to the CSV; the map
// never enters the repo). With --changed, a change in the map sends the whole
// history (its copy is saved as `.money-groups.last-link.tsv`).
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { changedMonths } from '../src/projects/money/moneyChanged.ts'
import { isMonthKey, parseMoneyCsv } from '../src/projects/money/moneyCsv.ts'
import { chunkPayloads, encodeMoneyLink } from '../src/projects/money/moneyLink.ts'
import { parseGroupMap, withGroups } from '../src/projects/money/moneyGroups.ts'
import { writeFileSync } from 'node:fs'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const onlyChanged = args.includes('--changed')
const open = args.includes('--open')
const queue = args.includes('--queue')
const sinceAt = args.indexOf('--since')
let since = sinceAt >= 0 ? args[sinceAt + 1] : undefined
if (sinceAt >= 0 && !isMonthKey(since)) {
  console.error('--since needs a month: --since YYYY-MM')
  process.exit(1)
}
const file =
  args.find((a, i) => !a.startsWith('--') && (sinceAt < 0 || i !== sinceAt + 1)) ??
  join(homedir(), 'life/money/data/monthly-totals.csv')

const result = parseMoneyCsv(readFileSync(file, 'utf8'))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const macrosFile = join(dirname(file), 'category-macros.tsv')
const ubersFile = join(dirname(file), 'category-groups.tsv')
if (!existsSync(macrosFile) || !existsSync(ubersFile)) {
  console.error(`Missing ${macrosFile} or ${ubersFile} (the category map)`)
  process.exit(1)
}
const groupsText = readFileSync(macrosFile, 'utf8') + '\n\u0000\n' + readFileSync(ubersFile, 'utf8')
const groups = parseGroupMap(readFileSync(macrosFile, 'utf8'), readFileSync(ubersFile, 'utf8'))
if (!groups.ok) {
  console.error(groups.errors.join('\n'))
  process.exit(1)
}
const lines = withGroups(result.lines, groups.map)
let changedNote: string | null = null
const snapshot = join(dirname(file), '.monthly-totals.last-link.csv')
const groupsSnapshot = join(dirname(file), '.money-groups.last-link.tsv')
if (onlyChanged) {
  const before = existsSync(snapshot) ? parseMoneyCsv(readFileSync(snapshot, 'utf8')) : null
  const mapChanged = !existsSync(groupsSnapshot) || readFileSync(groupsSnapshot, 'utf8') !== groupsText
  const changed = mapChanged
    ? [...new Set(lines.map((l) => l.month))].sort()
    : changedMonths(before?.ok ? withGroups(before.lines, groups.map) : [], lines)
  if (changed.length === 0) {
    console.log('Soldi: nessun mese cambiato, niente da importare.')
    process.exit(0)
  }
  changedNote = mapChanged
    ? 'mappa delle categorie cambiata, tutto lo storico'
    : `${changed.length} ${changed.length === 1 ? 'mese cambiato' : 'mesi cambiati'} (da ${changed[0]})`
  if (!queue) console.log(`Soldi: ${changedNote}.`)
  if (!since || changed[0]! > since) since = changed[0]
}
let chunks
try {
  chunks = await chunkPayloads(lines, since ? { since } : {})
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
}
if (queue) {
  for (const c of chunks) queuePart('money', c.param)
  const n = chunks.length > 1 ? ` (${chunks.length} parti)` : ''
  console.log(`Soldi: ${changedNote ? `${changedNote}, ` : ''}in coda${n} (npm run import:open).`)
} else
  for (const [i, c] of chunks.entries()) {
    if (chunks.length > 1) console.log(`# ${i + 1}/${chunks.length}: ${c.payload.from} → ${c.payload.to}`)
    const url = await encodeMoneyLink(c.payload)
    if (open) {
      execFileSync('open', ['-a', 'Google Chrome', url])
      console.log(`aperto in Chrome: ${c.payload.from} → ${c.payload.to}`)
    } else console.log(url)
  }
if (onlyChanged) {
  copyFileSync(file, snapshot)
  writeFileSync(groupsSnapshot, groupsText)
}
