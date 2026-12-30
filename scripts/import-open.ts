// Opens the import hub (#/import?…) with everything the link scripts queued
// (IM1), so one Chrome tab previews it all and one Importa writes it:
//
//   npm run sync:open -- [--print] [--again]
//
// Queue with: npm run sync:oggi:link -- <day> "…" --queue, npm run sync:week:link
// -- <week.json> --queue, npm run sync:engines:link -- --queue, npm run sync:habits-plan:link -- --queue, npm run
// sync:sites:link -- --queue, npm run sync:soldi:link -- --changed --queue, npm run
// sync:patrimonio:link -- --changed --queue, npm run sync:transazioni:link -- --changed --queue, npm run sync:screen:link -- --changed --queue, npm run sync:auto:link -- --changed --queue (see scripts/importQueue.ts). Opens the link in Chrome, then sets
// aside the parts it sent (only after the open succeeded). --print prints the link
// instead of opening it, and still sets them aside. --again puts the last batch back first:
// for a page closed before Importa, or an import that failed (importing twice changes nothing).
// Empty queue: "Niente in coda".
// Prints only kinds and counts, never figures, repo names or personal text.
import { execFileSync } from 'node:child_process'
import { buildHubLink, HUB_KINDS, type HubKindId } from '../src/projects/import/hubLink.ts'
import { clearQueue, markSent, readQueue, requeueSent } from './importQueue.ts'

const print = process.argv.slice(2).includes('--print')
if (process.argv.slice(2).includes('--again') && requeueSent() === 0) console.error('Nessun invio da riaprire.')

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
  ticks: 'Spunte da Things',
}

const { parts, files, skipped } = readQueue()
if (skipped > 0)
  console.error(`${skipped} ${skipped === 1 ? 'file in coda illeggibile' : 'file in coda illeggibili'}, saltati.`)
if (parts.length === 0) {
  console.log('Niente in coda. Per riaprire l’ultimo invio: npm run sync:open -- --again')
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
markSent(undefined, files)
