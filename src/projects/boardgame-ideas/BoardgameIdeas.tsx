import { db, type BoardgameIdea } from '../../lib/db'
import {
  addBoardgameIdea,
  deleteBoardgameIdea,
  MAX_NOTES_LENGTH,
  MAX_TEXT_LENGTH,
  sync,
  updateNotes,
  updateText,
} from '../../lib/boardgameIdeasSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'

const config: ListPageConfig<BoardgameIdea> = {
  emoji: '🎲',
  title: 'Boardgame Ideas',
  subtitle: 'Board game design ideas — tap one to jot notes. Works offline, syncs when signed in.',
  addPlaceholder: 'Add a boardgame idea…',
  empty: { title: 'No boardgame ideas yet', hint: 'Ideas you add work offline and sync when you sign in.' },
  query: () => db.boardgameIdeas.orderBy('createdAt').reverse().toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addBoardgameIdea,
  remove: deleteBoardgameIdea,
  sync,
  table: 'boardgame_ideas',
  notes: { get: (i) => i.notes, update: updateNotes, maxLength: MAX_NOTES_LENGTH },
  updateText,
}

export function BoardgameIdeas() {
  return <ListPage config={config} />
}
