import type { HeadsCard } from '../types'

const checked = '2027-01-01'

export const BUSINESS: HeadsCard[] = [
  {
    id: 'business-container',
    head: 'business',
    headline: 'The box that made loading a ship cheap',
    body: [
      'On 26 April 1956 a converted tanker, the Ideal-X, left Newark for Houston with 58 truck-sized metal boxes on board. The man behind it, Malcom McLean, ran a trucking company.',
      'Loading loose cargo by hand cost $5.86 a ton at the time. With containers it was 16 cents. Later he let the international standards body use his patents without royalties, so that everyone’s boxes could fit everyone’s ships.',
      'The box itself is simple. The value is in the same box moving from truck to ship without being opened.',
    ],
    tryToday:
      'Find one thing you handle twice, such as copying, re-sorting or re-explaining. Ask what would let it pass once.',
    sources: [{ title: 'Wikipedia, “Malcom McLean”', url: 'https://en.wikipedia.org/wiki/Malcom_McLean', checked }],
  },
  {
    id: 'business-stop-cord',
    head: 'business',
    headline: 'At Toyota, any worker can stop the line',
    body: [
      'Toyota’s production system has a principle called jidoka: when something is wrong, stop at once. The machine stops itself, or the operator pulls a cord, and a board lights up to call for help.',
      'Stopping looks expensive. But a defect that moves on gets built into everything after it, while a stop shows the problem where it starts, when it is easiest to understand.',
    ],
    tryToday: 'The next time you notice a small error, fix its cause before going on, even if it breaks your rhythm.',
    sources: [
      {
        title: 'Toyota, “Toyota Production System”',
        url: 'https://global.toyota/en/company/vision-and-philosophy/production-system/',
        checked,
      },
    ],
  },
  {
    id: 'business-post-it',
    head: 'business',
    headline: 'The weak glue that waited years for a problem',
    body: [
      'In 1968 Spencer Silver, a scientist at 3M, was trying to make a very strong adhesive and got a weak one that could be lifted off. For five years he presented it to colleagues as a solution without a problem.',
      'In 1974 one of them, Art Fry, wanted a bookmark that would stay put in his hymn book. The first test sale, in 1977, disappointed. Then 3M gave free samples to offices in Boise, Idaho, and more than 90% of those who tried them said they would buy.',
    ],
    tryToday: 'Tell two people from different fields about something you made that has no use yet.',
    sources: [{ title: 'Wikipedia, “Post-it note”', url: 'https://en.wikipedia.org/wiki/Post-it_note', checked }],
  },
  {
    id: 'business-kodak',
    head: 'business',
    headline: 'Kodak built a digital camera in 1975',
    body: [
      'Steven Sasson, a young engineer at Kodak, put together a portable digital camera in 1975. It weighed 3.6 kg, had 0.01 megapixels and took 23 seconds to save one picture on a cassette. He remembered managers as unenthusiastic.',
      'The usual moral is that Kodak ignored digital. It did not: it went on to make and sell many digital cameras. It still filed for bankruptcy in 2012. Having the new technology is not the same as having a business that can live on it.',
    ],
    tryToday:
      'Name one thing that pays for your time or work today. What would replace it, and would you earn from that too?',
    sources: [
      { title: 'Wikipedia, “Steven Sasson”', url: 'https://en.wikipedia.org/wiki/Steven_Sasson', checked },
      { title: 'Wikipedia, “Kodak”', url: 'https://en.wikipedia.org/wiki/Kodak', checked },
    ],
  },
  {
    id: 'business-daycare-fine',
    head: 'business',
    headline: 'A fine for being late made more parents late',
    body: [
      'Some day-care centres in Haifa had parents who picked up their children late. Researchers chose ten centres and had six of them introduce a small fine. Late pick-ups rose, and settled at about twice the earlier level.',
      'Before, being late meant facing a teacher who had stayed behind for you. The fine turned that into a service with a price, and a cheap one.',
    ],
    tryToday:
      'Look at one reward or penalty you use, with others or yourself. What does it say the behaviour is worth?',
    sources: [
      {
        title: 'Gneezy & Rustichini, “A Fine Is a Price”, Journal of Legal Studies (2000), abstract',
        url: 'https://doi.org/10.1086/468061',
        checked,
      },
      {
        title: 'The authors’ account on the Freakonomics blog (2013)',
        url: 'https://freakonomics.com/2013/10/23/what-makes-people-do-what-they-do/',
        checked,
      },
    ],
  },
]
