// Volkan TDG (board games / RPG association, Trento). Since December 2026 the
// events live on their own site, eventi.volkantdg.it, which links a public
// calendar feed (calendario.ics); robots.txt closes only the sign-up pages.
// When nothing is scheduled the feed has no VEVENT: a valid "0 events".
import { ical } from './ical.ts'

export const volkan = ical({
  id: 'volkan',
  name: 'Volkan TDG',
  feed: 'https://eventi.volkantdg.it/calendario.ics',
  home: 'https://eventi.volkantdg.it/',
  city: 'Trento',
  mayBeEmpty: true,
})
