import { db, type BookIdea } from '../../lib/db'
import {
  addBookIdea,
  deleteBookIdea,
  MAX_NOTES_LENGTH,
  MAX_TEXT_LENGTH,
  sync,
  updateNotes,
  updateText,
} from '../../lib/bookIdeasSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'

const config: ListPageConfig<BookIdea> = {
  emoji: '📖',
  title: 'Book Ideas',
  subtitle: 'Writing ideas — tap one to jot notes. Works offline, syncs when signed in.',
  addPlaceholder: 'Add a book idea…',
  empty: { title: 'No book ideas yet', hint: 'Ideas you add work offline and sync when you sign in.' },
  query: () => db.bookIdeas.orderBy('createdAt').reverse().toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addBookIdea,
  remove: deleteBookIdea,
  sync,
  table: 'book_ideas',
  notes: { get: (i) => i.notes, update: updateNotes, maxLength: MAX_NOTES_LENGTH },
  updateText,
}

export function BookIdeas() {
  return <ListPage config={config} />
}
