import { describe, expect, it } from 'vitest'
import { projectManifest, projectManifestHref } from './projectManifest'
import { projects } from './projects'

const SHARED = { theme_color: '#0f172a', background_color: '#0f172a', display: 'standalone' } as const

describe('projectManifest', () => {
  it('opens the project, with its tile and name, inside the whole app scope', () => {
    const climbing = projects.find((p) => p.id === 'climbing')!
    expect(projectManifest(climbing, '/dashboard/', SHARED)).toEqual({
      id: '/dashboard/app/climbing',
      name: climbing.name,
      short_name: climbing.name,
      description: climbing.description,
      start_url: '/dashboard/#/climbing',
      scope: '/dashboard/',
      theme_color: '#0f172a',
      background_color: '#0f172a',
      display: 'standalone',
      icons: [{ src: '/dashboard/icons/projects/climbing.png', sizes: '180x180', type: 'image/png' }],
    })
  })

  it('gives every project its own id (an id ignores the #fragment, so not the start_url)', () => {
    const ids = projects.map((p) => projectManifest(p, '/dashboard/', SHARED).id)
    expect(new Set(ids).size).toBe(projects.length)
    for (const id of ids) expect(id).not.toContain('#')
  })

  it('start_url is the project route', () => {
    for (const p of projects) {
      expect(projectManifest(p, '/dashboard/', SHARED).start_url).toBe(`/dashboard/#${p.path}`)
    }
  })

  it('serves from manifests/<id>.webmanifest under the base', () => {
    expect(projectManifestHref('todo', '/dashboard/')).toBe('/dashboard/manifests/todo.webmanifest')
    expect(projectManifestHref('todo', '')).toBe('manifests/todo.webmanifest')
  })
})
