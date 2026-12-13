import { EDITORIAL_PRINCIPLES, SCENE_BEATS, SEGMENT_BLUEPRINTS, getSegmentBlueprint } from '../lib/editorial-show-bible'
import { TOPIC_LANES } from '../lib/production-hub'

test('every public topic lane has an editorial blueprint', () => {
  expect(TOPIC_LANES.length).toBeGreaterThanOrEqual(10)
  for (const lane of TOPIC_LANES) {
    const brief = getSegmentBlueprint(lane.id)
    expect(brief.angle).toBeTruthy()
    expect(brief.guardrail).toBeTruthy()
    expect(brief.sources.length).toBeGreaterThanOrEqual(2)
    expect(SEGMENT_BLUEPRINTS[lane.id]).toBeDefined()
  }
})

test('the show bible has a complete healthy-debate scene spine', () => {
  expect(SCENE_BEATS.map(beat => beat.id)).toEqual([
    'cold-open', 'source-desk', 'tiff-challenge', 'reco-counterpoint', 'reality-check', 'close',
  ])
  expect(EDITORIAL_PRINCIPLES.length).toBeGreaterThanOrEqual(5)
  expect(EDITORIAL_PRINCIPLES.some(principle => principle.title === 'Healthy disagreement')).toBe(true)
  expect(EDITORIAL_PRINCIPLES.some(principle => principle.title === 'Source before certainty')).toBe(true)
})
