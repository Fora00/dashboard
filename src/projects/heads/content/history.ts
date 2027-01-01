import type { HeadsCard } from '../types'

const checked = '2027-01-01'
const wiki = (title: string, page: string) => ({
  title: `Wikipedia, “${title}”`,
  url: `https://en.wikipedia.org/wiki/${page}`,
  checked,
})

/** In time order. */
export const HISTORY: HeadsCard[] = [
  {
    id: 'history-antikythera',
    head: 'history',
    year: -150,
    headline: 'A lump of bronze that could foretell eclipses',
    body: [
      'In 1900 sponge divers found an ancient shipwreck off the Greek island of Antikythera. Among the finds was a corroded lump. In 1902 someone noticed a gear wheel inside it.',
      'It was a hand-powered model of the sky, built in the 2nd century BC. Bronze gears followed the Sun and the Moon through the zodiac and predicted eclipses decades ahead. In 2005 X-ray scans let researchers read faint writing hidden in the crust.',
      'Machines of similar complexity did not appear again until the 14th century. Knowledge can be lost for a very long time.',
    ],
    tryToday:
      'Think of something only you know how to do at home or at work. Write it down in ten lines for someone else.',
    sources: [wiki('Antikythera mechanism', 'Antikythera_mechanism')],
  },
  {
    id: 'history-longitude',
    head: 'history',
    year: 1761,
    headline: 'A carpenter’s son solved longitude with a watch',
    body: [
      'In 1714 the British Parliament offered up to £20,000 for a way to find longitude at sea. Many scientists, Newton among them, doubted that a clock could ever do it and trusted the sky instead.',
      'John Harrison, who built clocks in his spare time as a carpenter, spent decades on it. In 1761 his sea watch left for Jamaica. After 81 days, once its known daily drift was taken into account, it was 5 seconds out: about one nautical mile.',
      'The Board said it might have been luck and asked for another trial. Recognition came late, when he was an old man and Parliament stepped in.',
    ],
    tryToday: 'Recall an idea you dismissed because of who proposed it. Judge it again on its result alone.',
    sources: [wiki('John Harrison', 'John_Harrison'), wiki('Longitude Act', 'Longitude_Act')],
  },
  {
    id: 'history-tambora',
    head: 'history',
    year: 1816,
    headline: 'A volcano in Indonesia took away Europe’s summer',
    body: [
      'In April 1815 Mount Tambora erupted on the island of Sumbawa. The next year was colder across much of the world. In June 1816 snow fell in Albany, New York. Crops failed, and in Britain and France there were food riots.',
      'That same rainy summer a group of friends sat around a fire at Lord Byron’s villa near Geneva, reading ghost stories. Byron proposed that each of them write one. Mary Shelley, still a teenager, began Frankenstein.',
    ],
    tryToday: 'Take something odd that happened this week and ask “what caused that?” three times in a row.',
    sources: [wiki('Year Without a Summer', 'Year_Without_a_Summer'), wiki('Frankenstein', 'Frankenstein')],
  },
  {
    id: 'history-semmelweis',
    head: 'history',
    year: 1847,
    headline: 'He had the numbers, and doctors still laughed',
    body: [
      'In April 1847, 18.3% of the women giving birth in one Vienna clinic died. Ignaz Semmelweis suspected something carried on doctors’ hands from the autopsy room, and in May he made them wash in a chlorine solution. In June the rate was 2.2%.',
      'He could not explain why it worked: germ theory was not accepted yet. Some doctors were offended by the idea that their hands could be unclean, and mocked him. His practice was widely accepted only years after his death.',
    ],
    tryToday: 'If you have proof that nobody listens to, ask one person what it would cost them if you were right.',
    sources: [
      wiki('Ignaz Semmelweis', 'Ignaz_Semmelweis'),
      wiki('Historical mortality rates of puerperal fever', 'Historical_mortality_rates_of_puerperal_fever'),
    ],
  },
  {
    id: 'history-broad-street',
    head: 'history',
    year: 1854,
    headline: 'The brewery workers who did not catch cholera',
    body: [
      'In 1854 cholera struck the streets around Broad Street in London. Most experts blamed bad air. The doctor John Snow went asking where people got their water, and the answers kept leading to one pump.',
      'The exceptions helped. Workers at the brewery nearby were spared: they had a daily allowance of beer and did not drink from the well. Snow persuaded the parish to take the handle off the pump.',
      'The story is often told as if that ended the outbreak. Snow himself wrote that cases were already falling, partly because so many people had fled.',
    ],
    tryToday: 'In a problem you are facing, look for who does not have it. Ask what they do differently.',
    sources: [wiki('1854 Broad Street cholera outbreak', '1854_Broad_Street_cholera_outbreak')],
  },
]
