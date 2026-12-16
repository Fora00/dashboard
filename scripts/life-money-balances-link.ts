// Prints the Soldi Patrimonio import link(s) (#/soldi/patrimonio/import?d=…)
// for the month-end account balances CSV that ~/life/_sync/money-balances.py
// writes at every GreenBooks sync (MO17). Same flags and rules as
// scripts/life-money-link.ts:
//
//   npm run sync:patrimonio:link -- [account-balances.csv] [--since YYYY-MM] [--changed] [--open | --queue]
//
// Default CSV: ~/life/money/data/account-balances.csv. Default range: the
// whole history (one link; whole years are split into several links, oldest
// first, only when it would not fit). --since sends only the months from
// YYYY-MM on. Each link replaces exactly the months it covers on the
// dashboard, after a preview and an explicit tap. Exit 1 with one error per
// line if the CSV is invalid. Prints only links and counts, never figures.
//
// --changed compares the CSV with the copy saved by the last --changed run
// (`.account-balances.last-link.csv` next to it) and sends only from the first
// changed month, or prints "nessun mese cambiato" and no link; the copy is
// saved after the links are made. --open opens each link in Chrome (the owner
// checks the preview and taps Importa). --queue (IM1) puts each link's `d`
// in the import queue instead (scripts/importQueue.ts): `npm run sync:open`
// then opens one page with everything queued. If a link is left unopened, a plain
// run (whole history) catches up.
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { changedBalanceMonths, parseBalancesCsv } from '../src/projects/money/balancesCsv.ts'
import { chunkBalancesPayloads, encodeBalancesLink } from '../src/projects/money/balancesLink.ts'
import { isMonthKey } from '../src/projects/money/moneyCsv.ts'
import { changedMonthsNote, chunksOrFail, emitParts, fail, linkArgs } from './linkCli.ts'

const args = linkArgs(join(homedir(), 'life/money/data/account-balances.csv'), isMonthKey, 'YYYY-MM')
const result = parseBalancesCsv(readFileSync(args.file, 'utf8'))
if (!result.ok) fail(result.errors)
let since = args.since
let note: string | null = null
const snapshot = join(dirname(args.file), '.account-balances.last-link.csv')
if (args.onlyChanged) {
  const before = existsSync(snapshot) ? parseBalancesCsv(readFileSync(snapshot, 'utf8')) : null
  const changed = changedBalanceMonths(before?.ok ? before.lines : [], result.lines)
  if (changed.length === 0) {
    console.log('Patrimonio: nessun mese cambiato, niente da importare.')
    process.exit(0)
  }
  note = changedMonthsNote(changed)
  if (!since || changed[0]! > since) since = changed[0]
}
const chunks = await chunksOrFail(() => chunkBalancesPayloads(result.lines, since ? { since } : {}))
const parts = chunks.map((c) => ({
  param: c.param,
  from: c.payload.from,
  to: c.payload.to,
  url: () => encodeBalancesLink(c.payload),
}))
await emitParts('Patrimonio', 'balances', parts, args, note)
if (args.onlyChanged) copyFileSync(args.file, snapshot)
