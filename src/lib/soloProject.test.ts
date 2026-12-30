import { describe, expect, it } from 'vitest'
import { projects } from './projects'
import { SOLO_IDS, soloManifest, soloPath } from './soloProject'

const SHARED = { theme_color: '#0f172a', background_color: '#0f172a', display: 'standalone' } as const
const pages = import.meta.glob<string>('../../app/only/*/index.html', { eager: true, query: '?raw', import: 'default' })
const icons = Object.keys(import.meta.glob('../../public/icons/solo/*.png'))

describe('solo apps', () => {
  it.each(SOLO_IDS)('%s is a public project with its page and icons', (id) => {
    const p = projects.find((x) => x.id === id)
    expect(p?.public).toBe(true)
    const html = pages[`../../${soloPath(id)}index.html`]
    expect(html).toContain(`data-solo="${id}"`)
    expect(html).toContain(`<title>${p?.name}</title>`)
    for (const size of ['192', '512', 'maskable-512'])
      expect(icons).toContain(`../../public/icons/solo/${id}-${size}.png`)
  })

  it('the installed app starts and stays in its own folder', () => {
    const m = soloManifest({ id: 'esercizi', name: 'Esercizi', description: 'x' }, '/dashboard/', SHARED)
    expect(m).toMatchObject({
      id: '/dashboard/app/only/esercizi/',
      start_url: '/dashboard/app/only/esercizi/',
      scope: '/dashboard/app/only/esercizi/',
    })
  })
})
