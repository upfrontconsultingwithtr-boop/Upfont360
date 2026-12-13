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
