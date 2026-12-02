// Prints the engine history import link (#/import?engines=…, EA1b) for the
// weekly engine counts that ~/life/_sync/engines-history.py writes:
//
//   npm run life:engines-link -- [engines-history.json] [--queue]
//
// Default file: ~/life/_sync/dashboard/engines-history.json. The link opens
// the import hub, which previews the weeks against the device (new / changed
// / unchanged) and only writes on an explicit tap: upsert by week, so
// re-importing the same file writes nothing. Exit 1 with one error per line if
// the file is invalid. The file's free-text `note` never goes into the link:
// counts only.
//
// --queue puts the link's `d` in the import queue instead of printing the link
// (scripts/importQueue.ts): `npm run import:open` then opens one page
// (#/import) with everything queued. Prints one line with a count only.
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { toBase64Url } from '../src/lib/base64url.ts'
import { buildHubLink } from '../src/projects/import/hubLink.ts'
import { ENGINES_LINK_MAX_PARAM } from '../src/projects/life/linkLimits.ts'
import { engineHistoryWire, parseEngineHistoryJson } from '../src/projects/life/model/engineHistory.ts'
import { queuePart } from './importQueue.ts'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--')) ?? join(homedir(), 'life/_sync/dashboard/engines-history.json')

const result = parseEngineHistoryJson(readFileSync(file, 'utf8'))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const d = toBase64Url(new TextEncoder().encode(engineHistoryWire(result.history)))
if (d.length > ENGINES_LINK_MAX_PARAM) {
  console.error(`The history is too large for a link (${d.length} characters, max ${ENGINES_LINK_MAX_PARAM})`)
  process.exit(1)
}
const n = result.history.weeks.length
if (args.includes('--queue')) {
  queuePart('engines', d)
  console.log(`Engine (storico): ${n} ${n === 1 ? 'settimana' : 'settimane'}, in coda (npm run import:open).`)
} else console.log(buildHubLink([{ kind: 'engines', d }]))
