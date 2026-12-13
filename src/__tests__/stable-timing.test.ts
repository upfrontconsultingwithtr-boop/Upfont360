import { createDemoScene } from '../lib/demo-scene'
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
