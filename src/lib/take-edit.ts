import type { TakeRange } from './take-library'

export function checkedRange(start: number, end: number, duration: number): TakeRange {
  if (![start,end,duration].every(Number.isFinite) || duration <= 0 || start < 0 || end > duration + 0.001 || end - start < 0.25) {
    throw new Error('Choose a start and end within the take, at least 0.25 seconds apart.')
  }
  return { start, end: Math.min(end,duration) }
}

function toMilliseconds(raw: string) {
  const m = /^(\d{2,}):(\d{2}):(\d{2}),(\d{3})$/.exec(raw)
  return m ? Number(m[1])*3600000 + Number(m[2])*60000 + Number(m[3])*1000 + Number(m[4]) : NaN
}

function stamp(raw: number) {
  const ms = Math.max(0,Math.round(raw))
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000)%60, Math.floor(ms / 1000)%60]
    .map(n => String(n).padStart(2,'0')).join(':') + ',' + String(ms%1000).padStart(3,'0')
}

export function trimCaptionTrack(srt: string, range: TakeRange): string {
  const origin = Math.round(range.start * 1000)
  const limit = Math.round(range.end * 1000)
  const cues: string[] = []
  for (const block of srt.trim().split(/\r?\n\r?\n/)) {
    const [,bounds,...text] = block.split(/\r?\n/)
    const [a,b] = bounds?.split(' --> ') ?? []
    const start = Math.max(origin,toMilliseconds(a ?? ''))
    const end = Math.min(limit,toMilliseconds(b ?? ''))
    if (!(end > start) || !text.length) continue
    cues.push(`${cues.length+1}\n${stamp(start-origin)} --> ${stamp(end-origin)}\n${text.join('\n')}`)
  }
  return cues.length ? cues.join('\n\n') + '\n' : ''
}

function waitForMedia(
  media: HTMLMediaElement, name: string, signal?: AbortSignal, timeoutMs = 12000,
): Promise<void> {
  return new Promise((resolve,reject) => {
    const cleanup = () => {
      window.clearTimeout(timer)
      media.removeEventListener(name, ok)
      media.removeEventListener('error', broken)
      signal?.removeEventListener('abort', canceled)
    }
    const ok = () => { cleanup(); resolve() }
    const broken = () => { cleanup(); reject(new Error('The browser could not read this video.')) }
    const canceled = () => { cleanup(); reject(new DOMException('Export canceled','AbortError')) }
    const timer = window.setTimeout(broken,timeoutMs)
    media.addEventListener(name,ok,{once:true})
    media.addEventListener('error',broken,{once:true})
    signal?.addEventListener('abort',canceled,{once:true})
    if (signal?.aborted) canceled()
  })
}

export async function inspectTakeVideo(blob: Blob): Promise<number> {
  const url = URL.createObjectURL(blob)
  const media = document.createElement('video')
  try {
    media.preload = 'metadata'
    const read = waitForMedia(media,'loadedmetadata')
    media.src = url
    await read
    if (!media.videoWidth || !media.videoHeight) throw new Error('Choose a file with a video track.')
    if (!Number.isFinite(media.duration)) {
      const { Input, BlobSource, ALL_FORMATS } = await import('mediabunny')
      const input = new Input({source:new BlobSource(blob),formats:ALL_FORMATS})
      try {
        const duration = await input.computeDuration()
        if (Number.isFinite(duration) && duration >= 0.25) return duration
      } finally { input.dispose() }
      throw new Error('This video does not report a usable duration. Try an MP4 or finalized WebM file.')
    }
    if (media.duration < 0.25) throw new Error('Choose a take at least 0.25 seconds long.')
    return media.duration
  } finally { media.removeAttribute('src'); media.load(); URL.revokeObjectURL(url) }
}

export function supportsTrimExport() {
  return typeof VideoEncoder === 'function' && typeof VideoDecoder === 'function'
}

/** Offline browser-only conversion. No server, mic permission or new media
 * playback session. Length is bounded to keep device memory use reasonable. */
export async function renderTrimmedTake(blob: Blob, range: TakeRange, signal: AbortSignal, onProgress: (p:number)=>void): Promise<Blob> {
  if (!supportsTrimExport()) throw new Error('This browser cannot export trims. You can still download the original take.')
  if (range.end - range.start > 300) throw new Error('Choose a trim no longer than five minutes.')
  if (signal.aborted) throw new DOMException('Export canceled','AbortError')
  const { Input, Output, BlobSource, BufferTarget, WebMOutputFormat, Mp4OutputFormat, Conversion, ALL_FORMATS } = await import('mediabunny')
  const input = new Input({source:new BlobSource(blob),formats:ALL_FORMATS})
  try {
    const [video,audio,duration] = await Promise.all([
      input.getPrimaryVideoTrack(),input.getPrimaryAudioTrack(),input.computeDuration(),
    ])
    if (!video) throw new Error('This file has no video track.')
    const cut = checkedRange(range.start,Math.min(duration,range.end),duration)
    const formats = blob.type.includes('mp4') || blob.type.includes('quicktime')
      ? [new Mp4OutputFormat(),new WebMOutputFormat()]
      : [new WebMOutputFormat(),new Mp4OutputFormat()]
    for (const format of formats) {
      if (signal.aborted) throw new DOMException('Export canceled','AbortError')
      const target = new BufferTarget()
      const output = new Output({format,target})
      const conversion = await Conversion.init({
        input,output,trim:cut,tags:{},showWarnings:false,
        video:{bitrate:3_500_000},audio:{bitrate:128_000},
      })
      // A video-only file is allowed, but never silently discard existing audio.
      if (!conversion.isValid || !conversion.utilizedTracks.includes(video) ||
          (audio && !conversion.utilizedTracks.includes(audio))) {
        await conversion.cancel().catch(()=>{})
        continue
      }
      const cancel = () => { void conversion.cancel().catch(()=>{}) }
      signal.addEventListener('abort',cancel,{once:true})
      try {
        if (signal.aborted) throw new DOMException('Export canceled','AbortError')
        conversion.onProgress = progress=>onProgress(Math.max(0,Math.min(1,progress)))
        await conversion.execute()
        if (signal.aborted) throw new DOMException('Export canceled','AbortError')
        if (!target.buffer?.byteLength) throw new Error('Nothing was saved from this trim.')
        return new Blob([target.buffer],{type:format instanceof Mp4OutputFormat?'video/mp4':'video/webm'})
      } finally {
        signal.removeEventListener('abort',cancel)
        if (conversion.state !== 'done') await conversion.cancel().catch(()=>{})
      }
    }
    throw new Error('This browser does not have compatible video and sound encoders. Download the original or try Chrome on a computer.')
  } finally { input.dispose() }
}
