import { checkedRange, trimCaptionTrack } from '../lib/take-edit'
import { takeFileName, videoExtension } from '../lib/take-library'

test('trim rejects invalid markers and preserves a valid source range', () => {
  expect(checkedRange(0.25,3.4,10)).toEqual({start:0.25,end:3.4})
  for (const [a,b] of [[-1,5],[4,3],[1,1.1],[1,20],[NaN,2]]) expect(()=>checkedRange(a,b,10)).toThrow()
})

test('trim captions clips overlaps, drops out-of-range cues and rebases to zero', () => {
  const original='1\n00:00:00,500 --> 00:00:02,000\nTiff: Start\n\n2\n00:00:03,500 --> 00:00:04,200\nReco: Reply\n\n3\n00:00:07,999 --> 00:00:08,200\nTiff: Outside\n'
  expect(trimCaptionTrack(original,{start:1.2,end:4})).toBe(
    '1\n00:00:00,000 --> 00:00:00,800\nTiff: Start\n\n2\n00:00:02,300 --> 00:00:02,800\nReco: Reply\n')
  expect(trimCaptionTrack(original,{start:15,end:16})).toBe('')
  expect(original).toContain('Outside')
})

test('download names are filesystem-friendly and retain the actual container', () => {
  expect(takeFileName('Tiff & Reco / Pilot','-trim.srt')).toBe('tiff-reco-pilot-trim.srt')
  expect(videoExtension('video/mp4;codecs=avc1')).toBe('.mp4')
  expect(videoExtension('video/quicktime')).toBe('.mov')
  expect(videoExtension('')).toBe('.video')
})
