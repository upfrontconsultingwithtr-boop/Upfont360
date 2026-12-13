import { createEpisodePilotScene } from '../lib/episode-pilot-scene'
import { fitEpisodeToAudio } from '../lib/episode-audio-timing'

test('measured durations move the next turn and keep the original pause', () => {
  const manifest = createEpisodePilotScene()
  const [first, second] = manifest.turns
  const gap = second.startTime - first.startTime - first.duration
  const fitted = fitEpisodeToAudio(manifest, { [first.id]: 7200, [second.id]: 1500 })
  expect(fitted.turns[0].audio.duration).toBe(7200)
  expect(fitted.turns[0].transcript.at(-1)?.end).toBe(7200)
  expect(fitted.turns[1].startTime).toBe(first.startTime + 7200 + 220 + gap)
  expect(fitted.turns[2].startTime).toBeGreaterThanOrEqual(fitted.turns[1].startTime + 1500)
  expect(manifest.turns[1]).toBe(second)
  expect(fitted.turns.every((turn,i) => i === 0 || turn.startTime >= fitted.turns[i-1].startTime + fitted.turns[i-1].duration)).toBe(true)
  expect(fitted.totalDuration).toBeGreaterThan(fitted.turns.at(-1)!.startTime + fitted.turns.at(-1)!.audio.duration)
})

test('unmeasured or invalid durations preserve the rehearsal estimates', () => {
  const manifest = createEpisodePilotScene()
  expect(fitEpisodeToAudio(manifest, {})).toBe(manifest)
  const [first] = manifest.turns
  expect(fitEpisodeToAudio(manifest, { [first.id]: Infinity }).turns[0]).toEqual(first)
})
