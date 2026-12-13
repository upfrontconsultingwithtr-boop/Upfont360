import { fitEpisodeToAudio } from '../lib/episode-audio-timing'
import { makeEpisodeSrt } from '../lib/episode-captions'
import { createEpisodePilotScene, directorDialogue, makePilotDraft, readDirectorDraft, sameDirectorDialogue } from '../lib/episode-pilot-scene'

test('builds the stage from the selected line order, camera and cast', () => {
  const draft = makePilotDraft()
  draft.title = 'Custom Show'
  draft.lines = [{speaker:'reco', text:' First line. ', shot:'closeup-reco', emotion:'warm', intent:'open'}, draft.lines[0]]
  const checked = readDirectorDraft(draft)
  const stage = createEpisodePilotScene(checked)
  expect(stage.title).toBe('Custom Show')
  expect(stage.turns.map(t=>t.speaker)).toEqual(['reco','tiff'])
  expect(stage.turns[0].camera[0].shot).toBe('closeup-reco')
  expect(directorDialogue(checked)[0]).toEqual({speaker:'reco',text:'First line.'})
})

test('rejects empty dialogue, blank title, and unknown shots', () => {
  const draft = makePilotDraft()
  expect(()=>readDirectorDraft({...draft,title:'   '})).toThrow()
  expect(()=>readDirectorDraft({...draft,lines:[]})).toThrow()
  expect(()=>readDirectorDraft({...draft,lines:[{...draft.lines[0],shot:'invalid'}]})).toThrow()
})

test('camera and mood changes keep voice compatibility; text and order changes do not', () => {
  const original = makePilotDraft()
  const draft = makePilotDraft()
  draft.lines[0].shot='closeup-tiff'
  draft.lines[0].emotion='concerned'
  expect(sameDirectorDialogue(original,draft)).toBe(true)
  draft.lines[0].text='Edited dialogue.'
  expect(sameDirectorDialogue(original,draft)).toBe(false)
  expect(sameDirectorDialogue(original,{...original,lines:[...original.lines].reverse()})).toBe(false)
})

test('exports measured, ordered speaker captions without voice data', () => {
  const draft = makePilotDraft()
  draft.lines = [draft.lines[0],{...draft.lines[1],speaker:'reco',text:'A second\nline.'}]
  const base = createEpisodePilotScene(draft)
  const fitted = fitEpisodeToAudio(base, {'episode-pilot-1': 920, 'episode-pilot-2': 1250})
  const srt = makeEpisodeSrt(fitted)
  expect(srt).toContain('1\n00:00:00,500 --> 00:00:01,420\nTiff:')
  expect(srt).toContain('2\n00:00:01,940 --> 00:00:03,190\nReco: A second line.')
  expect(srt).not.toContain('blob:')
})

test('authored pause and live duration are reflected in the rundown',()=>{
  const draft=makePilotDraft()
  draft.lines[0].liveLengthMs=5000
  draft.lines[0].pauseAfterMs=700
  const base=createEpisodePilotScene(readDirectorDraft(draft))
  expect(base.turns[0].duration).toBe(5000)
  expect(base.turns[1].startTime).toBe(6200)
})
