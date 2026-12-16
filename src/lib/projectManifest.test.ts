import { describe, expect, it } from 'vitest'
import { projectManifest, projectManifestHref } from './projectManifest'
import { projects } from './projects'

const SHARED = { theme_color: '#0f172a', background_color: '#0f172a', display: 'standalone' } as const

describe('projectManifest', () => {
  it('opens the project, with its tile and name, inside the whole app scope', () => {
    const tarot = projects.find((p) => p.id === 'tarocchi')!
    expect(projectManifest(tarot, '/dashboard/', SHARED)).toEqual({
      id: '/dashboard/app/tarocchi',
      name: tarot.name,
      short_name: tarot.name,
      description: tarot.description,
      start_url: '/dashboard/#/tarocchi',
      scope: '/dashboard/',
      theme_color: '#0f172a',
      background_color: '#0f172a',
      display: 'standalone',
      icons: [{ src: '/dashboard/icons/projects/tarocchi.png', sizes: '180x180', type: 'image/png' }],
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
    expect(projectManifestHref('links', '/dashboard/')).toBe('/dashboard/manifests/links.webmanifest')
    expect(projectManifestHref('links', '')).toBe('manifests/links.webmanifest')
  })
})
