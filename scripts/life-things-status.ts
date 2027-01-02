// Reports what happened in Things to the tasks a Life week sent there.
// Read-only: takes from the to-dos file (todosFile.ts) the ones created around
// each recorded send time, then matches them to the week's tasks.
//
//   pbpaste | npm run --silent sync:week:status      (a Life export)
//
// Matching survives renames in Things: a to-do's creation time never
// changes, and every send is timestamped in the export (`sends`). Within a
// batch, exact titles match first; the rest match by order (Things creates
// a batch in array order). Anything uncertain is reported, never guessed.
import { readFileSync } from 'node:fs'
import { extractJsonFence } from '../src/projects/life/model/fence.ts'
import { BEFORE_MS, matchBatch, sentTodos, type Task, type ThingsTodo } from './life-things-match.ts'
import { loadTodos } from './todosFile.ts'

interface ExportJson {
  plan: { week: string; tasks: Task[] }
  entries: {
    kind: string
    ref: string
    value: { sent?: boolean; sends?: number[] }
  }[]
}

function readExport(text: string): ExportJson {
  const json = extractJsonFence(text)
  if (!json) throw new Error('No Life export on the input: tap "Export week" first.')
  return JSON.parse(json) as ExportJson
}

let input: ExportJson
try {
  input = readExport(readFileSync(0, 'utf8'))
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e))
  process.exit(1)
}
const tasks = input.plan.tasks
const sendsByTask = new Map<string, number[]>()
for (const e of input.entries) {
  if (e.kind === 'sent' && e.value.sent) sendsByTask.set(e.ref, e.value.sends ?? [])
}

// Group sent tasks into batches: tasks sharing a send time were one tap.
const batches = new Map<number, Task[]>()
const noTimestamp: Task[] = []
for (const t of tasks) {
  const sends = sendsByTask.get(t.id)
  if (!sends) continue
  if (sends.length === 0) noTimestamp.push(t)
  for (const at of sends) batches.set(at, [...(batches.get(at) ?? []), t])
}

const file = batches.size || noTimestamp.length ? loadTodos() : null
const things = file ? sentTodos(file) : []
if (file && input.plan.week < file.closed_since)
  console.error(`To-dos closed before ${file.closed_since} are not in the file: they show as NOT FOUND.`)

const found = new Map<string, ThingsTodo[]>() // task id -> Things to-dos (>1 = duplicates)
const unexplained: ThingsTodo[] = []
const add = (taskId: string, todo: ThingsTodo) => found.set(taskId, [...(found.get(taskId) ?? []), todo])

for (const [at, batchTasks] of [...batches.entries()].sort((a, b) => a[0] - b[0])) {
  const r = matchBatch(batchTasks, things, at)
  for (const [taskId, todo] of r.pairs) add(taskId, todo)
  unexplained.push(...r.unexplained)
  for (const t of r.unmatched) found.set(t.id, found.get(t.id) ?? [])
}
// Sends recorded before timestamps existed: title match anywhere in range.
for (const t of noTimestamp) {
  const weekStart = Date.parse(`${input.plan.week}T00:00:00`)
  for (const todo of things.filter((x) => x.createdAt >= weekStart - BEFORE_MS && x.name.trim() === t.title.trim())) {
    add(t.id, todo)
  }
}

const line = (t: Task) => {
  const hits = found.get(t.id)
  if (!sendsByTask.has(t.id)) return `- ${t.title}: not sent to Things`
  if (!hits || hits.length === 0)
    return `- ${t.title}: NOT FOUND in Things (renamed with no time match, or never created)`
  const desc = hits.map(
    (h) =>
      `${h.status}${h.completedAt ? ` ${new Date(h.completedAt).toLocaleDateString()}` : ''}${h.name !== t.title ? ` · now "${h.name}"` : ''}`,
  )
  return `- ${t.title}: ${desc.join(' + ')}${hits.length > 1 ? ' (DUPLICATE in Things)' : ''}`
}

const done = tasks.filter((t) => found.get(t.id)?.some((h) => h.status === 'completed')).length
const sentCount = tasks.filter((t) => sendsByTask.has(t.id)).length
console.log(`# Things status, week of ${input.plan.week}\n`)
console.log(`${done} of ${sentCount} sent tasks completed.\n`)
for (const t of tasks) console.log(line(t))
if (unexplained.length) {
  console.log('\nCreated in Things around a send time but not matched (check by hand):')
  for (const u of unexplained) console.log(`- "${u.name}" (${u.status})`)
}
