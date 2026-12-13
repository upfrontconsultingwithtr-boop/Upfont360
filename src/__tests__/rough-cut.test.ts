import {readRoughCut,roughCutCaptions,roughCutLength,type RoughSegment} from '../lib/rough-cut'

const first:RoughSegment={
 id:'a',takeId:'take-one',title:'First',range:{start:1,end:2.5},
 captions:'1\n00:00:01,100 --> 00:00:01,500\nTiff: First\n',
}
const second:RoughSegment={
 id:'b',takeId:'take-two',title:'Second',range:{start:2,end:4},
 captions:'1\n00:00:03,000 --> 00:00:04,100\nReco: Second\n',
}

test('restores a bounded and ordered sequence of saved ranges',()=>{
 expect(readRoughCut(JSON.stringify([second,null,first,second]))).toEqual([second,first])
 expect(roughCutLength([second,first])).toBe(3.5)
 expect(readRoughCut(JSON.stringify([{...first,range:{start:0,end:400}}]))).toEqual([])
})

test('rebuilds caption offsets in the assembly order',()=>{
 expect(roughCutCaptions([second,first])).toEqual(
  '1\n00:00:01,000 --> 00:00:02,000\nReco: Second\n\n2\n00:00:02,100 --> 00:00:02,500\nTiff: First\n')
 expect(roughCutCaptions([first,second])).not.toEqual(roughCutCaptions([second,first]))
})
