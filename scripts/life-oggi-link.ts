// Prints the "Oggi" link (#/life/oggi?d=…): the day's lines. Used by /oggi.
// Streaks (2026-11-18) and the chores (2026-12-30) are retired.
//
//   npm run sync:oggi:link -- <YYYY-MM-DD> "line 1" "line 2" ...  [--queue]
// Exit 1 with one error per line if the input is invalid — nothing to open.
//
// --queue (IM3) puts the link's `d` in the import queue instead of printing
// the link (scripts/importQueue.ts): `npm run sync:open` then opens one
// page (#/import) with everything queued. Prints one line with counts only,
// never the lines themselves. The queue keeps one link per day: queueing a day
// again replaces that day's link, the other days stay. Saving still appends to
// the day's lines.
import { DAY_FOCUS_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { encodeDayFocusLink, parseDayFocusJson } from '../src/projects/life/model/index.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const flags = args.filter((a) => a.startsWith('--'))
const [day, ...lines] = args.filter((a) => !a.startsWith('--'))

const result = parseDayFocusJson(JSON.stringify({ day, lines }))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const link = encodeDayFocusLink(result.plan)
if (flags.includes('--queue')) {
  const d = link.slice(link.indexOf('?d=') + 3)
  if (d.length > DAY_FOCUS_LINK_MAX_PARAM) {
    console.error(`Too large for a link (${d.length} characters, max ${DAY_FOCUS_LINK_MAX_PARAM})`)
    process.exit(1)
  }
  queuePart('oggi', d, undefined, result.plan.day)
  const n = result.plan.lines.length
  console.log(`Oggi: ${n} ${n === 1 ? 'riga' : 'righe'}, in coda (npm run sync:open).`)
} else console.log(link)
