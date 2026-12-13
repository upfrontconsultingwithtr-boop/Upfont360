import { checkedRange, trimCaptionTrack } from './take-edit'
import type { TakeRange } from './take-library'

export interface RoughSegment {
  id:string
  takeId:string
  title:string
  range:TakeRange
  captions?:string
}

export const ROUGH_CUT_LIMIT_SECONDS = 180
export const ROUGH_CUT_LIMIT_SEGMENTS = 8
export const ROUGH_CUT_STORAGE_KEY = 'upfront360.rough-cut.v1'

export function roughCutLength(cuts:ReadonlyArray<Pick<RoughSegment,'range'>>) {
  return cuts.reduce((seconds,part)=>seconds+part.range.end-part.range.start,0)
}

export function readRoughCut(raw:string|null): RoughSegment[] {
  if (!raw) return []
  const rows:unknown = JSON.parse(raw)
  if (!Array.isArray(rows)) return []
  const ids=new Set<string>()
  const result:RoughSegment[]=[]
  for (const row of rows.slice(0,ROUGH_CUT_LIMIT_SEGMENTS)) {
    if (!row || typeof row.id!=='string' || ids.has(row.id) || typeof row.takeId!=='string' || typeof row.title!=='string' ||
        !Number.isFinite(row.range?.start)||!Number.isFinite(row.range?.end)||row.range.start<0||row.range.end-row.range.start<0.25) continue
    if (roughCutLength(result)+row.range.end-row.range.start>ROUGH_CUT_LIMIT_SECONDS) break
    result.push({id:row.id,takeId:row.takeId,title:row.title.slice(0,100),range:{start:row.range.start,end:row.range.end},
      ...(typeof row.captions==='string'&&row.captions.length<60_000?{captions:row.captions}:{})})
    ids.add(row.id)
  }
  return result
}

function shiftSrt(value:string,offsetMs:number) {
  return value.replace(/(\d{2,}):(\d{2}):(\d{2}),(\d{3})/g,(_,h,m,s,ms)=>{
    const t=Number(h)*3600000+Number(m)*60000+Number(s)*1000+Number(ms)+offsetMs
    return [Math.floor(t/3600000),Math.floor(t/60000)%60,Math.floor(t/1000)%60]
      .map(n=>String(n).padStart(2,'0')).join(':')+','+String(t%1000).padStart(3,'0')
  })
}

export function roughCutCaptions(segments:ReadonlyArray<RoughSegment>):string {
  let offset=0
  let index=0
  const blocks:string[]=[]
  for (const segment of segments) {
    const adjusted=segment.captions ? trimCaptionTrack(segment.captions,segment.range).trim() : ''
    for (const block of adjusted ? adjusted.split('\n\n'):[]) {
      const [,timing,...caption]=block.split('\n')
      blocks.push(`${++index}\n${shiftSrt(timing,Math.round(offset*1000))}\n${caption.join('\n')}`)
    }
    offset+=segment.range.end-segment.range.start
  }
  return blocks.length?blocks.join('\n\n')+'\n':''
}

export async function renderRoughCut(
  cuts:Array<{media:Blob;range:TakeRange}>,
  signal:AbortSignal,onProgress:(n:number)=>void,
):Promise<Blob> {
  const total=roughCutLength(cuts)
  if (cuts.length<2||cuts.length>ROUGH_CUT_LIMIT_SEGMENTS||total>ROUGH_CUT_LIMIT_SECONDS+0.0001)
    throw new Error('Build a rough cut from 2–8 clips, up to three minutes total.')
  const check=()=>{if(signal.aborted)throw new DOMException('Rough cut canceled','AbortError')}
  check()
  const lib=await import('mediabunny')
  const inputs=cuts.map(c=>new lib.Input({source:new lib.BlobSource(c.media),formats:lib.ALL_FORMATS}))
  let output:InstanceType<typeof lib.Output>|undefined
  const cancel=()=>{for(const input of inputs)input.dispose();if(output)void output.cancel().catch(()=>{})}
  signal.addEventListener('abort',cancel,{once:true})
  try {
    const tracks=await Promise.all(inputs.map(async(input,i)=>{
      const [video,audio,duration]=await Promise.all([input.getPrimaryVideoTrack(),input.getPrimaryAudioTrack(),input.computeDuration()])
      if (!video) throw new Error(`Clip ${i+1} has no video track.`)
      return {video,audio,cut:checkedRange(cuts[i].range.start,Math.min(duration,cuts[i].range.end),duration),
        first:await video.getFirstTimestamp()}
    }))
    const hasAudio=tracks.some(track=>track.audio)
    const w=960,h=540,fps=24,rate=48000
    const useMp4=await lib.canEncodeVideo('avc',{width:w,height:h,bitrate:3_000_000})&&
      (!hasAudio||await lib.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:rate,bitrate:128000}))
    if(!useMp4 && (!await lib.canEncodeVideo('vp8',{width:w,height:h,bitrate:3_000_000}) ||
        (hasAudio && !await lib.canEncodeAudio('opus',{numberOfChannels:2,sampleRate:rate,bitrate:128000})))) {
      throw new Error('This browser does not have encoders for rough-cut export. Your source takes are unchanged.')
    }
    check()
    const target=new lib.BufferTarget()
    output=new lib.Output({format:useMp4?new lib.Mp4OutputFormat():new lib.WebMOutputFormat(),target})
    const videoSource=new lib.VideoSampleSource({codec:useMp4?'avc':'vp8',bitrate:3_000_000})
    const audioSource=hasAudio?new lib.AudioBufferSource({codec:useMp4?'aac':'opus',bitrate:128000}):null
    // Cuts can fall between frame boundaries. Declaring a constant frame rate
    // snaps samples onto the same timestamp on either side of a cut.
    output.addVideoTrack(videoSource)
    if(audioSource) output.addAudioTrack(audioSource)
    await output.start()
    let doneVideo=0,doneAudio=0
    const report=()=>onProgress(Math.min(.99,(doneVideo+(audioSource?doneAudio:doneVideo))/(2*total)))
    const writeVideo=async()=>{
      let position=0
      for(const clip of tracks){
        check()
        const seconds=clip.cut.end-clip.cut.start
        const sink=new lib.CanvasSink(clip.video,{width:w,height:h,fit:'contain',poolSize:2})
        const count=Math.max(1,Math.ceil((seconds-0.001)*fps))
        const times=Array.from({length:count},(_,n)=>Math.min(clip.cut.end-0.000001,Math.max(clip.first,clip.cut.start+n/fps)))
        let n=0
        for await(const frame of sink.canvasesAtTimestamps(times)){
          check()
          if(!frame)throw new Error('Could not decode a video frame in the rough cut.')
          const at=n/fps
          const sample=new lib.VideoSample(frame.canvas,{timestamp:position+at,duration:Math.min(1/fps,seconds-at)})
          try{await videoSource.add(sample,n===0?{keyFrame:true}:undefined)}finally{sample.close()}
          n++;doneVideo=position+Math.min(seconds,n/fps);report()
        }
        position+=seconds
      }
      videoSource.close()
    }
    const writeAudio=async()=>{
      if(!audioSource)return
      for(const clip of tracks){
        check()
        const seconds=clip.cut.end-clip.cut.start
        const offline=new OfflineAudioContext(2,Math.max(1,Math.round(seconds*rate)),rate)
        if(clip.audio){
          const sink=new lib.AudioBufferSink(clip.audio)
          const schedule=(piece:{timestamp:number;buffer:AudioBuffer})=>{
            const a=Math.max(clip.cut.start,piece.timestamp)
            const b=Math.min(clip.cut.end,piece.timestamp+piece.buffer.duration)
            if (b-a<=0.00001) return
            const source=offline.createBufferSource()
            source.buffer=piece.buffer
            source.connect(offline.destination)
            source.start(a-clip.cut.start,a-piece.timestamp,b-a)
          }
          const first=await sink.getBuffer(clip.cut.start)
          if(first)schedule(first)
          for await(const piece of sink.buffers(clip.cut.start,clip.cut.end)){
            check()
            if(!first||piece.timestamp>first.timestamp+0.000001)schedule(piece)
          }
        }
        const audioBuffer=await offline.startRendering()
        check()
        await audioSource.add(audioBuffer)
        doneAudio+=seconds;report()
      }
      audioSource.close()
    }
    const guarded=async(task:()=>Promise<void>)=>{try{await task()}catch(error){cancel();throw error}}
    const results=await Promise.allSettled([guarded(writeVideo),guarded(writeAudio)])
    check()
    const failed=results.find((r):r is PromiseRejectedResult=>r.status==='rejected')
    if(failed)throw failed.reason
    await output.finalize()
    if(!target.buffer?.byteLength)throw new Error('Nothing was saved from the rough cut.')
    onProgress(1)
    return new Blob([target.buffer],{type:useMp4?'video/mp4':'video/webm'})
  } finally {
    signal.removeEventListener('abort',cancel)
    if(output&&output.state!=='finalized')await output.cancel().catch(()=>{})
    for(const input of inputs)input.dispose()
  }
}
