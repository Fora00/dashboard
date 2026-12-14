// Opens the import hub (#/import?…) with everything the link scripts queued
// (IM1), so one Chrome tab previews it all and one Importa writes it:
//
//   npm run import:open -- [--print]
//
// Queue with: npm run life:oggi-link -- <day> "…" --queue, npm run life:link
// -- <week.json> --queue, npm run life:engines-link -- --queue, npm run life:habits-link -- --queue, npm run
// sites:link -- --queue, npm run life:money-link -- --changed --queue, npm run
// life:money-balances-link -- --changed --queue, npm run life:money-tx-link -- --changed --queue, npm run life:screen-link -- --changed --queue, npm run life:auto-link -- --changed --queue (see scripts/importQueue.ts). Opens the link in Chrome, then clears the
// parts it sent (only after the open succeeded). --print prints the link
// instead of opening it, and still clears. Empty queue: "Niente in coda".
// Prints only kinds and counts, never figures, repo names or personal text.
import { execFileSync } from 'node:child_process'
import { buildHubLink, HUB_KINDS, type HubKindId } from '../src/projects/import/hubLink.ts'
import { clearQueue, readQueue } from './importQueue.ts'

const print = process.argv.slice(2).includes('--print')

const LABEL: Record<HubKindId, string> = {
  oggi: 'Oggi',
  week: 'Settimana',
  engines: 'Engine (storico)',
  habits: 'Abitudini',
  'habit-history': 'Storico abitudini',
  sites: 'Siti',
  money: 'Soldi',
  balances: 'Patrimonio',
  transactions: 'Transazioni',
  screen: 'Tempo schermo',
  'auto-days': 'Abitudini automatiche',
}

const { parts, files, skipped } = readQueue()
if (skipped > 0)
  console.error(`${skipped} ${skipped === 1 ? 'file in coda illeggibile' : 'file in coda illeggibili'}, saltati.`)
if (parts.length === 0) {
  console.log('Niente in coda.')
  if (files.length > 0) clearQueue(undefined, files)
  process.exit(0)
}

const url = buildHubLink(parts)
const summary = HUB_KINDS.map((k) => {
  const n = parts.filter((p) => p.kind === k.id).length
  return n === 0 ? null : n === 1 ? LABEL[k.id] : `${LABEL[k.id]} (${n} parti)`
})
  .filter(Boolean)
  .join(', ')

if (print) console.log(url)
else {
  try {
    execFileSync('open', ['-a', 'Google Chrome', url])
  } catch (err) {
    console.error(`Chrome non si è aperto, la coda resta: ${err instanceof Error ? err.message : String(err)}`)
    process.exit(1)
  }
  console.log(`aperto in Chrome: ${summary}.`)
}
if (print) console.error(`In coda: ${summary}.`)
clearQueue(undefined, files)
