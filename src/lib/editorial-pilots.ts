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
 hush:{version:1,title:'Hush Hush · Whose story is it?',lines:lines([
  ['tiff','open','thoughtful','You get on the mic to tell the truth about what happened to you. Then you realize somebody else is in the story. Where does your truth end and their privacy start?'],
  ['reco','debate','neutral','The easy answer is “keep it in the family.” But sometimes that’s exactly how people who got hurt are told to stay quiet. I don’t want privacy used as a gag order.'],
  ['tiff','reflect','warm','Me neither. Let’s use a made-up example. If I grew up walking on eggshells, I can describe how that felt. I don’t have to name my cousin or tell the audience which house it was.'],
  ['reco','question','thoughtful','What if everybody in your town will know who you mean, even without a name?'],
  ['tiff','debate','concerned','Then changing the name isn’t enough. Cut the school, the date, the relationship. If telling it safely strips away what the story needs, maybe it’s not ready for the show.'],
  ['reco','reflect','warm','Or maybe the story needs a different room. A therapist’s office and a podcast audience do not have the same job. That isn’t saying never speak. It’s asking who can actually help.'],
  ['tiff','question','thoughtful','If we were asking a guest about this, I’d want the boundaries before we hit Record. What can we use? What should stay out? Can you pause us without having to explain why?'],
  ['reco','close','warm','There’s a difference between telling the truth and making sure everybody knows who you’re talking about. Ask yourself which one you’re trying to do.'],
 ])},
 strings:{version:1,title:'Keeping It Real · When help comes with strings',lines:lines([
  ['reco','open','warm','A made-up example: somebody helps cover your bills during a rough month. At the next disagreement they say, “After everything I did for you.” Was it help or was it a contract nobody read?'],
  ['tiff','debate','thoughtful','Sometimes a gift turns into leverage. You thought you were getting through a hard month. Now you can’t say no without it getting brought up.'],
  ['reco','debate','neutral','And sometimes the person who helped is exhausted. If they’ve said yes three times without telling you what it’s costing them, that frustration is real too.'],
  ['tiff','reflect','warm','I can agree with that and still say you don’t get to rewrite the deal after the fact. “I can’t keep paying this” is honest. “You owe me agreement” is a different thing.'],
  ['reco','question','thoughtful','What would you say before accepting the money? Not the polished answer. The actual first sentence.'],
  ['tiff','react','amused','“I need to ask an awkward question before I take this. Is it a gift, a loan, or something we need to talk through first?” I’d rather be a little uncomfortable now than really confused later.'],
  ['reco','reflect','warm','And if I’m the one offering, I can say, “I can do this once. It doesn’t buy me a vote in your life.” That tells us both where the line is.'],
  ['tiff','close','warm','Good help should leave somebody with more choices, not fewer. If you can name the condition at the start, you give them a real chance to say yes or no.'],
 ])},

 handoff:{version:1,title:'Keeping It Real · Who calls the customer back?',lines:lines([
  ['tiff','open','warm','Here’s a made-up job. A customer called Monday, got a quote Tuesday, and by Friday she still didn’t know if anybody was coming. Everybody on the team did their part. So why is she the one chasing it?'],
  ['reco','react','thoughtful','Because nobody told her what happens next. Say I’m on the other end of that phone. I don’t want four people telling me they forwarded my message. I want one person to tell me when I’ll hear back.'],
  ['tiff','debate','neutral','Right, but I don’t want that one person to be you every time. Put a name and a deadline on the handoff. If that person can’t take it, the job needs a backup. Otherwise we built a phone tree for the owner.'],
  ['reco','question','thoughtful','What happens when the backup doesn’t know the answer either?'],
  ['tiff','react','warm','They can still call. “We don’t have your time yet. I’ll check with dispatch and call you by three.” Now keep that promise even if dispatch still hasn’t answered.'],
  ['reco','reflect','warm','That call buys you trust. Saying “it’s with dispatch” and disappearing does the opposite. The customer never agreed to manage your handoff for you.'],
  ['tiff','question','thoughtful','Pull three open jobs right now. On each one, can you name the person making the next call and the time it’s due? No new software. Just answer the question.'],
  ['reco','close','warm','And if the answer is always “me,” you found where to start. Give the next call to somebody who can actually make it, and give them the information they’ll need when the customer picks up.'],
 ])},

}
