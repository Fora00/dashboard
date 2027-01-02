// The one reader of ~/life/_sync/todos/todos.json: the owner's to-dos in a format
// of their own, version 1 (described in ~/life/_sync/todos/FORMAT.md), whatever
// app they live in. The scripts here read to-dos only through this file; the
// writes still go to Things. loadTodos() first asks the connector for a fresh
// file, so a to-do ticked a moment ago is right; if that fails it throws,
// never falling back on old data. Private: print counts, not titles.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const SYNC = join(homedir(), 'life/_sync')
const VERSION = 1

/** The fields used here; the file has more. */
export interface TodoList {
  id: string
  name: string
  kind: 'area' | 'project'
  /** Id of a project's area. */
  area: string | null
  state: 'open' | 'done' | 'cancelled'
  /** Names, in order. */
  sections: string[]
}

export interface Todo {
  id: string
  title: string
  /** 'deleted' = in the bin: always filter on the state. */
  state: 'open' | 'done' | 'cancelled' | 'deleted'
  /** Id of its project or area. */
  list: string | null
  /** Name of the section inside it. */
  section: string | null
  /** YYYY-MM-DD. */
  planned: string | null
  /** Order inside its day, small first. */
  rank: number | null
  tags: string[]
  notes: string
  /** Moments with the time zone. `closed` is null only while open. */
  created: string
  closed: string | null
}

export interface TodosFile {
  version: number
  /** Closed and deleted to-dos are in the file only from this day on. */
  closed_since: string
  lists: TodoList[]
  todos: Todo[]
}

export function parseTodos(text: string): TodosFile {
  const d = JSON.parse(text) as TodosFile
  if (d.version !== VERSION) throw new Error(`todos.json: versione ${d.version}, attesa ${VERSION}`)
  return d
}

export function loadTodos(): TodosFile {
  const r = spawnSync('python3', [join(SYNC, 'things-export.py')], { encoding: 'utf8', timeout: 20_000 })
  if (r.status !== 0) throw new Error(r.stderr?.trim() || `attività non lette${r.error ? `: ${r.error.message}` : ''}`)
  return parseTodos(readFileSync(join(SYNC, 'todos/todos.json'), 'utf8'))
}
