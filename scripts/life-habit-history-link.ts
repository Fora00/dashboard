// Prints the import-hub link (#/import?habit-history=…) for a habit-history
// file: changes of habits made before their history existed, reconstructed
// from Life (HB-AUTO B2; format in src/projects/habits/habitHistoryImport.ts).
//
//   npm run life:habit-history-link -- <history.json> [--queue]
//
// The dashboard previews the rows against the habits on the device and writes
// them (source 'ricostruito') only on an explicit tap. Exit 1 with one error
// per line if the file is invalid. --queue puts the `d` in the import queue
// (scripts/importQueue.ts) for `npm run import:open`. Prints counts only,
// never habit names or the changes.
import { readFileSync } from 'node:fs'
import { dayKey } from '../src/lib/dates.ts'
import {
  HABIT_HISTORY_LINK_MAX_PARAM,
  encodeHabitHistoryParam,
  parseHabitHistoryJson,
} from '../src/projects/habits/habitHistoryImport.ts'
import { buildHubLink } from '../src/projects/import/hubLink.ts'
import { queuePart } from './importQueue.ts'

const file = process.argv.slice(2).find((a) => !a.startsWith('--'))
if (!file) {
  console.error('Usage: npm run life:habit-history-link -- <history.json> [--queue]')
  process.exit(1)
}
const text = readFileSync(file, 'utf8')
const result = parseHabitHistoryJson(text, dayKey(new Date()))
if (!result.ok) {
  console.error(result.errors.join('\n'))
  process.exit(1)
}
const param = encodeHabitHistoryParam(JSON.stringify({ rows: result.rows }))
if (param.length > HABIT_HISTORY_LINK_MAX_PARAM) {
  console.error(`The file is too large for a link (${param.length} characters, max ${HABIT_HISTORY_LINK_MAX_PARAM})`)
  process.exit(1)
}
const n = result.rows.length
if (process.argv.slice(2).includes('--queue')) {
  queuePart('habit-history', param)
  console.log(`Storico abitudini: ${n} ${n === 1 ? 'riga' : 'righe'}, in coda (npm run import:open).`)
} else console.log(buildHubLink([{ kind: 'habit-history', d: param }]))
