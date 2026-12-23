import type { Intent, EmotionState } from './types'
import type { DirectorDraft, DirectorLine } from './episode-pilot-scene'

export type SeasonEpisodeId = 'season-01' | 'season-02' | 'season-03'

type SeasonEpisode = {
  id: SeasonEpisodeId
  title: string
  subtitle: string
  blocks: string[][]
}

const tiffShots = ['wide', 'closeup-tiff'] as const
const recoShots = ['closeup-reco', 'wide'] as const
const emotions = ['warm', 'thoughtful', 'amused', 'concerned', 'neutral', 'warm', 'amused', 'thoughtful', 'warm', 'concerned'] as const
const intents: Intent[] = ['open', 'react', 'question', 'react', 'debate', 'reflect', 'laugh', 'question', 'reflect', 'close']

const EPISODES: SeasonEpisode[] = [
  {
    id: 'season-01',
    title: 'Upfront 360° · What Real Love Requires',
    subtitle: 'A full conversation about trust, repair, patience, and choosing each other.',
    blocks: [
      [
        'Welcome back to Upfront 360. Today we are talking about the kind of love that feels like home, not the kind that only looks good from the outside.',
        'And we are keeping it honest, because love can be beautiful and still require work every single day.',
        'Reco, what made you realize that real love is more than chemistry?',
        'It is the way someone shows up when there is nothing to perform and nothing to gain.',
        'So are you saying the hard seasons reveal more than the romantic ones?',
        'Absolutely. Anybody can be sweet on a good day. Character shows up when both people are tired.',
        'That sounds deep, but I also need snacks and a little patience.',
        'Snacks are part of the relationship plan. I am not debating that.',
        'Maybe the first lesson is simple: home is a feeling, but it is also a choice.',
        'And the choice has to be mutual, or one person is carrying the whole house.',
      ],
      [
        'Let us talk about conflict, because people hear the word and assume the relationship is failing.',
        'Conflict does not automatically mean failure. Avoiding every hard conversation can be worse.',
        'What is the difference between a disagreement and disrespect?',
        'A disagreement leaves room for both people. Disrespect tries to make one person smaller.',
        'That means the goal cannot just be winning the argument.',
        'Right. If I win the argument and lose your trust, I did not really win anything.',
        'I have definitely wanted to win a conversation and then realized I still had to live with the person afterward.',
        'That is when the scoreboard needs to disappear and the relationship needs to come back.',
        'So repair matters more than pretending the argument never happened.',
        'Repair is the part where love becomes a practice instead of just a promise.',
      ],
      [
        'Trust is another word people use casually, but it can take years to build and seconds to damage.',
        'Trust is not only about being faithful. It is about being consistent enough that the other person can exhale.',
        'What does consistency look like when life gets busy?',
        'It looks like communication before the silence becomes a story in somebody else’s head.',
        'That is real, because people fill in blanks with fear when they do not have information.',
        'And sometimes the fix is not a grand gesture. It is a simple update, a clear answer, or keeping your word.',
        'I like a grand gesture too, but I agree that the little things are doing most of the work.',
        'The grand gesture gets applause. The small habit builds the house.',
        'That may be the most romantic thing you have said all night.',
        'I am writing it down before he tries to deny it later.',
      ],
      [
        'Now let us get into expectations. A lot of relationships struggle because nobody says what they actually need.',
        'People hope the other person will guess, then call it proof of love when they do.',
        'Is asking for what you need vulnerable or practical?',
        'Both. It is vulnerable because rejection is possible, and practical because guessing is not a plan.',
        'What if two people need completely different things?',
        'Then the question becomes whether both people can make room without erasing themselves.',
        'I need room, reassurance, and sometimes five quiet minutes where nobody asks me to solve anything.',
        'I can work with that. I just need you to tell me which version of quiet we are having.',
        'That is why the small check-in matters. It keeps a need from turning into a hidden test.',
        'Love should not feel like an exam where the questions are secret.',
      ],
      [
        'Money can bring a lot of pressure into a relationship, even when the love is strong.',
        'Money is rarely just money. It can represent safety, freedom, control, fear, or the future.',
        'How do couples talk about finances without making one person feel judged?',
        'Start with the facts, then talk about the feelings underneath the facts.',
        'So not just, you spent too much, but what did that purchase mean to you?',
        'Exactly. A budget tells you what happened. A conversation tells you why.',
        'And both people need a seat at the table, even if one person is better with spreadsheets.',
        'I accept the spreadsheet role, but I reserve the right to bring snacks into the meeting.',
        'The healthiest plan is the one both people understand and can actually follow.',
        'A shared future needs shared information, not financial mysteries.',
      ],
      [
        'The last piece for tonight is choosing each other without losing yourself.',
        'Love should connect two full people, not turn one person into a shadow of the other.',
        'How do you keep individuality alive when a couple shares so much?',
        'Keep learning, keep laughing, and keep respecting the person you were before the relationship.',
        'That sounds simple, but it takes intention.',
        'Everything important takes intention. The magic is real, but so is the maintenance.',
        'So the headline is that real love is not perfect.',
        'No. It is honest, repairable, patient, and still willing to show up tomorrow.',
        'That is our conversation: real love requires truth, effort, and room for two people to grow.',
        'And if you are watching, ask yourself what kind of love you are practicing, not just what kind you are asking for.',
      ],
    ],
  },
  {
    id: 'season-02',
    title: 'Upfront 360° · Money, Pressure & The Real Cost',
    subtitle: 'Work, ambition, spending, risk, and what success is supposed to feel like.',
    blocks: [
      [
        'Welcome back to Upfront 360. Tonight we are talking about money without pretending it is only numbers.',
        'Money can pay a bill, but it can also carry pressure, pride, fear, and the weight of expectations.',
        'Tiff, when did you first learn that being busy is not the same as being successful?',
        'When I realized I could fill every hour and still not be building the life I actually wanted.',
        'So what should people measure instead of just income?',
        'Time, health, options, peace, and whether the people you love can feel you present.',
        'I like that list, although I would add whether the refrigerator has something good in it.',
        'That is a legitimate quality-of-life metric.',
        'Success should be useful in real life, not just impressive in a caption.',
        'And if the success makes you miserable, it deserves another audit.',
      ],
      [
        'Work can become an identity so quickly that people forget they are more than what they produce.',
        'Especially when everybody online is turning exhaustion into a personality.',
        'Is ambition still healthy when it never lets you rest?',
        'Ambition needs a destination. If there is no finish line, it becomes a treadmill with better branding.',
        'What does a healthy finish line look like?',
        'It can be a number, a season, or a promise that you will stop sacrificing the people who matter.',
        'That is difficult because the world rewards people who always say yes.',
        'The world will take every yes you give it and still ask why you did not do more.',
        'Boundaries are not laziness. They are how you protect the future you are working for.',
        'A full calendar is not automatically a full life.',
      ],
      [
        'Spending is emotional for a lot of people. Sometimes people buy things to celebrate, escape, or prove something.',
        'And sometimes the purchase is not the problem. The secrecy around it is.',
        'How do you tell the difference between enjoying money and using money to avoid a feeling?',
        'Ask whether the purchase solves a need, creates a memory, or only delays an emotion for a few hours.',
        'That question might make people close the shopping app.',
        'Maybe the shopping app deserves a respectful timeout.',
        'I am not judging anybody. I am just saying the cart knows when we are vulnerable.',
        'The cart is not your therapist, even when the package arrives with excellent timing.',
        'The goal is not to feel guilty about every purchase. It is to stay awake inside your own choices.',
        'Money should serve your values, not quietly replace them.',
      ],
      [
        'Risk is part of money conversations too, especially when people see a big win and forget the losses behind it.',
        'A highlight is not a strategy, and a lucky result is not proof of control.',
        'What should people ask before taking a financial risk?',
        'What can I afford to lose, what do I actually know, and what would make me stop?',
        'That last question is important because emotion loves to move the stop line.',
        'Exactly. If the rules change every time the feeling changes, the feeling is in charge.',
        'And no risk should come before food, housing, family needs, or basic stability.',
        'Entertainment has a budget. It cannot borrow from survival.',
        'The responsible move is not always the exciting move, but it keeps tomorrow available.',
        'A win that puts your whole life at risk is not freedom.',
      ],
      [
        'Family pressure can shape how people think about money long before they earn their first dollar.',
        'Some people are taught to save everything. Others are taught that spending proves you made it.',
        'How do you build your own relationship with money when your family gave you a different one?',
        'Keep the lessons that protect you and question the ones that keep you afraid.',
        'That sounds like emotional budgeting.',
        'It is. You have to budget for the voice in your head too.',
        'I grew up thinking asking for help meant you failed.',
        'Sometimes asking for help is the most responsible thing you can do before a small problem becomes a crisis.',
        'Independence is powerful, but isolation is expensive.',
        'The strongest plan leaves room for honesty, support, and a second chance.',
      ],
      [
        'So what does enough mean? That word changes depending on who is watching.',
        'Enough is personal, but it should still be specific enough to guide your choices.',
        'Can somebody be ambitious and still decide they have enough for this season?',
        'Absolutely. Enough is not giving up. It is choosing what your next yes is worth.',
        'I like that because it makes success a decision instead of a competition.',
        'And competition has no finish line if the rules are based on somebody else’s life.',
        'Tonight’s headline is simple: money matters, but it cannot be the only witness to your worth.',
        'Build the plan, know the risk, protect your people, and leave space to actually enjoy the life.',
        'If your money has a purpose, your work can have a boundary.',
        'And if you are watching, ask what success is costing you before you ask what it is earning you.',
      ],
    ],
  },
  {
    id: 'season-03',
    title: 'Upfront 360° · Truth, Fear & What We Believe',
    subtitle: 'News, politics, faith, science, conspiracies, and the discipline of staying human.',
    blocks: [
      [
        'Welcome back to Upfront 360. Tonight we are talking about truth in a world that profits from keeping people angry.',
        'Everybody has a timeline, a theory, and a reason the other side cannot be trusted.',
        'How do we stay informed without letting the news take over our nervous system?',
        'Start with the source, slow down the reaction, and remember that urgency is not the same as importance.',
        'That is hard when every headline sounds like the end of the world.',
        'A headline is an invitation to investigate, not a command to panic.',
        'So before we repost, we should ask who said it, when, and what evidence supports it.',
        'And whether the post is trying to inform you or recruit your emotions.',
        'Being skeptical does not mean believing nothing. It means caring enough to check.',
        'The goal is not to win the internet. The goal is to understand what is real.',
      ],
      [
        'Politics can turn people into teams before they remember they are neighbors.',
        'The loudest argument is not always the strongest argument, but it is usually the easiest to share.',
        'What does a fair political conversation require?',
        'Facts, context, a willingness to name tradeoffs, and enough humility to admit when a policy has costs.',
        'That last part is rare because people want their side to be pure.',
        'Purity is a poor substitute for results. Real decisions affect real people in complicated ways.',
        'Can you disagree with somebody without treating them like a bad person?',
        'You can disagree firmly and still refuse to dehumanize them.',
        'That boundary protects the conversation from becoming another performance.',
        'We can hold strong values without surrendering our curiosity.',
      ],
      [
        'Science creates another kind of tension because people want certainty before the evidence is finished.',
        'But changing your mind when the evidence changes is not weakness.',
        'Why do people hear uncertainty and assume nobody knows anything?',
        'Because uncertainty feels uncomfortable, and certainty feels like control.',
        'So how should we talk about what science knows and what it is still studying?',
        'Say what is established, what is likely, what is disputed, and what would change the conclusion.',
        'That is more honest than pretending every answer arrives fully formed.',
        'Good information has an update button. That is one of its strengths.',
        'Curiosity keeps the door open without making every claim equal.',
        'Evidence is not cold. It is how we care enough to be accurate.',
      ],
      [
        'Faith is personal, and people can use it to build community or to control people.',
        'That is why conversations about religion need both respect and honesty.',
        'What makes a faith conversation safe for people with different beliefs?',
        'No mocking, no forced conversion, and no pretending that personal experience automatically settles a public question.',
        'Can doubt belong in a faithful life?',
        'For many people, doubt is part of the search. It can make belief more examined and more compassionate.',
        'I think people forget that questions are not always attacks.',
        'A question can be an invitation to understand what someone actually means.',
        'We can protect conviction without making curiosity illegal.',
        'The human part is listening for meaning, not just waiting to correct somebody.',
      ],
      [
        'Conspiracy stories are powerful because they give chaos a villain and make the believer feel like they found the hidden door.',
        'Sometimes they start with a real mystery, then add certainty faster than evidence can keep up.',
        'How do we separate a legitimate question from a conspiracy claim?',
        'Ask what evidence would disprove it, whether the sources are independent, and whether the story explains too much too neatly.',
        'What if the official explanation really is incomplete?',
        'Then say incomplete. A gap in the record is not automatic proof of the biggest theory.',
        'That distinction could save people from being manipulated by confidence.',
        'Confidence is a style. Evidence is a process.',
        'You can enjoy a mystery without handing it your judgment.',
        'Stay curious, stay grounded, and do not let fear choose your sources.',
      ],
      [
        'The close is about being human while we disagree, investigate, believe, and change.',
        'Truth is not a weapon we carry to punish people. It is a responsibility we carry together.',
        'What should viewers do the next time a shocking claim reaches them?',
        'Pause, verify, look for context, and ask whether sharing it helps anybody understand.',
        'And if we are wrong?',
        'Correct it clearly. Being wrong is a moment. Refusing to correct it becomes a character choice.',
        'That may be the hardest part of staying informed: protecting your ego less than you protect the truth.',
        'Exactly. Humility is not surrender. It is a better way to learn.',
        'Tonight we leave you with a question: what would you change your mind about if the evidence earned it?',
        'Keep your heart open, keep your standards high, and keep it real with us.',
      ],
    ],
  },
]

export const SEASON_EPISODES = EPISODES.map(({id,title,subtitle}) => ({id,title,subtitle,minutes:'15–17 min'}))

export function isSeasonEpisodeId(value: string | null): value is SeasonEpisodeId {
  return value === 'season-01' || value === 'season-02' || value === 'season-03'
}

function toLines(episode: SeasonEpisode): DirectorLine[] {
  let index = 0
  return episode.blocks.flatMap(block => block.map((text, position) => {
    const speaker = position % 2 === 0 ? 'tiff' : 'reco'
    const line: DirectorLine = {
      speaker,
      text,
      shot: speaker === 'tiff' ? tiffShots[Math.floor(index / 2) % tiffShots.length] : recoShots[Math.floor(index / 2) % recoShots.length],
      emotion: emotions[position % emotions.length],
      intent: intents[position % intents.length],
      pauseAfterMs: position === block.length - 1 ? 1100 : 850,
      liveLengthMs: 13000 + (position % 4) * 1000,
    }
    index += 1
    return line
  }))
}

export function makeSeasonDraft(id: SeasonEpisodeId): DirectorDraft {
  const episode = EPISODES.find(item => item.id === id)
  if (!episode) throw new Error('Unknown Upfront 360 season episode.')
  return { version: 1, title: episode.title, lines: toLines(episode) }
}
