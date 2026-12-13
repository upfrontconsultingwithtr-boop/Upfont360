import { Viseme, VisemeTiming, WordTiming } from './types'

const CHAR_TO_VISEME: Record<string, Viseme> = {
  a: 'aa', e: 'ee', i: 'ih', o: 'oh', u: 'oo',
  b: 'mbp', m: 'mbp', p: 'mbp',
  f: 'fv', v: 'fv',
  t: 'stk', d: 'stk', s: 'stk', z: 'stk', k: 'stk', g: 'stk',
  n: 'stk', l: 'lr', r: 'lr',
  c: 'stk', q: 'wq', x: 'stk',
  w: 'wq', y: 'ee',
  h: 'aa',
  j: 'ch',
}

const DIGRAPHS: Record<string, Viseme> = {
  th: 'th', sh: 'ch', ch: 'ch', wh: 'wq',
  oo: 'oo', ee: 'ee', ou: 'oh', ow: 'oh',
  ai: 'aa', ay: 'aa', ea: 'ee', oa: 'oh',
}

export function textToVisemes(word: string): Viseme[] {
  const lower = word.toLowerCase().replace(/[^a-z]/g, '')
  const result: Viseme[] = []
  let i = 0

  while (i < lower.length) {
    if (i + 1 < lower.length) {
      const di = lower[i] + lower[i + 1]
      if (DIGRAPHS[di]) {
        result.push(DIGRAPHS[di])
        i += 2
        continue
      }
    }
    const v = CHAR_TO_VISEME[lower[i]]
    if (v) result.push(v)
    i++
  }

  if (result.length === 0) result.push('aa')
  return result
}

// Keep natural timing variation stable across server render, reload, and export.
function stableUnit(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619)
  hash = Math.imul(hash ^ (hash >>> 13), 0x85ebca6b)
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
}

export function generateVisemeTimings(words: WordTiming[]): VisemeTiming[] {
  const timings: VisemeTiming[] = []

  for (const [wordIndex, word] of words.entries()) {
    const visemes = textToVisemes(word.word)
    if (visemes.length === 0) continue

    const wordDur = word.end - word.start
    const visemeDur = wordDur / visemes.length

    for (let i = 0; i < visemes.length; i++) {
      const start = word.start + i * visemeDur
      timings.push({
        viseme: visemes[i],
        start,
        end: start + visemeDur,
        weight: 0.8 + stableUnit(`viseme:${word.word}:${wordIndex}:${i}`) * 0.2,
      })
    }

    // rest between words
    if (word.end < (words[wordIndex + 1]?.start ?? Infinity)) {
      const gap = (words[wordIndex + 1]?.start ?? word.end + 100) - word.end
      if (gap > 50) {
        timings.push({
          viseme: 'rest',
          start: word.end,
          end: word.end + Math.min(gap, 150),
          weight: 1,
        })
      }
    }
  }

  return timings
}

export function generateWordTimings(text: string, startTime: number, wordsPerMinute: number = 160): WordTiming[] {
  const words = text.split(/\s+/).filter(w => w.length > 0)
  const msPerWord = 60000 / wordsPerMinute
  const timings: WordTiming[] = []
  let currentTime = startTime

  for (const [wordIndex, word] of words.entries()) {
    const syllables = estimateSyllables(word)
    const duration = msPerWord * (0.5 + syllables * 0.3)
    const gap = 40 + stableUnit(`pause:${text}:${wordIndex}`) * 60

    // Pauses after punctuation
    let extraPause = 0
    if (word.endsWith('.') || word.endsWith('!') || word.endsWith('?')) extraPause = 200
    else if (word.endsWith(',') || word.endsWith(';')) extraPause = 120
    else if (word.endsWith('—') || word.endsWith('-')) extraPause = 150

    timings.push({
      word: word.replace(/[^a-zA-Z']/g, ''),
      start: currentTime,
      end: currentTime + duration,
    })

    currentTime += duration + gap + extraPause
  }

  return timings
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '')
  if (clean.length <= 2) return 1
  const vowelGroups = clean.match(/[aeiouy]+/g)
  let count = vowelGroups ? vowelGroups.length : 1
  if (clean.endsWith('e') && count > 1) count--
  return Math.max(1, count)
}

export function getVisemeAtTime(timings: VisemeTiming[], time: number): { viseme: Viseme; weight: number } {
  for (const t of timings) {
    if (time >= t.start && time < t.end) {
      const progress = (time - t.start) / (t.end - t.start)
      const attackRelease = progress < 0.2
        ? progress / 0.2
        : progress > 0.8
          ? (1 - progress) / 0.2
          : 1
      return { viseme: t.viseme, weight: t.weight * attackRelease }
    }
  }
  return { viseme: 'rest', weight: 0 }
}
