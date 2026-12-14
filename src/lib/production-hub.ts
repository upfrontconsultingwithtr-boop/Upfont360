export const HUB_PAGES = [
  { id: 'home', label: 'Command Hub', eyebrow: 'UPFRONT 360°' },
  { id: 'episodes', label: 'AI Episodes', eyebrow: 'WATCH' },
  { id: 'dual-ai', label: 'Dual AI Studio', eyebrow: 'SIMULATE' },
  { id: 'host-record', label: 'Co-Host Studio', eyebrow: 'RECORD' },
  { id: 'live-avatar', label: 'Live Avatar', eyebrow: 'PERFORM' },
  { id: 'guests', label: 'Guest Green Room', eyebrow: 'INVITE' },
  { id: 'director', label: 'Director Editor', eyebrow: 'DIRECT' },
  { id: 'digital-twin', label: 'Digital Twin Lab', eyebrow: 'PRIVATE LAB' },
  { id: 'topics', label: 'Topic Desk', eyebrow: 'PROGRAM' },
  { id: 'voice-check', label: 'Voice Check', eyebrow: 'LISTEN' },
] as const

export const EXTRA_PRODUCTION_ROOMS = ['dual-ai', 'guests', 'digital-twin', 'topics', 'voice-check'] as const
export type ExtraProductionRoom = typeof EXTRA_PRODUCTION_ROOMS[number]
export function isExtraProductionRoom(id: string): id is ExtraProductionRoom {
  return EXTRA_PRODUCTION_ROOMS.some(room => room === id)
}
export function productionHref(id: HubPageId): string {
  if (id === 'home') return '/'
  return '/production/' + (id === 'host-record' ? 'cohost' : id)
}

export const TOPIC_LANES = [
  { id: 'sports', label: 'Sports', tone: 'teal', description: 'Games, culture, rivalries, and the stories behind the score.' },
  { id: 'sports-betting', label: 'Sports Betting', tone: 'gold', description: 'Odds, picks, responsible context, and the line behind the line.' },
  { id: 'hush-hush', label: 'Hush Hush', tone: 'violet', description: 'The conversations people have quietly and remember loudly.' },
  { id: 'top-news', label: 'Top News', tone: 'red', description: 'A research-ready desk for the biggest verified stories.' },
  { id: 'sex', label: 'Sex', tone: 'rose', description: 'Candid, adult conversations with consent and context.' },
  { id: 'love', label: 'Love', tone: 'pink', description: 'Relationships, repair, chemistry, and the real work.' },
  { id: 'money', label: 'Money', tone: 'green', description: 'Work, wealth, risk, ambition, and the receipts.' },
  { id: 'politics', label: 'Politics', tone: 'blue', description: 'People, power, policy, and evidence before outrage.' },
  { id: 'science', label: 'Science', tone: 'cyan', description: 'Curiosity, discoveries, health, and what the data says.' },
  { id: 'religion', label: 'Religion', tone: 'amber', description: 'Faith, doubt, meaning, and lived experience.' },
  { id: 'conspiracies', label: 'Conspiracies', tone: 'purple', description: 'Separate claims, evidence, uncertainty, and entertainment.' },
  { id: 'keeping-it-real', label: 'Keeping It Real', tone: 'white', description: 'The signature lane for the conversations nobody can fake.' },
] as const

export type HubPageId = typeof HUB_PAGES[number]['id']
