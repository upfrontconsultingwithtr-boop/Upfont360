'use client'

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { addTake, downloadTake, listTakes, readTake, removeTake, takeFileName, updateTake, videoExtension, type TakeMeta, type TakeRange } from '@/lib/take-library'
import {
  readRoughCut, renderRoughCut, roughCutCaptions, roughCutLength, ROUGH_CUT_LIMIT_SECONDS,
  ROUGH_CUT_LIMIT_SEGMENTS, ROUGH_CUT_STORAGE_KEY, type RoughSegment,
} from '@/lib/rough-cut'
import {canUseGuestClip,GUEST_STORAGE_KEY} from '@/lib/guest-roster'
import { checkedRange, inspectTakeVideo, renderTrimmedTake, supportsTrimExport, trimCaptionTrack } from '@/lib/take-edit'

const control = 'rounded-md border border-studio-border px-3 py-2 text-xs text-studio-text hover:bg-white/10 disabled:opacity-35'
const accent = control + ' bg-studio-accent/15 text-studio-accent'
const field = 'w-full rounded-md border border-studio-border bg-black/30 p-2 text-sm text-studio-text'
const pretty = (seconds: number) => Number.isFinite(seconds) ? seconds.toFixed(2) : '0.00'
const date = (ms: number) => new Date(ms).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
const megabytes = (bytes:number) => (bytes/1048576).toFixed(1) + ' MB'
const explain = (error:unknown, fallback:string) =>
  error instanceof DOMException && error.name === 'QuotaExceededError' ?
    'This browser has run out of storage. Download a copy before removing a saved take.' :
    error instanceof Error ? error.message : fallback

export default function TakeLibrary({ initialId, onClose }: { initialId?: string; onClose: () => void }) {
  const [takes,setTakes] = useState<TakeMeta[]>([])
  const [active,setActive] = useState<TakeMeta | null>(null)
  const [media,setMedia] = useState<Blob | null>(null)
  const [url,setUrl] = useState('')
  const [title,setTitle] = useState('')
  const [start,setStart] = useState('0')
  const [end,setEnd] = useState('')
  const [busy,setBusy] = useState(false)
  const [confirmDelete,setConfirmDelete] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [exportProgress,setExportProgress] = useState<number | null>(null)
  const [trimSupported,setTrimSupported] = useState(false)
  const [rough,setRough] = useState<RoughSegment[]>([])
  const [,refreshConsent]=useState(0)
  const alive = useRef(false)
  const pending = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const exportRef = useRef<AbortController | null>(null)
  const previewRef = useRef<TakeRange | null>(null)

  const openTake = async (item:TakeMeta) => {
    const allowed=canUseGuestClip(item.guest)
    const blob = allowed ? await readTake(item.id) : null
    if (allowed&&!blob) throw new Error('The video for this take is missing from this browser.')
    if (!alive.current) return
    previewRef.current = null
    setActive(item)
    setMedia(canUseGuestClip(item.guest)?(blob??null):null)
    setTitle(item.title)
    setStart(String(item.range?.start ?? 0))
    setEnd(String(item.range?.end ?? item.duration))
    setConfirmDelete(false)
    setNotice('')
  }

  useEffect(() => {
    alive.current = true
    setTrimSupported(supportsTrimExport())
    const load = async () => {
      try {
        const rows = await listTakes()
        if (!alive.current) return
        setTakes(rows)
        try {
          const ids=new Set(rows.map(t=>t.id))
          setRough(readRoughCut(localStorage.getItem(ROUGH_CUT_STORAGE_KEY)).filter(part=>ids.has(part.takeId)))
        } catch {}
        const first = rows.find(t=>t.id===initialId) ?? rows[0]
        if (first) await openTake(first)
      } catch(e) { if (alive.current) setError(explain(e,'Could not open the take library.')) }
    }
    void load()
    return () => { alive.current = false; exportRef.current?.abort() }
  },[initialId])

  useEffect(()=>{
    const sync=(event:StorageEvent)=>{
      if (event.key!==GUEST_STORAGE_KEY&&event.key!==null)return
      refreshConsent(n=>n+1)
      if (active?.guest&&!canUseGuestClip(active.guest)){
        videoRef.current?.pause()
        setMedia(null)
      }else if(active?.guest&&!media){
        void openTake(active).catch(()=>setError('The guest clip could not be reopened.'))
      }
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[active,media])

  useEffect(() => {
    if (!media) { setUrl(''); return }
    const next = URL.createObjectURL(media)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  },[media])

  const work = async (task:()=>Promise<void>) => {
    if (pending.current || exportRef.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try { await task() }
    catch(e) { if (alive.current) setError(explain(e,'Could not update the take library.')) }
    finally { pending.current = false; if (alive.current) setBusy(false) }
  }

  const importVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await work(async () => {
      if (!/\.(mp4|webm|mov)$/i.test(file.name) && !/^video\/(mp4|webm|quicktime)$/.test(file.type)) {
        throw new Error('Choose a local MP4, WebM, or browser-playable MOV video.')
      }
      if (file.size > 200 * 1048576) throw new Error('Choose a video under 200 MB.')
      const duration = await inspectTakeVideo(file)
      const record: TakeMeta = {
        id: crypto.randomUUID(), title: file.name.replace(/\.[^.]+$/,'').slice(0,100) || 'Imported take',
        createdAt: Date.now(), duration, size:file.size, type:file.type, source:'import',
      }
      await addTake(record,file)
      if (!alive.current) return
      setTakes(await listTakes())
      await openTake(record)
      setNotice('Video added to this browser.')
    })
  }

  const range = () => {
    if (!active || !start.trim() || !end.trim()) throw new Error('Enter both trim points.')
    return checkedRange(Number(start),Number(end),active.duration)
  }

  const save = () => void work(async () => {
    if (!active) return
    if (!title.trim()) throw new Error('Give this take a name.')
    const record = { ...active, title: title.trim(), range: range() }
    await updateTake(record)
    if (!alive.current) return
    setActive(record)
    setTakes(await listTakes())
    setNotice('Name and trim points saved. Original video unchanged.')
  })

  const deleteActive = () => void work(async () => {
    if (!active) return
    await removeTake(active.id)
    if (!alive.current) return
    const rows = await listTakes()
    setTakes(rows)
    changeRough(rough.filter(part=>part.takeId!==active.id))
    setConfirmDelete(false)
    if (rows[0]) await openTake(rows[0])
    else { setActive(null); setMedia(null); setTitle('') }
    setNotice('Take removed from this browser.')
  })

  const previewClip = async () => {
    const video = videoRef.current
    if (!video) return
    setError('')
    try {
      const points = range()
      previewRef.current = points
      video.currentTime = points.start
      await video.play()
    } catch(e) { previewRef.current = null; setError(explain(e,'Could not preview this trim.')) }
  }

  const currentMark = (which:'start'|'end') => {
    const mediaTime = videoRef.current?.currentTime
    if (mediaTime === undefined || !Number.isFinite(mediaTime)) return
    const value = mediaTime.toFixed(2)
    if (which === 'start') setStart(value)
    else setEnd(String(Math.min(Number(value), active?.duration ?? 0)))
  }

  const exportClip = async () => {
    if (!active || !media || exportRef.current || pending.current || !canUseGuestClip(active.guest)) return
    setError('')
    setNotice('')
    const controller = new AbortController()
    exportRef.current = controller
    setExportProgress(0)
    videoRef.current?.pause()
    try {
      const clip = await renderTrimmedTake(media,range(),controller.signal,p=>{
        if (alive.current) setExportProgress(Math.round(100*p))
      })
      if (!alive.current || controller.signal.aborted) return
      if (!canUseGuestClip(active.guest)) throw new Error('Guest permission changed during export. Nothing downloaded.')
      downloadTake(clip,takeFileName(title,'-trim'+videoExtension(clip.type)))
      setNotice('Trimmed video downloaded. Your original is still in the library.')
    } catch (e) {
      if (alive.current && !controller.signal.aborted) setError(explain(e,'Could not export this trim.'))
    } finally {
      if (exportRef.current === controller) exportRef.current = null
      if (alive.current) setExportProgress(null)
    }
  }

  const saveCaptions = (trim: boolean) => {
    setError('')
    if (!active?.captions || !canUseGuestClip(active.guest)) return
    try {
      const captions = trim ? trimCaptionTrack(active.captions,range()) : active.captions
      if (!captions) { setNotice('No caption cues fall inside this trim.'); return }
      downloadTake(new Blob([captions],{type:'application/x-subrip'}),takeFileName(title,trim?'-trim.srt':'.srt'))
    } catch(e) { setError(explain(e,'Could not export the captions.')) }
  }

  const changeRough = (next:RoughSegment[]) => {
    setRough(next)
    try { localStorage.setItem(ROUGH_CUT_STORAGE_KEY,JSON.stringify(next)) } catch {}
  }

  const addRoughSegment = () => {
    if (!active || !canUseGuestClip(active.guest)) return
    setError('')
    try {
      const next = [...rough,{id:crypto.randomUUID(),takeId:active.id,title:title.trim() || active.title,
        range:range(),captions:active.captions}]
      if(next.length>ROUGH_CUT_LIMIT_SEGMENTS||roughCutLength(next)>ROUGH_CUT_LIMIT_SECONDS)
        throw new Error('A rough cut can have up to eight clips and run up to three minutes.')
      changeRough(next)
      setNotice('Selected range added to the rough cut.')
    } catch(e) { setError(explain(e,'Could not add this clip.')) }
  }

  const moveSegment = (i:number,delta:number) => {
    const dest=i+delta
    if(dest<0||dest>=rough.length)return
    const next=[...rough]
    ;[next[i],next[dest]]=[next[dest],next[i]]
    changeRough(next)
  }

  const sourceMap=new Map(takes.map(take=>[take.id,take]))
  const roughUsable=()=>rough.every(part=>sourceMap.has(part.takeId)&&canUseGuestClip(sourceMap.get(part.takeId)?.guest))
  const exportRough = async () => {
    if (pending.current || exportRef.current || rough.length<2 || !roughUsable()) return
    const controller=new AbortController()
    exportRef.current=controller
    setExportProgress(0)
    setNotice('')
    setError('')
    videoRef.current?.pause()
    try{
      const latest=new Map((await listTakes()).map(take=>[take.id,take]))
      const usable=()=>rough.every(cut=>latest.has(cut.takeId)&&canUseGuestClip(latest.get(cut.takeId)?.guest))
      if(!usable())throw new Error('An original is missing or guest permission is no longer active. Remove blocked clips from the rough cut.')
      const parts=await Promise.all(rough.map(async cut=>{
        const blob=await readTake(cut.takeId)
        if(!blob)throw new Error('A source take was removed. Rebuild the rough cut.')
        return {media:blob,range:cut.range}
      }))
      const result=await renderRoughCut(parts,controller.signal,n=>{if(alive.current)setExportProgress(Math.round(n*100))})
      if(alive.current&&!controller.signal.aborted){
        if(!usable())throw new Error('Guest permission changed during export. Nothing downloaded.')
        downloadTake(result,takeFileName('upfront-360-rough-cut',videoExtension(result.type)))
        setNotice('Rough cut downloaded. All source takes were preserved.')
      }
    } catch(e) {
      if (alive.current&&!controller.signal.aborted) setError(explain(e,'Could not build the rough cut.'))
    } finally {
      if (exportRef.current===controller) exportRef.current=null
      if (alive.current) setExportProgress(null)
    }
  }

  const exportRoughCaptions = () => {
    if(!roughUsable())return
    const srt=roughCutCaptions(rough)
    if (!srt) {setNotice('No saved caption cues are inside the selected clip ranges.');return}
    downloadTake(new Blob([srt],{type:'application/x-subrip'}),'upfront-360-rough-cut.srt')
  }

  const mayUse=!!active&&canUseGuestClip(active.guest)
  const exporting = exportProgress !== null
  const locked = busy || exporting
  return (
    <section aria-label="Take Library" className="panel-glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-studio-border">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-studio-border p-3 sm:p-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-studio-accent">Upfront 360° · Edit bay</p>
          <h2 className="mt-1 text-xl font-semibold">Take Library</h2>
          <p className="mt-1 text-xs leading-relaxed text-studio-muted">Saved in this browser, not uploaded. Download a copy before clearing site data or moving devices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={control} type="button" disabled={locked} onClick={() => fileInput.current?.click()}>Import local video</button>
          <button className={control} type="button" disabled={locked} onClick={onClose}>Back to studio</button>
          <input type="file" ref={fileInput} accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime" aria-label="Import local take file" className="hidden" onChange={importVideo} />
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
        {error && <p className="mb-3 rounded-md border border-red-400/20 p-2 text-sm text-red-300" role="alert">{error}</p>}
        {notice && <p className="mb-3 text-sm text-studio-accent" role="status">{notice}</p>}
        {!active && <p className="p-3 text-sm text-studio-muted">No saved takes yet. Record and keep a take in the studio, or import a local video.</p>}
        {active && <div className="grid min-w-0 gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside aria-label="Saved takes" className="min-w-0 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-studio-muted">{takes.length} saved {takes.length===1?'take':'takes'}</h3>
            <div className="max-h-44 space-y-2 overflow-y-auto lg:max-h-96">
              {takes.map(item => <button type="button" key={item.id} disabled={locked} aria-pressed={item.id===active.id}
                onClick={() => void work(()=>openTake(item))}
                className={`block w-full rounded-md border p-2 text-left ${item.id===active.id?'border-studio-accent/50 bg-studio-accent/10':'border-studio-border bg-white/5'}`}>
                  <span className="block truncate text-sm">{item.title}</span>
                  <span className="block text-[11px] text-studio-muted">{pretty(item.duration)} s · {megabytes(item.size)} · {item.guest?'Guest clip':item.source==='import'?'Import':'Studio'}</span>
                  <span className="block text-[10px] text-studio-muted">{date(item.createdAt)}</span>
                </button>)}
            </div>
          </aside>
          <div className="min-w-0 space-y-3">
            {active.guest&&!mayUse&&<p role="alert" className="rounded-lg border border-amber-400/40 p-3 text-sm text-amber-200">Guest permission is not active. This clip cannot be played, trimmed, or exported here. You can still remove it from this browser.</p>}
            {media && mayUse && <>
            {url && <video key={url} ref={videoRef} src={url} controls playsInline preload="metadata"
              aria-label="Saved take preview" className="max-h-[44vh] w-full rounded-lg bg-black"
              onTimeUpdate={e => {
                const current = previewRef.current
                if (current && e.currentTarget.currentTime >= current.end) {
                  previewRef.current=null
                  e.currentTarget.pause()
                  e.currentTarget.currentTime = current.end
                }
              }} />}
            <label className="block text-xs text-studio-muted">Take name
              <input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} className={field} disabled={locked} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-studio-muted">Trim start (seconds)<input type="number" min="0" step="0.01" max={active.duration} value={start} onChange={e=>setStart(e.target.value)} className={field} disabled={locked} /></label>
                <button className={control} type="button" disabled={locked} onClick={()=>currentMark('start')}>Mark start here</button>
              </div>
              <div>
                <label className="block text-xs text-studio-muted">Trim end (seconds)<input type="number" min="0" step="0.01" max={active.duration} value={end} onChange={e=>setEnd(e.target.value)} className={field} disabled={locked} /></label>
                <button className={control} type="button" disabled={locked} onClick={()=>currentMark('end')}>Mark end here</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={accent} type="button" disabled={locked} onClick={save}>Save edit points</button>
              <button className={control} type="button" disabled={locked} onClick={()=>void previewClip()}>Preview trim</button>
              <button className={control} type="button" disabled={locked || !trimSupported} onClick={()=>void exportClip()}>Export trimmed video</button>
              <button className={control} type="button" disabled={locked} onClick={addRoughSegment}>Add range to rough cut</button>
              <button className={control} type="button" disabled={locked} onClick={()=>{if(canUseGuestClip(active.guest))downloadTake(media,takeFileName(title,videoExtension(active.type)))}}>Download original</button>
              {active.captions && <><button className={control} type="button" disabled={locked} onClick={()=>saveCaptions(false)}>Original captions</button><button className={control} type="button" disabled={locked} onClick={()=>saveCaptions(true)}>Trimmed captions</button></>}
            </div>
            {!trimSupported && <p className="text-xs text-studio-muted">This browser does not support video trim export. Original downloads still work.</p>}
            </>}
            {exporting && <div className="flex flex-wrap items-center gap-2 text-xs" role="status">
              <progress max={100} value={exportProgress} aria-label="Trim export progress" /> {exportProgress}% · Keep this tab open.
              <button className={control} type="button" onClick={()=>exportRef.current?.abort()}>Cancel export</button>
            </div>}
            {rough.length>0 && <section aria-label="Rough cut" className="rounded-lg border border-studio-border bg-white/5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Rough cut</h3>
                <span className="text-xs text-studio-muted">{rough.length} clips · {pretty(roughCutLength(rough))} seconds</span>
              </div>
              <ol className="mt-2 space-y-2">
                {rough.map((part,i)=><li key={part.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-studio-border px-2 py-1">
                  <span className="min-w-0 text-xs">{i+1}. {part.title} · {pretty(part.range.start)}–{pretty(part.range.end)} s</span>
                  <div className="flex gap-1">
                    <button type="button" className={control} disabled={locked||i===0} aria-label={`Move clip ${i+1} up`} onClick={()=>moveSegment(i,-1)}>↑</button>
                    <button type="button" className={control} disabled={locked||i===rough.length-1} aria-label={`Move clip ${i+1} down`} onClick={()=>moveSegment(i,1)}>↓</button>
                    <button type="button" className={control} disabled={locked} aria-label={`Remove clip ${i+1} from rough cut`} onClick={()=>changeRough(rough.filter(x=>x.id!==part.id))}>Remove</button>
                  </div>
                </li>)}
              </ol>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className={accent} type="button" disabled={locked||!trimSupported||rough.length<2||!roughUsable()} onClick={()=>void exportRough()}>Export rough cut video</button>
                {rough.some(part=>part.captions)&&<button className={control} type="button" disabled={locked||!roughUsable()} onClick={exportRoughCaptions}>Rough cut captions</button>}
              </div>
              {!roughUsable()&&<p className="mt-2 text-xs text-amber-300">Remove clips with missing originals or inactive guest permission before exporting.</p>}
              <p className="mt-2 text-xs text-studio-muted">The order and ranges are saved in this browser. Exports use hard cuts, without changing the source takes.</p>
            </section>}
            <div className="border-t border-studio-border pt-2">
              {confirmDelete ? <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-red-300">Remove this take from this browser? This cannot be undone.</span>
                <button className={control} type="button" onClick={deleteActive} disabled={locked}>Confirm remove</button>
                <button className={control} type="button" onClick={()=>setConfirmDelete(false)} disabled={locked}>Cancel</button>
              </div> : <button className={control} type="button" disabled={locked} onClick={()=>setConfirmDelete(true)}>Remove saved take</button>}
            </div>
          </div>
        </div>}
      </div>
    </section>
  )
}
