import { expect, it } from 'vitest'
import { backTarget } from './habitRoute'

it('back goes only to a path of the app, else /habits', () => {
  expect(backTarget({ from: '/life' })).toBe('/life')
  for (const from of ['https://evil.example', '//evil.example', 3, undefined])
    expect(backTarget({ from })).toBe('/habits')
})
