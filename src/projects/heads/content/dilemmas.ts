import type { Dilemma } from '../types'

const checked = '2027-01-01'
const BEZOS = {
  title: 'Jeff Bezos, 2016 letter to Amazon shareholders',
  url: 'https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders',
  checked,
}

/** Invented scenes; the sources are for the mental models. */
export const DILEMMAS: Dilemma[] = [
  {
    id: 'dilemma-paid-course',
    title: 'The course you already paid for',
    scene: [
      'You paid €600 for a ten-month evening course. Four months in, you go out of duty. The teaching is fine, but the subject no longer interests you. There is no refund.',
      'The same evening, a friend is starting something you would love to join.',
    ],
    question: 'What do you do with the next six months?',
    choices: [
      {
        id: 'finish',
        label: 'Finish the course',
        tradeOffs: 'You get the certificate and keep your word to yourself. You pay with about 25 more evenings.',
        secondOrder: 'You learn that you finish things. You may also choose the next course more timidly.',
        model:
          'Sunk cost: the €600 is gone in every option, so it cannot be a reason. In a field experiment, theatre subscribers who had paid full price went to more shows at first than those given a discount.',
      },
      {
        id: 'leave',
        label: 'Leave now and join your friend',
        tradeOffs: 'You get the evenings back at once. You lose whatever the last months would have taught you.',
        secondOrder:
          'Leaving gets easier each time. That is useful with bad choices, and risky with things that are only hard.',
        model: 'Opportunity cost: the real price of the course is now the best other use of those evenings.',
      },
      {
        id: 'deadline',
        label: 'Give it four more lessons, then decide',
        tradeOffs: 'You decide with more information. You also spend a month half in and half out.',
        secondOrder: 'It works only if you write down now what would make you stay. Otherwise you will decide by mood.',
        model: 'Tripwire: fix in advance the sign that will make you stop, while you are calm.',
      },
    ],
    sources: [
      {
        title: 'Arkes & Blumer, “The psychology of sunk cost” (1985), as described in Wikipedia, “Sunk cost”',
        url: 'https://en.wikipedia.org/wiki/Sunk_cost',
        checked,
      },
    ],
  },
  {
    id: 'dilemma-new-team',
    title: 'The offer with an open door',
    scene: [
      'Another team asks you to move for a six-month project. It is more interesting and more uncertain. Your manager says your place will be there if you come back.',
      'They want an answer by Friday. You know about two thirds of what you would like to know.',
    ],
    question: 'How do you answer?',
    choices: [
      {
        id: 'yes',
        label: 'Say yes now',
        tradeOffs: 'You gain time and show enthusiasm. You accept finding out the rest from inside.',
        secondOrder: 'People start to offer you new things first. Those who counted on you today have to reorganise.',
        model:
          'Two-way doors: many decisions are reversible, and can be made with around 70% of the information you wish you had.',
      },
      {
        id: 'ask',
        label: 'Ask for one more week and three answers',
        tradeOffs: 'You decide better informed. They may read it as doubt, or ask someone else.',
        secondOrder:
          'Good questions often change the offer itself. If you always ask for more time, people stop asking you.',
        model: 'Value of information: wait only for facts that could change your answer.',
      },
      {
        id: 'no',
        label: 'Stay where you are',
        tradeOffs: 'You protect what you are building now. You give up a cheap way to test another path.',
        secondOrder: 'Your current work gets deeper. The next offer may not come with a way back.',
        model: 'Is the door really two-way? A promise to keep your place depends on who will be there in six months.',
      },
    ],
    sources: [BEZOS],
  },
  {
    id: 'dilemma-small-risk',
    title: 'The harm you do and the harm you allow',
    scene: [
      'You organise a mountain walk for twelve people. The path you chose has a small chance of rockfall. The other way is safer there, but has an exposed stretch where, on average, accidents are a little more frequent.',
      'Everyone expects the path you announced. If you change it and someone gets hurt, it will be your change.',
    ],
    question: 'Which way do you take the group?',
    choices: [
      {
        id: 'numbers',
        label: 'Take the path with fewer accidents',
        tradeOffs:
          'You follow the numbers, whatever was announced. You need to trust that the numbers fit today’s weather and this group.',
        secondOrder: 'The group learns that plans follow facts. You become the person who answers for the statistics.',
        model: 'Expected harm: compare how likely and how serious each outcome is, not who would be blamed.',
      },
      {
        id: 'default',
        label: 'Keep to the usual plan, whichever it is',
        tradeOffs:
          'It is easy to explain and nobody is surprised. You may accept a larger risk because it is not “yours”.',
        secondOrder: 'The habit of not choosing spreads: next time nobody checks the path at all.',
        model:
          'Omission bias: people feel less responsible for harm they allow. In one study many were reluctant to vaccinate a hypothetical child even when the disease was far more dangerous than the vaccine.',
      },
      {
        id: 'share',
        label: 'Tell the group and decide together',
        tradeOffs: 'Everyone accepts the risk knowingly. It takes time, and the most confident voice may win.',
        secondOrder: 'People look after each other more on the way. Some may choose not to come.',
        model: 'Informed consent: a risk weighs differently when the person who runs it has chosen it.',
      },
    ],
    sources: [
      {
        title: 'Ritov & Baron, “Reluctance to vaccinate: Omission bias and ambiguity” (1990), abstract',
        url: 'https://doi.org/10.1002/bdm.3960030404',
        checked,
      },
    ],
  },
  {
    id: 'dilemma-shared-kitchen',
    title: 'The kitchen nobody cleans',
    scene: [
      'Five of you share a kitchen. Everyone says it should be clean, and it is always dirty. You clean more than the others, and lately you resent it.',
    ],
    question: 'What do you try first?',
    choices: [
      {
        id: 'rota',
        label: 'Propose a rota that everyone writes together',
        tradeOffs: 'It can be fair and it lasts. It costs one awkward evening and some follow-up.',
        secondOrder: 'The first missed turn is the real test: what happens then matters more than the rota.',
        model:
          'Governing the commons: Elinor Ostrom studied shared pastures, woods and fish stocks, and found that users often manage them well themselves.',
      },
      {
        id: 'pay',
        label: 'Split the cost of a cleaner',
        tradeOffs: 'The problem goes away this week. It costs money every month and not everyone can spend the same.',
        secondOrder: 'Dirt becomes something you have paid for, so people may leave more of it.',
        model: 'A price changes the meaning: what was a duty to the others becomes a service.',
      },
      {
        id: 'stop',
        label: 'Clean only your own things',
        tradeOffs: 'You stop carrying the others at once. The kitchen gets worse before anything improves.',
        secondOrder: 'The others may finally see the work you did. Or everyone retreats, and the shared room is lost.',
        model: 'Tit for tat: answer in kind, and be ready to cooperate again as soon as the others do.',
      },
    ],
    sources: [
      {
        title: 'The Nobel Prize, press release on Elinor Ostrom and Oliver Williamson (2009)',
        url: 'https://www.nobelprize.org/prizes/economic-sciences/2009/press-release/',
        checked,
      },
    ],
  },
  {
    id: 'dilemma-disagree',
    title: 'The plan you would not have chosen',
    scene: [
      'Your group has discussed a plan for an hour. You think it is a mistake, and you said so. Three out of four want to go ahead. Without your help it will start slowly.',
    ],
    question: 'What do you do now?',
    choices: [
      {
        id: 'commit',
        label: 'Say you disagree, then help fully',
        tradeOffs: 'The group moves at full speed. You put your effort into something you doubt.',
        secondOrder: 'Your next objection is heard better. If it fails, resist saying you knew.',
        model:
          '“Disagree and commit”: state your view, accept that nobody can be sure, and back the decision sincerely.',
      },
      {
        id: 'insist',
        label: 'Keep arguing until they see it',
        tradeOffs: 'You may save everyone from a real mistake. You spend trust and time.',
        secondOrder:
          'If you do this only when the damage cannot be undone, people notice. If you do it always, they stop listening.',
        model: 'Reversibility: the harder a decision is to undo, the more it deserves another round.',
      },
      {
        id: 'step-back',
        label: 'Step aside and let them do it',
        tradeOffs: 'You stay honest with yourself. The others lose your hands and your warning eye.',
        secondOrder: 'You are free from the result, and also from the learning. The group may not ask you next time.',
        model: 'Exit, voice or loyalty: leaving, speaking up and staying are three different messages.',
      },
      {
        id: 'test',
        label: 'Ask for a small trial first',
        tradeOffs: 'You replace opinions with a result. The trial must be quick, or it is only a delay.',
        secondOrder:
          'The group learns to test ideas. Choose together, beforehand, what result would change your minds.',
        model: 'Cheap experiments: when nobody can know, buy a little evidence before the full price.',
      },
    ],
    sources: [BEZOS],
  },
]
