import { expect, it } from 'vitest'
import { todosFile } from './todosFile.fixture.ts'
import { parseTodos } from './todosFile.ts'

it('todos.json: reads version 1 and refuses any other, never guessing at the fields', () => {
  const d = todosFile([{}])
  expect(parseTodos(JSON.stringify(d))).toEqual(d)
  expect(() => parseTodos(JSON.stringify({ ...d, version: 2 }))).toThrow('versione 2, attesa 1')
})
