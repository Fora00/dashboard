// Validates a Life week JSON with the app's own validator and prints the
// import link (#/life/import?d=…). Used by the /settimana command.
//
//   npm run sync:week:link -- <week.json> [--queue]     (or JSON on stdin)
//
// --queue (IM5) puts the link's `d` in the import queue instead of printing
// the link (scripts/importQueue.ts): `npm run sync:open` then opens one
// page (#/import) with everything queued. Prints one line with the week only,
// never its content.
// Exit 1 with one error per line if the week is invalid — nothing to open.
import { readFileSync } from 'node:fs'
import { WEEK_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { encodeImportLink, parseWeekJson } from '../src/projects/life/model/index.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--'))
const text = readFileSync(file ?? 0, 'utf8')
const result = parseWeekJson(text)
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const link = encodeImportLink(result.plan)
if (args.includes('--queue')) {
  const d = link.slice(link.indexOf('?d=') + 3)
  if (d.length > WEEK_LINK_MAX_PARAM) {
    console.error(`The week is too large for a link (${d.length} characters, max ${WEEK_LINK_MAX_PARAM})`)
    process.exit(1)
  }
  queuePart('week', d)
  console.log(`Settimana ${result.plan.week}: in coda (npm run sync:open).`)
} else console.log(link)
