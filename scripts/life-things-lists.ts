// Resolves each task's area/project in a Life week JSON to its Things id
// (`listId`) and exact name (emoji included), read from the to-dos file
// (todosFile.ts). Used by the /settimana command before life-link.ts.
//
//   npm run sync:week:things -- <week.json>     (or JSON on stdin)
//
// Prints the updated JSON on stdout. Names match loosely, like
// ~/life/_sync/things-add.sh: emoji, punctuation and case are ignored ("casa"
// → "🏡Casa"); an exact match wins, else a single substring match. Anything
// unmatched or ambiguous is reported on stderr (exit 1) and left untouched —
// never guessed. A task with a project goes into the project, else the area.
import { readFileSync } from 'node:fs'
import { match, openLists } from './life-things-match.ts'
import { loadTodos } from './todosFile.ts'

type Task = {
  title?: string
  area?: string | null
  project?: string | null
  listId?: string
}

const file = process.argv[2]
const week = JSON.parse(readFileSync(file ?? 0, 'utf8')) as { tasks?: Task[] }
const { areas, projects } = openLists(loadTodos())
const problems: string[] = []

for (const task of week.tasks ?? []) {
  let listId: string | undefined
  for (const key of ['area', 'project'] as const) {
    const want = task[key]
    if (!want) continue
    const r = match(want, key === 'area' ? areas : projects)
    if ('error' in r) {
      problems.push(`"${task.title ?? '?'}": ${key} "${want}" — ${r.error}`)
      continue
    }
    task[key] = r.hit.name
    // Project wins over area: it's the more specific list.
    if (key === 'project' || !listId) listId = r.hit.id
  }
  if (listId) task.listId = listId
  else delete task.listId
}

console.log(JSON.stringify(week, null, 2))
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
