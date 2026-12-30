// Every source the crawler runs, in run order. Adding a source = one adapter
// file (or one openpa({...}) entry) + one line here. See docs/EVENTS.md.
import type { Adapter } from '../types.ts'
import type { TagId } from '../tags.ts'
import { openpa } from './openpa.ts'
import { ludimus } from './ludimus.ts'
import { volkan } from './volkan.ts'
import { mart } from './mart.ts'
import { bolzano } from './bolzano.ts'
import { ical } from './ical.ts'
import { trentinospettacoli } from './trentinospettacoli.ts'
import { tebe } from './tebe.ts'
import { spot } from './spot.ts'
import { curated } from './curated.ts'
import { gardaveneto } from './gardaveneto.ts'
import { padova } from './padova.ts'
import { infinityboulder } from './infinityboulder.ts'
import { santachiara } from './santachiara.ts'
import { tcvi } from './tcvi.ts'
import { municipium } from './municipium.ts'
import { ctb } from './ctb.ts'
import { teatrogrande } from './teatrogrande.ts'
import { arteven } from './arteven.ts'
import { stabileveneto } from './stabileveneto.ts'
import { teatrosociale } from './teatrosociale.ts'
import { filarmonica } from './filarmonica.ts'
import { arcadia } from './arcadia.ts'
import { muse } from './muse.ts'
import { supercinema } from './supercinema.ts'
import { mymovies } from './mymovies.ts'
import { recurring } from './recurring.ts'

/** What a far town (Verona, Bolzano) is kept for. Owner's choice, 2026-10-14. */
const FAR_INTERESTS: readonly TagId[] = ['boardgames', 'nerd', 'creative', 'courses']

export const ADAPTERS: Adapter[] = [
  // Batch A — board games
  ludimus,
  openpa({
    id: 'bibcom-trento',
    name: 'Biblioteca comunale di Trento',
    host: 'bibcom.trento.it',
    mode: 'search',
    classes: '[event]',
    // Branches are all in the Trento municipality; titles carry the branch
    // ("A Povo - …", "In Sala degli affreschi - …") which www.comune.trento.it drops.
    city: 'Trento',
    fixedCity: true,
    titlePrefix: /^(?:(?:A|Ad|Al|Alla|In|Nella|Nel|Presso)\s+|All['’]\s*)[^-–]{2,40}?\s+[-–]\s+/,
  }),
  openpa({
    id: 'trentogiovani',
    name: 'Trentogiovani',
    host: 'trentogiovani.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Trento',
    mayBeEmpty: true,
  }),
  volkan,
  // Batch B — city and culture
  // `rovereto` (eventi.comune.rovereto.tn.it) was removed 2026-10-14: its
  // robots.txt is `Disallow: /` for everyone, so no path is allowed. Rovereto
  // is covered by rovereto-comune, zandonai, filarmonica, supercinema, spot.
  openpa({
    id: 'comune-trento',
    name: 'Comune di Trento',
    host: 'www.comune.trento.it',
    mode: 'calendar',
    classes: '[event_link]',
    city: 'Trento',
  }),
  mart,
  // Same as Verona: far, so only games, comics, making and courses (owner, 2026-10-14).
  { ...bolzano, ring: 'near', ringInterests: FAR_INTERESTS },
  openpa({
    id: 'verona',
    name: 'Comune di Verona',
    host: 'www.comune.verona.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Verona',
    area: 'verona-garda',
    // 0.2 MB per day in a quiet month, but 15 days went over the 5 MB response cap in November 2026.
    chunkDays: 7,
    // Owner, 2026-10-14: Verona is far; only games, comics, making and courses, 30 days ahead.
    ring: 'near',
    ringInterests: FAR_INTERESTS,
    horizonDays: 30,
  }),
  // Batch C — culture, theatre and creative (added 2026-09-29)
  // Provincial culture portal: every town in Trentino. robots.txt asks for
  // Crawl-delay 10 (honoured by http.ts), so its ~5 pages take ~50 s.
  openpa({
    id: 'cultura-trentino',
    name: 'Trentino Cultura',
    host: 'www.cultura.trentino.it',
    mode: 'search',
    classes: '[event]',
    city: 'Trentino',
    // Four cinema venue pages are listed as "events" dated all of 2026 (no
    // film, no screening time); the real programmes come from `supercinema`
    // and trentinospettacoli. Exact venue names only.
    skipTitle: /^(?:Supercinema Rovereto|Cineworld Trento|Harpo Lab|Nuovo Astra)$/i,
  }),
  // ViviRovereto: the municipal agenda (RAM film festival, theatre season
  // preludes…). robots.txt only allows /opendata/api/calendar here.
  openpa({
    id: 'rovereto-comune',
    name: 'Comune di Rovereto — ViviRovereto',
    host: 'www.comune.rovereto.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Rovereto',
  }),
  // Teatro Zandonai (Rovereto): same OpenPA install, `spettacolo` class with a
  // single main_datetime. The whole prose/dance season is published in one
  // batch in early October (2025-10-07 last year, up to 5 months ahead); other
  // shows about 2 weeks ahead. Nearly empty between seasons. Titles are often
  // in capitals; the series ("STAGIONE TEATRALE") is the subtitle (tagText).
  openpa({
    id: 'zandonai',
    name: 'Teatro Zandonai',
    host: 'www.teatro-zandonai.it',
    mode: 'search',
    classes: '[spettacolo]',
    city: 'Rovereto',
    fixedCity: true,
    venue: 'Teatro Zandonai',
    fixCaps: true,
    cancelledTitle: /\bannullat[oaie]\b/i,
    timeFields: { from: 'main_datetime' },
    mayBeEmpty: true,
  }),
  // Associazione Filarmonica di Rovereto: MEC RSS + per-event iCal. Its season
  // concerts at the Zandonai merge with `zandonai` in dedup.
  filarmonica,
  // Towns around Trento/Rovereto on the same OpenPA install as Rovereto (their
  // robots.txt allows /opendata/api/calendar). Added 2026-10-01; cultura-trentino
  // overlaps a little, dedup merges. Ala is nearly empty: `mayBeEmpty`.
  openpa({
    id: 'riva-del-garda',
    name: 'Comune di Riva del Garda',
    host: 'www.comune.rivadelgarda.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Riva del Garda',
  }),
  openpa({
    id: 'arco',
    name: 'Comune di Arco',
    host: 'www.comune.arco.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Arco',
  }),
  openpa({
    id: 'mori',
    name: 'Comune di Mori',
    host: 'www.comune.mori.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Mori',
  }),
  openpa({
    id: 'ala',
    name: 'Comune di Ala',
    host: 'www.comune.ala.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Ala',
    mayBeEmpty: true,
  }),
  openpa({
    id: 'pergine',
    name: 'Comune di Pergine Valsugana',
    host: 'www.comune.pergine.tn.it',
    mode: 'calendar',
    classes: '[event]',
    city: 'Pergine Valsugana',
  }),
  // Libreria Arcadia Ubik: author evenings; schedule lives in the post title.
  arcadia,
  ical({
    id: 'buonconsiglio',
    name: 'Castello del Buonconsiglio',
    feed: 'https://www.buonconsiglio.it/events.ics',
    home: 'https://www.buonconsiglio.it/agenda/',
    city: 'Trento',
  }),
  // aMarticeramics Lab (Rovereto): the owner-built site's iCal feed. Its URLs
  // point at the placeholder amarti.example domain, rewritten to Pages.
  ical({
    id: 'amarti',
    name: 'aMarticeramics Lab',
    feed: 'https://fora00.github.io/amarti/calendario.ics',
    home: 'https://fora00.github.io/amarti/eventi/',
    city: 'Rovereto',
    defaultCategory: 'creative',
    rewriteUrl: { from: 'https://amarti.example/', to: 'https://fora00.github.io/amarti/' },
  }),
  trentinospettacoli,
  // MUSE (Trento science museum): dates only on each event page, see adapters/muse.ts.
  muse,
  // Supercinema Rovereto film programme: one event per screening.
  supercinema,
  // MyMovies: Trento, Cles, Pergine, Tesero halls (today only), see adapters/mymovies.ts.
  mymovies,
  infinityboulder,
  santachiara,
  tebe,
  // Ring 1 outside Trentino (added 2026-09-29; Merano and Bressanone come
  // through `bolzano` above)
  gardaveneto,
  // Ring 2: interests only (NEAR_INTERESTS, filtered in the pipeline)
  padova,
  stabileveneto,
  tcvi,
  arteven,
  // Municipium (Maggioli) comune listings: one config line per town.
  municipium({
    id: 'mantova',
    name: 'Comune di Mantova',
    host: 'www.comune.mantova.it',
    city: 'Mantova',
    area: 'lombardia',
    ring: 'near',
  }),
  teatrosociale,
  municipium({
    id: 'brescia',
    name: 'Comune di Brescia',
    host: 'www.comune.brescia.it',
    city: 'Brescia',
    area: 'lombardia',
    ring: 'near',
  }),
  ctb,
  teatrogrande,
  // Hand-curated: weekly activities with a fixed timetable, and big far events
  recurring,
  // Curated one-off timed events (posters), then spot
  curated,
  // Spot (hand-curated)
  spot,
]
