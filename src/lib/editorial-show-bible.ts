import type { DirectorDraft } from './episode-pilot-scene'

export const EDITORIAL_PRINCIPLES = [
  { title: 'Fact, interpretation, allegation', detail: 'Label what is verified, what is analysis, and what is still unproven.' },
  { title: 'Source before certainty', detail: 'No consequential claim enters a finished script without a source packet and date.' },
  { title: 'Healthy disagreement', detail: 'Challenge the idea, not the person; steelman the other view before responding.' },
  { title: 'Right of reply', detail: 'Give people and institutions a fair path to respond when a segment concerns them.' },
  { title: 'Care with vulnerable subjects', detail: 'Protect dignity, consent, privacy, and context—especially in sex, trauma, faith, and crisis stories.' },
  { title: 'Entertainment stays honest', detail: 'Conspiracies and hush-hush stories can be compelling without being presented as fact.' },
] as const

export const SCENE_BEATS = [
  { id: 'cold-open', label: 'Cold open', purpose: 'The human question that earns attention without manufacturing certainty.' },
  { id: 'source-desk', label: 'Source desk', purpose: 'What is known, what is missing, and where the evidence came from.' },
  { id: 'tiff-challenge', label: 'Tiff challenges', purpose: 'The sharp question that tests the first interpretation.' },
  { id: 'reco-counterpoint', label: 'Reco counterpoint', purpose: 'A credible alternative reading, not a reflexive argument.' },
  { id: 'reality-check', label: 'Reality check', purpose: 'What viewers should verify, watch for, or do next.' },
  { id: 'close', label: 'Close', purpose: 'A clear takeaway and an open question worth carrying forward.' },
] as const

export const SEGMENT_BLUEPRINTS: Record<string, { angle: string; tension: string; guardrail: string; sources: string[] }> = {
  sports: { angle: 'The story behind the scoreboard', tension: 'What the result says—and what it does not say.', guardrail: 'Separate performance analysis from rumor, injury speculation, and fan mythology.', sources: ['official league/team records', 'primary interviews', 'reputable beat reporting'] },
  'sports-betting': { angle: 'The line, the logic, and the risk', tension: 'Why a confident pick is still not a promise.', guardrail: 'Show odds, uncertainty, and responsible-play language; never frame gambling as guaranteed income.', sources: ['licensed sportsbook lines', 'official injury/news reports', 'probability or model notes'] },
  'hush-hush': { angle: 'The conversation people avoid', tension: 'What is private, what is public, and what is merely repeated.', guardrail: 'Do not turn rumor into accusation; use anonymization and right-of-reply rules.', sources: ['on-record statements', 'documents or records', 'clearly labeled firsthand accounts'] },
  'top-news': { angle: 'The headline after the headline', tension: 'What changed, who is affected, and what remains unknown.', guardrail: 'Use current primary sources and timestamp every fast-moving claim before publication.', sources: ['government/official releases', 'court or regulatory records', 'multiple independent outlets'] },
  sex: { angle: 'Adult honesty with care', tension: 'How desire, consent, power, and communication meet in real life.', guardrail: 'Adults only, consent-forward, non-exploitative, and never identify a private person without permission.', sources: ['qualified experts', 'consent-centered research', 'clearly disclosed lived experience'] },
  love: { angle: 'The part nobody posts', tension: 'Where chemistry meets accountability.', guardrail: 'Avoid diagnosing strangers; keep the advice practical, mutual, and humane.', sources: ['relationship research', 'licensed professionals', 'clearly framed personal experience'] },
  money: { angle: 'The receipts behind the dream', tension: 'What the pitch leaves out about risk, labor, and time.', guardrail: 'Distinguish education from financial advice and disclose incentives or sponsorships.', sources: ['public filings', 'official data', 'qualified financial voices'] },
  politics: { angle: 'Power, policy, and the people living with it', tension: 'What the rhetoric promises versus what the record shows.', guardrail: 'Cite primary documents, represent opposing arguments fairly, and correct errors visibly.', sources: ['bills and official records', 'nonpartisan data', 'on-record representatives'] },
  science: { angle: 'What the evidence can actually support', tension: 'The gap between a fascinating finding and a sweeping claim.', guardrail: 'Name study limits, uncertainty, conflicts, and whether a result is preliminary.', sources: ['peer-reviewed paper', 'institutional release', 'independent expert review'] },
  religion: { angle: 'Meaning in public and private', tension: 'How belief, tradition, doubt, and power shape a life.', guardrail: 'Represent a tradition by its people, not a caricature; protect sacred and personal boundaries.', sources: ['primary texts or institutions', 'scholars from the tradition', 'lived experience with consent'] },
  conspiracies: { angle: 'Curiosity without surrendering the facts', tension: 'Why a story feels true versus what can be demonstrated.', guardrail: 'Label speculation, test falsifiable claims, and never amplify harmful targeting as proof.', sources: ['original documents', 'fact checks and primary records', 'domain experts'] },
  'keeping-it-real': { angle: 'The honest room', tension: 'What we say when performance stops helping.', guardrail: 'Be direct without being reckless; own the limits of personal knowledge.', sources: ['the people involved', 'documented context', 'transparent lived experience'] },
}

export function getSegmentBlueprint(topicId: string) {
  return SEGMENT_BLUEPRINTS[topicId] ?? SEGMENT_BLUEPRINTS['keeping-it-real']
}

/** A safe, source-gated starting script. It supplies structure, never invented facts. */
export function makeTopicDraft(topicId: string): DirectorDraft {
  const lane = topicId.replace(/-/g, ' ')
  const brief = getSegmentBlueprint(topicId)
  return {
    version: 1,
    title: `Upfront 360° · ${brief.angle}`,
    lines: [
      { speaker: 'tiff', text: `Tonight we are asking the real question behind ${lane}.`, shot: 'wide', emotion: 'warm', intent: 'open' },
      { speaker: 'reco', text: 'Before we take a side, what do we actually know—and what is still missing?', shot: 'closeup-reco', emotion: 'thoughtful', intent: 'question' },
      { speaker: 'tiff', text: 'Here is the strongest evidence we found, and here is the part that needs more work.', shot: 'closeup-tiff', emotion: 'thoughtful', intent: 'reflect' },
      { speaker: 'reco', text: `The counterpoint matters: ${brief.tension}`, shot: 'closeup-reco', emotion: 'concerned', intent: 'debate' },
      { speaker: 'tiff', text: 'What would change our minds, and what should the audience verify for themselves?', shot: 'wide', emotion: 'warm', intent: 'react' },
      { speaker: 'reco', text: 'That is the conversation: honest about the stakes, honest about the uncertainty, and still open to learning.', shot: 'wide', emotion: 'warm', intent: 'close' },
    ],
  }
}
