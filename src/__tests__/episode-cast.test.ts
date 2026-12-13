import { liveWindows, splitEpisodeCast } from '../lib/episode-cast'
import { createEpisodePilotScene } from '../lib/episode-pilot-scene'

test('a solo host only needs local voice clips for the other host', () => {
  const pilot = createEpisodePilotScene()
  for (const [mode,active,recorded] of [['tiff-live','tiff','reco'],['reco-live','reco','tiff']] as const) {
    const cast = splitEpisodeCast(pilot,mode)
    expect(cast.live.every(turn=>turn.speaker===active)).toBe(true)
    expect(cast.recorded.every(turn=>turn.speaker===recorded)).toBe(true)
    expect(cast.live.length+cast.recorded.length).toBe(pilot.turns.length)
  }
})

test('live microphone windows match only scripted live turns', () => {
  const pilot = createEpisodePilotScene()
  expect(liveWindows(pilot,'ai-duo')).toEqual([])
  expect(splitEpisodeCast(pilot,'live-duo').recorded).toEqual([])
  const firstReco=pilot.turns.find(t=>t.speaker==='reco')!
  expect(liveWindows(pilot,'reco-live')[0]).toEqual({start:firstReco.startTime,end:firstReco.startTime+firstReco.duration})
})

test('live casts get a presenter count-in without moving the all-AI edit', () => {
  const base=createEpisodePilotScene()
  const {withLiveCountIn}=require('../lib/episode-cast') as typeof import('../lib/episode-cast')
  const live=withLiveCountIn(base,'tiff-live')
  expect(live.turns[0].startTime).toBe(3000)
  expect(live.turns[1].startTime).toBe(base.turns[1].startTime+2500)
  expect(live.totalDuration).toBe(base.totalDuration+2500)
  expect(withLiveCountIn(base,'ai-duo')).toBe(base)
})
