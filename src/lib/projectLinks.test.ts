import { expect, it } from 'vitest'
import { projectLinks, soloUrl } from './projectLinks'
import { projects } from './projects'
import { SOLO_IDS, soloIdsFrom } from './soloProject'

const kinds = (id: string) => projectLinks(projects.find((p) => p.id === id)!).map((l) => l.kind)

it('offers only the links that exist, and none for an owner-only project', () => {
  for (const id of SOLO_IDS) expect(kinds(id)).toEqual(['solo'])
  expect(kinds('local-transfer')).toEqual(['dashboard', 'invite'])
  expect(kinds('links')).toEqual(['invite'])
  for (const p of projects.filter((x) => x.ownerOnly)) expect(projectLinks(p)).toEqual([])
})

it('the solo link is the address of the solo page', () => {
  const p = projects.find((x) => x.id === 'esercizi')!
  expect(projectLinks(p)[0]?.url).toBe('https://fora00.github.io/dashboard/app/only/esercizi/')
})

it('a link with several projects holds just those, and only known ones are read back', () => {
  const url = soloUrl(['esercizi', 'zine'])
  expect(url).toBe('https://fora00.github.io/dashboard/app/only/?p=esercizi,zine')
  expect(soloIdsFrom(new URL(url).search)).toEqual(['esercizi', 'zine'])
  expect(soloIdsFrom('?p=zine,life,zine,constructor,')).toEqual(['zine'])
  expect(soloIdsFrom('')).toEqual([])
})
