// Prints the Soldi transactions import link(s) (#/soldi/transazioni/import?d=…)
// for the single-transactions CSV that ~/life/_sync/money-transactions.py
// writes at every GreenBooks sync (MO20). Same flags and rules as
// scripts/life-money-balances-link.ts:
//
//   npm run sync:transazioni:link -- [transactions.csv] [--since YYYY-MM] [--changed] [--open | --queue]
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
// in the import queue instead (scripts/importQueue.ts): `npm run sync:open`
// then opens one page with everything queued. If a link is left unopened, a
// plain run (whole history) catches up.
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { isMonthKey } from '../src/projects/money/moneyCsv.ts'
import { changedTxMonths, parseTxCsv } from '../src/projects/money/txCsv.ts'
import { chunkTxPayloads, encodeTxLink } from '../src/projects/money/txLink.ts'
import { changedMonthsNote, chunksOrFail, emitParts, fail, linkArgs } from './linkCli.ts'

const args = linkArgs(join(homedir(), 'life/money/data/transactions.csv'), isMonthKey, 'YYYY-MM')
const result = parseTxCsv(readFileSync(args.file, 'utf8'))
if (!result.ok) fail(result.errors)
let since = args.since
let note: string | null = null
const snapshot = join(dirname(args.file), '.transactions.last-link.csv')
if (args.onlyChanged) {
  const before = existsSync(snapshot) ? parseTxCsv(readFileSync(snapshot, 'utf8')) : null
  const changed = changedTxMonths(before?.ok ? before.lines : [], result.lines)
  if (changed.length === 0) {
    console.log('Transazioni: nessun mese cambiato, niente da importare.')
    process.exit(0)
  }
  note = changedMonthsNote(changed)
  if (!since || changed[0]! > since) since = changed[0]
}
const chunks = await chunksOrFail(() => chunkTxPayloads(result.lines, since ? { since } : {}))
const parts = chunks.map((c) => ({
  param: c.param,
  from: c.payload.from,
  to: c.payload.to,
  url: () => encodeTxLink(c.payload),
}))
await emitParts('Transazioni', 'transactions', parts, args, note)
if (args.onlyChanged) copyFileSync(args.file, snapshot)
