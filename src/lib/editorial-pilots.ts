import type {DirectorDraft,DirectorLine} from './episode-pilot-scene'

const lines=(rows:Array<[DirectorLine['speaker'],DirectorLine['intent'],DirectorLine['emotion'],string]>):DirectorLine[]=>rows.map(([speaker,intent,emotion,text],i)=>({
 speaker,intent,emotion,text,shot:i===0||i===rows.length-1?'wide':speaker==='tiff'?'closeup-tiff':'closeup-reco',
 pauseAfterMs:intent==='reflect'?675:intent==='laugh'?475:300,
}))

/** Written examples for editorial approval, not accounts of the hosts' lives. */
export const EDITORIAL_PILOTS:Record<string,DirectorDraft>={
 repair:{version:1,title:'Love · An apology isn’t a reset button',lines:lines([
  ['tiff','open','warm','Upfront 360. Tonight we’re talking about what happens after “I’m sorry.” Because that’s the part that tells you whether anything changed.'],
  ['reco','debate','thoughtful','I agree, but let me push you. If I say I’m sorry and you say it doesn’t count, what am I supposed to do in that moment?'],
  ['tiff','react','neutral','Stay in the room long enough to hear what didn’t get fixed. Let’s say someone keeps canceling plans. A good apology names the cost: “I left you holding the whole evening.”'],
  ['reco','laugh','amused','Not, “Sorry our calendars are going through a difficult time.”'],
  ['tiff','reflect','warm','Right. And if the relationship matters, the next move needs a date and a behavior. “Thursday I’ll confirm by noon, and if I can’t make it, I’ll tell you before you leave.”'],
  ['reco','debate','thoughtful','I can get behind that. What I don’t want is a mistake to become evidence that somebody never cared. A pattern matters; one bad night isn’t a biography.'],
  ['tiff','react','warm','Fair. The question isn’t, “Can I make you feel bad enough?” It’s, “Can we both tell the difference between this week and last week?”'],
  ['reco','close','warm','Try one action you can both see. And if you’re the one who got hurt, you don’t owe anybody instant forgiveness just because they finally found the right words.'],
 ])},
 fairness:{version:1,title:'Money · Half the bill, not half the burden',lines:lines([
  ['reco','open','warm','Let’s put imaginary numbers on the table. Two people take home six thousand and three thousand a month. Shared bills are three thousand. Is fifteen hundred each fair?'],
  ['tiff','debate','thoughtful','It is equal in dollars. But it’s half of one paycheck and a quarter of the other. That difference shows up everywhere else, including who can afford to say no.'],
  ['reco','debate','neutral','Here’s the case for fifty-fifty: it’s simple, predictable, and neither person feels like earning more automatically gives them a bigger assignment.'],
  ['tiff','react','warm','And the strongest objection is that it can make the person earning less pay for a lifestyle they didn’t choose. At a two-to-one income split, two thousand and one thousand would both be about a third of take-home pay.'],
  ['reco','question','thoughtful','What would change your answer?'],
  ['tiff','reflect','thoughtful','If one person’s income changes a lot, or they’re taking on more unpaid care, the simple ratio may miss something important. I’d talk about that before signing up for the split.'],
  ['reco','reflect','warm','I’d agree on a number we can both live with for a month, then look at what each person actually had left. No guessing, and no pretending checking in means the deal failed.'],
  ['tiff','close','warm','These are discussion numbers, not anybody’s prescription. The conversation I’d take home: What does each of us need left over to feel secure?'],
 ])},
}
