import { db, type Todo as TodoItem } from '../../lib/db'
import { addTodo, clearDoneTodos, deleteTodo, MAX_TEXT_LENGTH, sync, toggleTodo } from '../../lib/todoSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'

const config: ListPageConfig<TodoItem> = {
  emoji: '📝',
  title: 'Todo',
  subtitle: 'A simple list — tap to mark done. Works offline, syncs when signed in.',
  addPlaceholder: 'Add something to do…',
  addLabel: 'Add a todo',
  kbdHint: true,
  empty: { title: 'Nothing to do', hint: 'Todos you add are saved on this device and work offline.' },
  query: () => db.todos.orderBy('createdAt').toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addTodo,
  remove: deleteTodo,
  sync,
  table: 'todos',
  layout: 'stack',
  done: {
    isDone: (t) => t.done === 1,
    toggle: toggleTodo,
    clear: clearDoneTodos,
    clearNoun: ['done todo', 'done todos'],
  },
}

export function Todo() {
  return <ListPage config={config} />
}
