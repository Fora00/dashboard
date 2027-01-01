import type { HeadsCard } from '../types'

const checked = '2027-01-01'

export const IDEAS: HeadsCard[] = [
  {
    id: 'ideas-chesterton-fence',
    head: 'ideas',
    headline: 'Before you remove a fence, learn why it stands',
    body: [
      'In 1929 G. K. Chesterton imagined a gate built across a road. One reformer walks up and says: “I don’t see the use of this; let us clear it away.” A wiser one answers: “If you don’t see the use of it, I certainly won’t let you clear it away.”',
      'The point is not that old things are good. Once you can say what the gate was for, you may well decide to take it down. Not seeing a reason only tells you about your own view of the road.',
    ],
    tryToday:
      'Pick one rule or habit that annoys you. Find out who started it and what problem it solved, then decide.',
    sources: [
      {
        title: 'G. K. Chesterton, The Thing (1929), “The Drift from Domesticity”, quoted in Wikipedia',
        url: 'https://en.wikipedia.org/wiki/Chesterton%27s_fence',
        checked,
      },
    ],
  },
  {
    id: 'ideas-if-then-plan',
    head: 'ideas',
    headline: 'Decide where and when, not only what',
    body: [
      'A goal says what you want. An “if-then” plan also names the moment: if it is nine and I am at my desk, then I open the report.',
      'In one experiment, people had to finish an assignment within a set time. Half of them only had the goal; the others also decided where and when they would do it. The second group finished more often, and was interrupted less while working.',
    ],
    tryToday: 'Take the task you keep postponing and write one sentence: “When ___, in ___, I will ___.”',
    sources: [
      {
        title: 'Koole & van’t Spijker, European Journal of Social Psychology (2000), abstract',
        url: 'https://doi.org/10.1002/1099-0992(200011/12)30:6%3C873::aid-ejsp22%3E3.0.co;2-u',
        checked,
      },
    ],
  },
  {
    id: 'ideas-planning-fallacy',
    head: 'ideas',
    headline: 'Your last time predicts better than your plan',
    body: [
      'People tend to underestimate how long their own tasks will take, but not how long other people’s will. Psychologists who asked them to think aloud saw why: they pictured the steps ahead and left out how similar jobs had really gone.',
      'When they did remember a past delay, they explained it away as a one-off. In one of the studies, the optimism disappeared when people were told to connect their past experience to the new prediction.',
    ],
    tryToday: 'Before you estimate something, recall the last two times you did it. Use those durations, not the plan.',
    sources: [
      {
        title: 'Buehler, Griffin & Ross, Journal of Personality and Social Psychology (1994), abstract',
        url: 'https://doi.org/10.1037/0022-3514.67.3.366',
        checked,
      },
    ],
  },
  {
    id: 'ideas-spacing',
    head: 'ideas',
    headline: 'The longer you must remember, the wider the gaps',
    body: [
      'Studying in separate sessions tends to beat the same time in one block. A 2006 review put together 317 experiments on remembering words and facts to see how the gap between sessions matters.',
      'There was no single best gap. The longer people had to remember something, the longer the best pause between sessions became. Something you want for years needs longer breaks than something you need next week.',
    ],
    tryToday:
      'Choose one thing you learned this week. Put two reminders in the calendar: in three days and in three weeks.',
    sources: [
      {
        title: 'Cepeda, Pashler, Vul, Wixted & Rohrer, Psychological Bulletin (2006), abstract',
        url: 'https://doi.org/10.1037/0033-2909.132.3.354',
        checked,
      },
    ],
  },
  {
    id: 'ideas-subtraction',
    head: 'ideas',
    headline: 'We forget that taking away is an option',
    body: [
      'Asked to improve an object, an idea or a situation, people look first for something to add. In experiments published in 2021, they often missed a solution that removed something, because it never came to mind.',
      'So a full calendar gets a planning app, and a confusing text gets one more explanation. Nobody weighed the smaller version and rejected it: they just did not think of it.',
    ],
    tryToday: 'Take one thing you want to improve today. Before adding anything, list three things you could remove.',
    sources: [
      {
        title: 'Adams, Converse, Hales & Klotz, Nature (2021), abstract',
        url: 'https://doi.org/10.1038/s41586-021-03380-y',
        checked,
      },
    ],
  },
]
