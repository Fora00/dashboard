// Invented to-dos for the tests, in the format of todosFile.ts.
import type { Todo, TodoList, TodosFile } from './todosFile.ts'

export function todosFile(todos: Partial<Todo>[], lists: TodoList[] = []): TodosFile {
  return {
    version: 1,
    closed_since: '2029-01-01',
    lists,
    todos: todos.map((t, i) => ({
      id: `t${i + 1}`,
      title: 'Comprare il pane',
      state: 'open',
      list: null,
      section: null,
      planned: null,
      rank: null,
      tags: [],
      notes: '',
      created: '2030-01-04T18:30:00+01:00',
      closed: t.state && t.state !== 'open' ? '2030-01-05T10:00:00+01:00' : null,
      ...t,
    })),
  }
}
