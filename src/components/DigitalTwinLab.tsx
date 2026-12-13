'use client'
import { useEffect, useState } from 'react'
import { DIGITAL_TWIN_ENGINE, DIGITAL_TWIN_MODES, DIGITAL_TWIN_PIPELINE } from '@/lib/digital-twin-engine'
import { formatReferenceSize, inspectTwinReference, type TwinReferenceMeta } from '@/lib/twin-reference-vault'
import { deleteTwinReference, listTwinReferences, readTwinReference, saveTwinReference, type StoredTwinReference } from '@/lib/twin-reference-storage'

export default function DigitalTwinLab() {
  const [references, setReferences] = useState<StoredTwinReference[]>([])
  const [notice, setNotice] = useState('Private references are stored in this browser only. Nothing is uploaded.')
  const [busy, setBusy] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [preview, setPreview] = useState<StoredTwinReference | null>(null)

  async function refreshVault() {
    try { setReferences(await listTwinReferences()) }
    catch { setNotice('This browser could not open local storage. Your file was not uploaded.') }
  }
  useEffect(() => { void refreshVault() }, [])
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  async function addReference(file?: File) {
    if (!file) return
    const meta = inspectTwinReference(file)
    if (meta.state !== 'ready') { setNotice('Unsupported file type. Choose audio, video, or image media.'); return }
    setBusy(true)
    try {
      await saveTwinReference(file)
      await refreshVault()
      setNotice(`Saved “${file.name}” to this browser's private reference vault. No network upload was made.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save this reference locally.')
    } finally { setBusy(false) }
  }
  async function openPreview(item: StoredTwinReference) {
    try {
      const blob = await readTwinReference(item.id)
      if (!blob) throw new Error('The local reference could not be found.')
      setPreviewUrl(current => { if (current) URL.revokeObjectURL(current); return URL.createObjectURL(blob) })
      setPreview(item)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Preview unavailable.') }
  }
  async function downloadReference(item: StoredTwinReference) {
    try {
      const blob = await readTwinReference(item.id)
      if (!blob) throw new Error('The local reference could not be found.')
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = item.name
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice(`Downloaded “${item.name}” from this browser's private vault.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not download this local reference.')
    }
  }

  async function removeReference(item: StoredTwinReference) {
    if (!window.confirm(`Remove “${item.name}” from this browser's private vault?`)) return
    try {
      await deleteTwinReference(item.id)
      if (preview?.id === item.id) { setPreview(null); setPreviewUrl(current => { if (current) URL.revokeObjectURL(current); return '' }) }
      await refreshVault()
      setNotice(`Removed “${item.name}” from this browser's local vault.`)
    } catch { setNotice('Could not remove this reference from local storage.') }
  }

  return <section className="mx-auto w-full max-w-6xl space-y-4 p-4" aria-label="Digital Twin Engine">
    <div className="rounded-xl border border-studio-border bg-black/25 p-5">
      <p className="hub-kicker">PRIVATE PERFORMANCE LAB · LOCAL ONLY</p>
      <h2 className="mt-1 text-2xl text-studio-text">{DIGITAL_TWIN_ENGINE.name}</h2>
      <p className="mt-2 max-w-3xl text-sm text-studio-muted">The engine connects approved Tiff and Reco references to the cinematic studio. Original recordings stay outside Firebase and GitHub.</p>
      <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-studio-muted"><span className="rounded border border-studio-accent/40 px-2 py-1 text-studio-accent">BROWSER-LOCAL VAULT</span><span className="rounded border border-studio-border px-2 py-1">TWO HOST PROFILES</span><span className="rounded border border-studio-border px-2 py-1">GUEST READY</span></div>
    </div>
    <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
      <div className="rounded-xl border border-studio-border bg-black/20 p-4">
        <p className="hub-kicker">ENGINE PIPELINE</p>
        <div className="mt-3 grid gap-2">{DIGITAL_TWIN_PIPELINE.map((step, index) => <article key={step.id} className="flex gap-3 rounded-lg border border-studio-border/70 bg-black/20 p-3"><span className="text-xs text-studio-accent">0{index + 1}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-studio-text">{step.label}</strong><span className="text-[10px] uppercase tracking-wider text-studio-muted">{step.state}</span></div><p className="mt-1 text-xs text-studio-muted">{step.detail}</p></div></article>)}</div>
      </div>
      <div className="space-y-4">
        <div className="rounded-xl border border-studio-border bg-black/20 p-4">
          <p className="hub-kicker">PRIVATE REFERENCE VAULT</p>
          <p role="status" className="mt-2 text-xs text-studio-muted">{notice}</p>
          <label className="mt-3 inline-flex cursor-pointer rounded border border-studio-accent/50 px-3 py-2 text-xs text-studio-accent">{busy ? 'SAVING LOCALLY…' : 'ADD PRIVATE REFERENCE'}<input className="sr-only" type="file" accept="audio/*,video/*,image/*" disabled={busy} onChange={event => { void addReference(event.target.files?.[0]); event.currentTarget.value = '' }} /></label>
          <p className="mt-2 text-[10px] text-studio-muted">Files remain on this browser profile. Browser storage is not encrypted by this app. Do not use a shared device for sensitive recordings.</p>
          <div className="mt-4 space-y-2">{references.length === 0 ? <p className="rounded-lg border border-dashed border-studio-border p-3 text-xs text-studio-muted">No saved references in this browser yet.</p> : references.map(item => <article key={item.id} className="rounded-lg border border-studio-border/70 p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><strong className="block truncate text-xs text-studio-text">{item.name}</strong><p className="mt-1 text-[10px] text-studio-muted">{item.kind.toUpperCase()} · {formatReferenceSize(item.sizeBytes)} · LOCAL</p></div><span className="text-[10px] text-studio-accent">PRIVATE</span></div><div className="mt-2 flex flex-wrap gap-2"><button type="button" className="rounded border border-studio-accent/40 px-2 py-1 text-[10px] text-studio-accent" onClick={() => void openPreview(item)}>PREVIEW</button><button type="button" className="rounded border border-studio-border px-2 py-1 text-[10px] text-studio-muted" onClick={() => void downloadReference(item)}>DOWNLOAD</button><button type="button" className="rounded border border-studio-border px-2 py-1 text-[10px] text-studio-muted" onClick={() => void removeReference(item)}>REMOVE</button></div></article>)}</div>
          {preview && previewUrl && <div className="mt-4 rounded-lg border border-studio-accent/30 p-3"><p className="mb-2 text-xs text-studio-text">LOCAL PREVIEW · {preview.name}</p>{preview.kind === 'audio' ? <audio controls className="w-full" src={previewUrl} /> : preview.kind === 'video' ? <video controls playsInline className="max-h-64 w-full rounded" src={previewUrl} /> : <img alt={preview.name} className="max-h-64 rounded object-contain" src={previewUrl} />}</div>}
        </div>
        <div className="rounded-xl border border-studio-border bg-black/20 p-4"><p className="hub-kicker">PERFORMANCE MODES</p><div className="mt-3 grid gap-2">{DIGITAL_TWIN_MODES.map(mode => <div key={mode.id} className="rounded-lg border border-studio-border/70 p-3"><strong className="text-sm text-studio-text">{mode.label}</strong><p className="mt-1 text-xs text-studio-muted">{mode.detail}</p></div>)}</div></div>
      </div>
    </div>
  </section>
}
