import { createDemoScene } from '../lib/demo-scene'
import { createEpisodePilotScene } from '../lib/episode-pilot-scene'
import { generateVisemeTimings, generateWordTimings } from '../lib/lip-sync'

test('identical speech text has identical timing across hydration and export', () => {
  const text = 'Welcome to the studio. Let’s begin.'
  const initial = generateWordTimings(text, 300)
  const initialVisemes = generateVisemeTimings(initial)
  for (let i = 0; i < 16; i++) {
    expect(generateWordTimings(text, 300)).toEqual(initial)
    expect(generateVisemeTimings(generateWordTimings(text, 300))).toEqual(initialVisemes)
  }
})

test('loading the same episode twice produces the same manifest', () => {
  expect(createDemoScene()).toEqual(createDemoScene())
})

test('AI episode pilot has a deterministic two-host exchange', () => {
  const first = createEpisodePilotScene()
  const second = createEpisodePilotScene()
  expect(first).toEqual(second)
  expect(first.turns).toHaveLength(10)
  expect(new Set(first.turns.map(turn => turn.speaker))).toEqual(new Set(['tiff', 'reco']))
  expect(first.turns.every(turn => turn.transcript.length > 0 && turn.visemes.length > 0)).toBe(true)
})
