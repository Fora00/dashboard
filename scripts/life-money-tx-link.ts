// Prints the Soldi transactions import link(s) (#/soldi/transazioni/import?d=…)
// for the single-transactions CSV that ~/life/_sync/money-transactions.py
// writes at every GreenBooks sync (MO20). Same flags and rules as
// scripts/life-money-balances-link.ts:
//
//   npm run life:money-tx-link -- [transactions.csv] [--since YYYY-MM] [--changed] [--open | --queue]
//
// Default CSV: ~/life/money/data/transactions.csv. Default range: the whole
// history (one link when it fits, else whole months packed into several
// links, oldest first). --since sends only the months from YYYY-MM on. Each
// link replaces exactly the months it covers on the dashboard, after a
// preview and an explicit tap. Exit 1 with one error per line if the CSV is
// invalid. Prints only links and counts, never figures, titles or notes.
//
// --changed compares the CSV with the copy saved by the last --changed run
// (`.transactions.last-link.csv` next to it) and sends only from the first
// changed month, or prints "nessun mese cambiato" and no link; the copy is
// saved after the links are made. --open opens each link in Chrome (the owner
// checks the preview and taps Importa). --queue (IM1) puts each link's `d`
// in the import queue instead (scripts/importQueue.ts): `npm run import:open`
// then opens one page with everything queued. If a link is left unopened, a
// plain run (whole history) catches up.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { isMonthKey } from '../src/projects/money/moneyCsv.ts'
import { changedTxMonths, parseTxCsv } from '../src/projects/money/txCsv.ts'
import { chunkTxPayloads, encodeTxLink } from '../src/projects/money/txLink.ts'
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
  join(homedir(), 'life/money/data/transactions.csv')

const result = parseTxCsv(readFileSync(file, 'utf8'))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
let changedNote: string | null = null
const snapshot = join(dirname(file), '.transactions.last-link.csv')
if (onlyChanged) {
  const before = existsSync(snapshot) ? parseTxCsv(readFileSync(snapshot, 'utf8')) : null
  const changed = changedTxMonths(before?.ok ? before.lines : [], result.lines)
  if (changed.length === 0) {
    console.log('Transazioni: nessun mese cambiato, niente da importare.')
    process.exit(0)
  }
  changedNote = `${changed.length} ${changed.length === 1 ? 'mese cambiato' : 'mesi cambiati'} (da ${changed[0]})`
  if (!queue) console.log(`Transazioni: ${changedNote}.`)
  if (!since || changed[0]! > since) since = changed[0]
}
let chunks
try {
  chunks = await chunkTxPayloads(result.lines, since ? { since } : {})
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
}
if (queue) {
  for (const c of chunks) queuePart('transactions', c.param)
  const n = chunks.length > 1 ? ` (${chunks.length} parti)` : ''
  console.log(`Transazioni: ${changedNote ? `${changedNote}, ` : ''}in coda${n} (npm run import:open).`)
} else
  for (const [i, c] of chunks.entries()) {
    if (chunks.length > 1) console.log(`# ${i + 1}/${chunks.length}: ${c.payload.from} → ${c.payload.to}`)
    const url = await encodeTxLink(c.payload)
    if (open) {
      execFileSync('open', ['-a', 'Google Chrome', url])
      console.log(`aperto in Chrome: ${c.payload.from} → ${c.payload.to}`)
    } else console.log(url)
  }
if (onlyChanged) copyFileSync(file, snapshot)
