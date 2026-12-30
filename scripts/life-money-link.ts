// Prints the Soldi import link(s) (#/soldi/import?d=…) for the monthly totals
// CSV that ~/life/_sync/money-totals.py writes at every GreenBooks sync.
//
//   npm run sync:soldi:link -- [monthly-totals.csv] [--since YYYY-MM] [--until YYYY-MM] [--changed] [--open | --queue]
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
// (scripts/importQueue.ts): `npm run sync:open` then opens one page with
// everything queued. If a link is left unopened, a plain run (whole history) catches up.
//
// 12/12/2026: every row also carries its macro and uber, from the map in
// ~/life (category-macros.tsv and category-groups.tsv next to the CSV; the map
// never enters the repo). With --changed, a change in the map sends the whole
// history (its copy is saved as `.money-groups.last-link.tsv`).
// RV12: when the CSV ends earlier than the last link's copy, the link also covers the months gone and the import
// empties them, but only when the file is clearly whole (goneMonths.ts); otherwise nothing is sent and the error
// says so. --until YYYY-MM = "the file is right, empty everything after its last month up to there".
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { changedMonths } from '../src/projects/money/moneyChanged.ts'
import { isMonthKey, parseMoneyCsv } from '../src/projects/money/moneyCsv.ts'
import { parseEmojiMap, parseGroupMap, withEmojis, withGroups } from '../src/projects/money/moneyGroups.ts'
import { chunkPayloads, encodeMoneyLink } from '../src/projects/money/moneyLink.ts'
import { changedMonthsNote, chunksOrFail, emitParts, linkArgs } from './linkCli.ts'
import { MONEY_LABELS, emptyUntil, failMoney, readWholeCsv } from './moneyCli.ts'

const args = linkArgs(join(homedir(), 'life/money/data/monthly-totals.csv'), isMonthKey, 'YYYY-MM', ['--until'])
const label = MONEY_LABELS.totals
const result = parseMoneyCsv(readWholeCsv(label, args.file))
if (!result.ok) failMoney(label, result.errors)
const macrosFile = join(dirname(args.file), 'category-macros.tsv')
const ubersFile = join(dirname(args.file), 'category-groups.tsv')
if (!existsSync(macrosFile) || !existsSync(ubersFile))
  failMoney(label, [`Missing ${macrosFile} or ${ubersFile} (the category map)`])
// 19/12/2026: the GreenBooks emoji of each category, from category-emoji.tsv (optional).
const emojiFile = join(dirname(args.file), 'category-emoji.tsv')
const emojiText = existsSync(emojiFile) ? readFileSync(emojiFile, 'utf8') : ''
const groupsText = [readFileSync(macrosFile, 'utf8'), readFileSync(ubersFile, 'utf8'), emojiText].join('\n\u0000\n')
const groups = parseGroupMap(readFileSync(macrosFile, 'utf8'), readFileSync(ubersFile, 'utf8'))
if (!groups.ok) failMoney(label, groups.errors)
const lines = withEmojis(withGroups(result.lines, groups.map), parseEmojiMap(emojiText))
let since = args.since
let note: string | null = null
const snapshot = join(dirname(args.file), '.monthly-totals.last-link.csv')
const groupsSnapshot = join(dirname(args.file), '.money-groups.last-link.tsv')
const before = existsSync(snapshot) ? parseMoneyCsv(readFileSync(snapshot, 'utf8')) : null
const until = emptyUntil(
  label,
  args.valueOf('--until'),
  before?.ok ? before.lines.map((l) => l.month) : null,
  result.lines.map((l) => l.month),
)
if (args.onlyChanged) {
  const mapChanged = !existsSync(groupsSnapshot) || readFileSync(groupsSnapshot, 'utf8') !== groupsText
  const changed = mapChanged
    ? [...new Set(lines.map((l) => l.month))].sort()
    : changedMonths(before?.ok ? withEmojis(withGroups(before.lines, groups.map), parseEmojiMap(emojiText)) : [], lines)
  if (changed.length === 0) {
    console.log('Soldi: nessun mese cambiato, niente da importare.')
    process.exit(0)
  }
  note = mapChanged ? 'mappa o emoji delle categorie cambiate, tutto lo storico' : changedMonthsNote(changed)
  if (!since || changed[0]! > since) since = changed[0]
}
const chunks = await chunksOrFail(
  () => chunkPayloads(lines, { since, until }),
  (e) => failMoney(label, e),
)
const parts = chunks.map((c) => ({
  param: c.param,
  from: c.payload.from,
  to: c.payload.to,
  url: () => encodeMoneyLink(c.payload),
}))
await emitParts(label, 'money', parts, args, note)
if (args.onlyChanged) {
  copyFileSync(args.file, snapshot)
  writeFileSync(groupsSnapshot, groupsText)
}
