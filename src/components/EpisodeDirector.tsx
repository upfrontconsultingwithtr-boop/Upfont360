'use client'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  DIRECTOR_MOODS, DIRECTOR_SHOTS, MAX_DIRECTOR_LINES, directorDialogue,
  makePilotDraft, readDirectorDraft, type DirectorDraft, type DirectorLine,
} from '@/lib/episode-pilot-scene'

const btn = 'rounded-md border border-studio-border px-3 py-2 text-xs text-studio-text hover:bg-white/10 disabled:opacity-35'
const field = 'w-full rounded-md border border-studio-border bg-black/30 p-2 text-sm text-studio-text'
const shotName = { wide: 'Two-shot', 'closeup-tiff': 'Tiff close-up', 'closeup-reco': 'Reco close-up' }

function downloadJson(name: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function EpisodeDirector({ initial, onApply, onClose }: {
  initial: DirectorDraft
  onApply: (value: DirectorDraft) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      localStorage.setItem('upfront360.director.autosave', JSON.stringify(draft))
      setSavedAt(Date.now())
    }, 220)
    return () => window.clearTimeout(timer)
  }, [draft])
  const edit = (i: number, patch: Partial<DirectorLine>) =>
    setDraft(d => ({ ...d, lines: d.lines.map((line, n) => n === i ? { ...line, ...patch } : line) }))
  const move = (i: number, offset: number) => {
    setDraft(d => {
      const lines = [...d.lines]
      const target = i + offset
      if (target < 0 || target >= lines.length) return d
      ;[lines[i], lines[target]] = [lines[target], lines[i]]
      return { ...d, lines }
    })
  }
  const withValidDraft = (action: (value: DirectorDraft) => void) => {
    try { action(readDirectorDraft(draft)); setError('') }
    catch(e) { setError(e instanceof Error ? e.message : 'Could not use this episode draft.') }
  }
  const importDraft = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      if (file.size > 100_000) throw new Error('Choose an Upfront 360 draft smaller than 100 KB.')
      setDraft(readDirectorDraft(JSON.parse(await file.text())))
      setError('')
    } catch(e) {
      setError(e instanceof SyntaxError ? 'That file is not an Upfront 360 draft.' :
        e instanceof Error ? e.message : 'Could not open this draft.')
    }
  }

  return (
    <section aria-label="Episode Director" className="panel-glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-studio-border">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-studio-border p-3 sm:p-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-studio-accent">Upfront 360° · Private Studio</p>
          <h2 className="mt-1 text-xl font-semibold">Episode Director</h2>
          <p className="mt-1 text-sm text-studio-muted">Write, cast and cue each line. Apply to rehearse it on your stage.</p>
        </div>
        <button type="button" className={btn} onClick={onClose}>Close editor</button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
        <label className="block text-xs text-studio-muted">Episode title
          <input className={`${field} mt-1`} value={draft.title} maxLength={100} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} />
        </label>
        {draft.lines.map((line, i) => (
          <fieldset key={i} className="rounded-lg border border-studio-border bg-white/5 p-3">
            <legend className="px-1 text-xs font-semibold text-studio-accent">Line {i + 1}</legend>
            <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="text-xs text-studio-muted">Host<select aria-label={`Host for line ${i + 1}`} value={line.speaker} onChange={e => edit(i, { speaker: e.target.value as DirectorLine['speaker'] })} className={field}><option value="tiff">Tiff</option><option value="reco">Reco</option></select></label>
              <label className="text-xs text-studio-muted">Camera<select aria-label={`Camera for line ${i + 1}`} value={line.shot} onChange={e => edit(i, { shot: e.target.value as DirectorLine['shot'] })} className={field}>{DIRECTOR_SHOTS.map(s => <option key={s} value={s}>{shotName[s]}</option>)}</select></label>
              <label className="text-xs text-studio-muted">Mood<select aria-label={`Mood for line ${i + 1}`} value={line.emotion} onChange={e => edit(i, { emotion: e.target.value as DirectorLine['emotion'] })} className={field}>{DIRECTOR_MOODS.map(m => <option key={m} value={m}>{m}</option>)}</select></label>
            </div>
            <textarea aria-label={`Dialogue for line ${i + 1}`} rows={2} maxLength={600} value={line.text} onChange={e => edit(i, { text: e.target.value })} className={field} />
            <details className="mt-2 rounded-md border border-studio-border px-2 py-1">
              <summary className="cursor-pointer text-xs text-studio-muted">Timing and pauses</summary>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs text-studio-muted">Live line length (seconds)
                  <input aria-label={`Live length for line ${i+1}`} type="number" min="0.5" max="30" step="0.1" placeholder="Auto"
                    value={line.liveLengthMs===undefined?'':line.liveLengthMs/1000}
                    onChange={e=>edit(i,{liveLengthMs:e.target.value===''?undefined:Number(e.target.value)*1000})} className={field} />
                </label>
                <label className="text-xs text-studio-muted">Pause after (seconds)
                  <input aria-label={`Pause after line ${i+1}`} type="number" min="0" max="3" step="0.1" placeholder="0.3"
                    value={line.pauseAfterMs===undefined?'':line.pauseAfterMs/1000}
                    onChange={e=>edit(i,{pauseAfterMs:e.target.value===''?undefined:Number(e.target.value)*1000})} className={field} />
                </label>
              </div>
              <p className="mt-1 text-xs text-studio-muted">AI lines use the length of their imported audio.</p>
            </details>
            <div className="mt-1 flex justify-end gap-1">
              <button type="button" className={btn} aria-label={`Move line ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className={btn} aria-label={`Move line ${i + 1} down`} disabled={i === draft.lines.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className={btn} aria-label={`Remove line ${i + 1}`} disabled={draft.lines.length < 2} onClick={() => setDraft(d => ({ ...d, lines: d.lines.filter((_, n) => n !== i) }))}>Remove</button>
            </div>
          </fieldset>
        ))}
        <button type="button" className={btn} disabled={draft.lines.length >= MAX_DIRECTOR_LINES} onClick={() => setDraft(d => ({ ...d, lines: [...d.lines, { speaker: d.lines.at(-1)?.speaker === 'tiff' ? 'reco' : 'tiff', text: '', shot: 'wide', emotion: 'warm', intent: 'custom' }] }))}>Add dialogue line</button>
      </div>
      <footer className="space-y-2 border-t border-studio-border p-3">
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${btn} bg-studio-accent/20 font-semibold text-studio-accent`} onClick={() => withValidDraft(onApply)}>Apply to studio</button>
          <button type="button" className={btn} onClick={() => withValidDraft(d => downloadJson('upfront-360-episode-draft.json', d))}>Save draft file</button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()}>Open draft file</button>
          <button type="button" className={btn} onClick={() => withValidDraft(d => downloadJson('upfront-360-dialogue.json', directorDialogue(d)))}>Export dialogue for voices</button>
          <button type="button" className={btn} onClick={() => { setDraft(makePilotDraft()); setError('') }}>Load sample</button>
          <input ref={fileRef} aria-label="Open episode draft JSON" type="file" accept=".json,application/json" onChange={importDraft} className="hidden" />
        </div>
        <p className="text-xs text-studio-muted">Drafts stay in this browser. New dialogue needs matching local voice files to record. {savedAt ? <span className="text-studio-accent" aria-live="polite">Autosaved locally · {new Date(savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span> : 'Autosaving…'}</p>
      </footer>
    </section>
  )
}
