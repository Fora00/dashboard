// Things → Life: the import link (#/import?ticks=…) that ticks the Oggi lines and
// the week's ⭐ closed in Things. The Mac pairs them (~/life/_sync/things-ticks.py, read-only
// on both sides); this validates its file and makes the link (contract and
// rules: src/projects/life/model/ticks.ts).
//
//   npm run sync:ticks:link -- [file] [--open | --queue]
//
// Default file: ~/life/_sync/things-ticks/dashboard.json. Prints counts, never
// titles. No lines = no link.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { buildHubLink } from '../src/projects/import/hubLink.ts'
import { encodeTicksParam, parseTicksJson, TICKS_LINK_MAX_PARAM } from '../src/projects/life/model/ticks.ts'
import { emitParts, fail, linkArgs } from './linkCli.ts'

const args = linkArgs(join(homedir(), 'life/_sync/things-ticks/dashboard.json'), () => true, 'YYYY-MM-DD')
if (!existsSync(args.file)) fail([`Spunte da Things: file non trovato (${args.file})`])
const result = parseTicksJson(readFileSync(args.file, 'utf8'))
if (!result.ok) fail(result.errors)
const { ticks } = result
if (ticks.length === 0) {
  console.log('Spunte da Things: niente di nuovo.')
  process.exit(0)
}
const param = await encodeTicksParam(ticks)
if (param.length > TICKS_LINK_MAX_PARAM) fail([`Too large for a link (${param.length} characters)`])
const days = ticks.map((t) => t.id.slice(0, 10)).sort()
await emitParts(
  'Spunte da Things',
  'ticks',
  [{ param, from: days[0]!, to: days.at(-1)!, url: () => buildHubLink([{ kind: 'ticks', d: param }]) }],
  args,
  `${ticks.length} ${ticks.length === 1 ? 'voce' : 'voci'}`,
)
