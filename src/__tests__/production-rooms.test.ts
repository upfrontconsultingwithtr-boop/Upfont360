import {isProductionRoom,PRODUCTION_ROOMS} from '../lib/production-rooms'
import {createSegmentRundown,SEGMENT_CATALOG} from '../lib/segment-catalog'
import {EDITORIAL_PILOTS} from '../lib/editorial-pilots'
import {readDirectorDraft} from '../lib/episode-pilot-scene'

test('all four workspaces have unique stable routes',()=>{
 expect(new Set(PRODUCTION_ROOMS.map(room=>room.id)).size).toBe(4)
 expect(isProductionRoom('director')).toBe(true)
 expect(isProductionRoom('typo')).toBe(false)
})
test('all editorial formats have guest cues and current news never auto-clears',()=>{
 expect(new Set(SEGMENT_CATALOG.map(segment=>segment.id)).size).toBe(12)
 for(const segment of SEGMENT_CATALOG){
  const rundown=createSegmentRundown(segment.id,{sourceNotes:'Producer only'})
  expect(rundown.guestPrompt.length).toBeGreaterThan(4)
  expect(rundown.lines.some(line=>line.text.includes('Producer only'))).toBe(false)
  expect(rundown.state).toBe(segment.id==='top-news'?'editorial-hold':'draft')
 }
})
test('all five full editorial pilots are valid studio drafts with both hosts',()=>{
 expect(Object.keys(EDITORIAL_PILOTS)).toHaveLength(5)
 for(const draft of Object.values(EDITORIAL_PILOTS)){
  expect(readDirectorDraft(draft).lines.length).toBeGreaterThan(6)
  expect(new Set(draft.lines.map(line=>line.speaker))).toEqual(new Set(['tiff','reco']))
 }
})
