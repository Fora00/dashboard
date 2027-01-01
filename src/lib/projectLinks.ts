import { isInvitable, type ProjectMeta } from './projects'
import { isSolo, SOLO_LIST_PATH, SOLO_PART, soloPath, type SoloId } from './soloProject'

// The links a project can be shared with. Pure: one place decides, for the Sharing page and the Strumenti rows.

export const APP_URL = 'https://fora00.github.io/dashboard/'

export interface ProjectLink {
  kind: 'solo' | 'dashboard' | 'invite'
  label: string
  /** What the person who gets it will see. */
  sees: string
  /** The address; an invite has none, its token comes from the server (Sharing.tsx). */
  url?: string
}

/** One address for the chosen solo projects; for a single one, its own solo app. */
export const soloUrl = (ids: readonly [SoloId, ...SoloId[]]): string =>
  APP_URL + (ids.length === 1 ? soloPath(ids[0]) : `${SOLO_LIST_PATH}?p=${ids.join(',')}`)

/** The kinds of link that exist for `p`, the narrowest first. Sharing is solo or by invite (owner, 2027-01-01): the plain
 *  dashboard link only stands in where there is no solo app yet. */
export function projectLinks(p: ProjectMeta): ProjectLink[] {
  if (p.status !== 'live' || p.ownerOnly) return []
  const links: ProjectLink[] = []
  if (isSolo(p.id)) {
    const part = SOLO_PART[p.id]
    links.push({
      kind: 'solo',
      label: `Solo ${p.name}`,
      sees: `Vede solo ${p.name}${part ? ` (${part.replace(/\.$/, '').toLowerCase()})` : ''}, da installare anche come app. Senza account: i suoi dati restano sul suo dispositivo.`,
      url: soloUrl([p.id]),
    })
  } else if (p.public || p.tool) {
    links.push({
      kind: 'dashboard',
      label: 'Nella dashboard',
      sees: `Si apre ${p.name}, con il menu e gli altri progetti aperti a tutti. Senza account.`,
      url: `${APP_URL}#${p.path}`,
    })
  }
  if (isInvitable(p)) {
    links.push({
      kind: 'invite',
      label: 'Invito',
      sees: `Scrive la sua email, accede con un codice e usa ${p.name} insieme a te. Degli altri tuoi dati non vede niente.`,
    })
  }
  return links
}
