import { describe, expect, it } from 'vitest'
import { routeToRestore } from './lastRoute'

describe('routeToRestore', () => {
  it('restores the saved route when the app opens without one', () => {
    expect(routeToRestore('', '#/habits')).toBe('#/habits')
    expect(routeToRestore('#', '#/money/accounts')).toBe('#/money/accounts')
  })

  it('keeps a url that already has a route', () => {
    expect(routeToRestore('#/', '#/habits')).toBeNull()
    expect(routeToRestore('#/life', '#/habits')).toBeNull()
  })

  it('does nothing without a usable saved route', () => {
    expect(routeToRestore('', null)).toBeNull()
    expect(routeToRestore('', '#/')).toBeNull()
    expect(routeToRestore('', 'javascript:alert(1)')).toBeNull()
  })
})
