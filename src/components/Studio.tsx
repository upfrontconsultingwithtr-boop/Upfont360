'use client'
import { useState, useEffect, useRef, useMemo, useCallback, type ChangeEvent } from 'react'
import { createDemoScene } from '@/lib/demo-scene'
import { createLikenessTestScene } from '@/lib/likeness-test-scene'
import { createEpisodePilotScene, DIRECTOR_STORAGE_KEY, makePilotDraft, readDirectorDraft, sameDirectorDialogue, type DirectorDraft } from '@/lib/episode-pilot-scene'
import { usePlayback } from '@/hooks/usePlayback'
import { useRecording } from '@/hooks/useRecording'
import { useEpisodeAudioBus } from '@/hooks/useEpisodeAudioBus'
import { useEpisodeVoice } from '@/hooks/useEpisodeVoice'
import { makeEpisodeSrt } from '@/lib/episode-captions'
import { fitEpisodeToAudio } from '@/lib/episode-audio-timing'
import { clearStoredPrivateVoicePack, mapPrivateVoiceFiles, measurePrivateVoicePack, persistPrivateVoicePack, restorePrivateVoicePack, revokePrivateVoicePack, PrivateVoicePack } from '@/lib/private-voice-pack'
import { DirectorFrame } from '@/lib/performance-director'
import Stage from './Stage'
import EpisodeDirector from './EpisodeDirector'
import Timeline from './Timeline'
import Teleprompter from './Teleprompter'
import DirectorPanel from './DirectorPanel'
import Controls from './Controls'

function formatTimecode(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const frames = Math.floor((ms % 1000) / (1000 / 24))
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
}

type MobilePanel = 'stage' | 'script' | 'director'

function useBreakpoint() {
  const [bp, setBp] = useState<'mobile' | 'tablet' | 'desktop'>('desktop')
  useEffect(() => {
    const check = () => {
      const w = window.innerWidth
      setBp(w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop')
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return bp
}

export default function Studio({ initialScene = 'demo' }: { initialScene?: 'demo' | 'likeness-test' | 'episode-pilot' }) {
  const [scene, setScene] = useState<'demo' | 'likeness-test' | 'episode-pilot'>(initialScene)
  const [sceneReady, setSceneReady] = useState(false)
  const [directorDraft, setDirectorDraft] = useState(makePilotDraft)
  const [directorOpen, setDirectorOpen] = useState(false)
  const [draftNotice, setDraftNotice] = useState('')
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('scene')
    setScene(requested === 'likeness-test' || requested === 'episode-pilot' ? requested : initialScene)
    if (requested === 'episode-pilot') {
      try {
        const raw = localStorage.getItem(DIRECTOR_STORAGE_KEY)
        if (raw) setDirectorDraft(readDirectorDraft(JSON.parse(raw)))
      } catch {
        setDraftNotice('The saved draft could not be opened. The sample episode is loaded.')
      }
    }
    setSceneReady(true)
  }, [initialScene])
  const [privateVoicePack, setPrivateVoicePack] = useState<(PrivateVoicePack & { durations: Record<string, number> }) | null>(null)
  const [importingVoice, setImportingVoice] = useState(false)
  const [restoringVoice, setRestoringVoice] = useState(false)
  const [voiceStorageStatus, setVoiceStorageStatus] = useState<'none' | 'restored' | 'saved' | 'session-only'>('none')
  const importingVoiceRef = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const sourceManifest = useMemo(() => scene === 'likeness-test' ? createLikenessTestScene() : scene === 'episode-pilot' ? createEpisodePilotScene(directorDraft) : createDemoScene(), [scene, directorDraft])
  const manifest = useMemo(() => scene === 'episode-pilot' && privateVoicePack
    ? fitEpisodeToAudio(sourceManifest, privateVoicePack.durations) : sourceManifest,
  [scene, sourceManifest, privateVoicePack])
  const stageCanvasRef = useRef<HTMLCanvasElement>(null)
  const recording = useRecording(stageCanvasRef)
  const [showPreview, setShowPreview] = useState(false)
  const [takeCaptions, setTakeCaptions] = useState<{ title: string; srt: string } | null>(null)
  const episodeCaptureActive = useRef(false)
  const episodeBus = useEpisodeAudioBus()
  const finishEpisode = useCallback(() => {
    if (!episodeCaptureActive.current) return
    episodeCaptureActive.current = false
    recording.stopRecording()
    episodeBus.stopEpisodeTrack()
    setShowPreview(true)
  }, [recording.stopRecording, episodeBus.stopEpisodeTrack])
  const playback = usePlayback(manifest, finishEpisode)
  const episodeStarting = useRef(false)
  const [episodeError, setEpisodeError] = useState('')
  const stageContainerRef = useRef<HTMLDivElement>(null)
  const [stageDims, setStageDims] = useState({ width: 960, height: 540 })
  const [autoStarted, setAutoStarted] = useState(false)
  const [sessionStart] = useState(() => Date.now())
  const [sessionElapsed, setSessionElapsed] = useState(0)
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('stage')
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [voiceMode, setVoiceMode] = useState<'private-local' | 'browser-fallback' | 'silent'>('silent')
  const voiceInputRef = useRef<HTMLInputElement>(null)
  const bp = useBreakpoint()

  useEffect(() => () => revokePrivateVoicePack(privateVoicePack), [privateVoicePack])

  useEffect(() => {
    if (!sceneReady || scene !== 'episode-pilot') return
    let cancelled = false
    setRestoringVoice(true)
    restorePrivateVoicePack(sourceManifest.turns).then(async restored => {
      if (cancelled || !restored) return
      try {
        const durations = await measurePrivateVoicePack(restored)
        if (cancelled) {
          revokePrivateVoicePack(restored)
          return
        }
        setPrivateVoicePack({ ...restored, durations })
        setVoiceStorageStatus('restored')
      } catch {
        revokePrivateVoicePack(restored)
      }
    }).catch(() => {
      // A browser without IndexedDB simply falls back to the import button.
    }).finally(() => {
      if (!cancelled) setRestoringVoice(false)
    })
    return () => { cancelled = true }
  }, [scene, sceneReady, sourceManifest])

  const importPrivateVoicePack = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
      .filter(file => /\.(wav|mp3|ogg|webm|m4a)$/i.test(file.name))
    event.target.value = ''
    if (importingVoiceRef.current || episodeStarting.current || recording.takeState === 'recording') return
    const next = mapPrivateVoiceFiles(files, sourceManifest.turns)
    if (!next.count) {
      setEpisodeError('No matching episode audio files were found. The previous pack was kept.')
      return
    }
    importingVoiceRef.current = true
    setImportingVoice(true)
    setEpisodeError('')
    playback.pause()
    try {
      const durations = await measurePrivateVoicePack(next)
      if (!mounted.current) { revokePrivateVoicePack(next); return }
      playback.pause()
      playback.seek(0)
      try {
        await persistPrivateVoicePack(next)
        setVoiceStorageStatus('saved')
      } catch {
        setVoiceStorageStatus('session-only')
        setEpisodeError('Audio loaded for this session. Browser storage was unavailable, so re-import it on another visit.')
      }
      setPrivateVoicePack({ ...next, durations })
    } catch {
      revokePrivateVoicePack(next)
      if (mounted.current) setEpisodeError('One or more audio files could not be read. The previous pack was kept.')
    } finally {
      importingVoiceRef.current = false
      if (mounted.current) setImportingVoice(false)
    }
  }

  const clearPrivateVoicePack = async () => {
    if (isRecording || importingVoiceRef.current || restoringVoice) return
    try {
      await clearStoredPrivateVoicePack()
      playback.pause()
      playback.seek(0)
      setPrivateVoicePack(null)
      setVoiceStorageStatus('none')
      setEpisodeError('Private local audio cleared. Import it again whenever you are ready.')
    } catch {
      setEpisodeError('The local audio could not be cleared in this browser.')
    }
  }

  useEffect(() => {
    const el = stageContainerRef.current
    if (!el) return
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) {
        setStageDims({ width: Math.floor(width), height: Math.floor(height) })
      }
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (sceneReady && !autoStarted && scene !== 'episode-pilot') {
      const timer = setTimeout(() => {
        setAutoStarted(true)
        playback.play()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [autoStarted, playback, sceneReady, scene])

  useEffect(() => {
    const interval = setInterval(() => {
      setSessionElapsed(Date.now() - sessionStart)
    }, 1000)
    return () => clearInterval(interval)
  }, [sessionStart])

  const currentTurn = playback.currentTurnIndex >= 0
    ? manifest.turns[playback.currentTurnIndex]
    : null
  const currentCamera = playback.frame?.camera ?? 'wide'
  const isRecording = recording.takeState === 'recording'
  const sessionStatus = isRecording ? 'RECORDING' : playback.isPlaying ? 'PLAYBACK' : 'IDLE'
  useEpisodeVoice({
    enabled: scene === 'episode-pilot' && voiceEnabled && !isRecording,
    isPlaying: playback.isPlaying,
    turnIndex: playback.currentTurnIndex,
    turnId: currentTurn?.id,
    speaker: currentTurn?.speaker,
    text: currentTurn?.text,
    localAudio: currentTurn ? privateVoicePack?.files[currentTurn.id] : undefined,
    onMode: setVoiceMode,
    routeAudio: episodeBus.route,
    allowFallback: !isRecording,
  })

  const liveFrame: DirectorFrame | null = useMemo(() => {
    if (scene === 'episode-pilot' || !isRecording || !playback.frame) return playback.frame
    const frame = { ...playback.frame }
    const tiff = { ...frame.tiff }
    tiff.isSpeaking = true
    tiff.viseme = recording.lipSync.viseme
    tiff.visemeWeight = recording.lipSync.weight
    frame.tiff = tiff
    return frame
  }, [scene, playback.frame, isRecording, recording.lipSync])

  const startEpisodePlayback = async (restart: boolean) => {
    if (importingVoiceRef.current) return
    setEpisodeError('')
    if (scene === 'episode-pilot') {
      try { await episodeBus.unlock() } catch {
        setEpisodeError('Local audio could not start in this browser.')
        return
      }
    }
    if (restart) playback.restart()
    else playback.play()
  }

  const handleRecord = async () => {
    if (scene !== 'episode-pilot') { await recording.startRecording(); return }
    if (episodeStarting.current || importingVoiceRef.current) return
    if (!voiceEnabled || privateVoicePack?.count !== manifest.turns.length) {
      setEpisodeError('Turn on episode voices and import audio for all lines before recording. Browser rehearsal voices are not included in exports.')
      return
    }
    episodeStarting.current = true
    setEpisodeError('')
    playback.pause()
    try {
      const bus = await episodeBus.unlock()
      const startMix = await episodeBus.prepareEpisodeTrack(manifest.turns.map(turn => ({
        url: privateVoicePack.files[turn.id],
        startTime: turn.startTime,
        endTime: turn.startTime + turn.duration,
      })), manifest.totalDuration)
      if (await recording.startRecording(bus.output.stream.getAudioTracks()[0])) {
        episodeCaptureActive.current = true
        setTakeCaptions({ title: manifest.title, srt: makeEpisodeSrt(manifest) })
        setShowPreview(false)
        startMix()
        playback.restart()
      }
      else setEpisodeError('This browser could not start an episode recording.')
    } catch {
      episodeCaptureActive.current = false
      recording.stopRecording()
      episodeBus.stopEpisodeTrack()
      setEpisodeError('The local episode audio could not start. Make sure all files play and the pilot is under five minutes.')
    } finally { episodeStarting.current = false }
  }

  const applyDirectorDraft = (draft: DirectorDraft) => {
    if (recording.takeState === 'recording' || importingVoiceRef.current || episodeStarting.current) return
    playback.pause()
    playback.seek(0)
    setShowPreview(false)
    setEpisodeError('')
    const changed = !sameDirectorDialogue(directorDraft, draft)
    if (changed) {
      setPrivateVoicePack(null)
      setVoiceStorageStatus('none')
      setTakeCaptions(null)
      // Never leave a take made for the old dialogue available under the new rundown.
      recording.retake()
      void clearStoredPrivateVoicePack()
    }
    setDirectorDraft(draft)
    setDirectorOpen(false)
    setMobilePanel('stage')
    const message = changed ? 'Episode applied. Import fresh voice files for the updated dialogue before recording.' : 'Episode applied to the stage.'
    try {
      localStorage.setItem(DIRECTOR_STORAGE_KEY, JSON.stringify(draft))
      setDraftNotice(message + ' Draft saved in this browser.')
    } catch {
      setDraftNotice(message + ' Browser storage is unavailable; use Save draft file to keep a copy.')
    }
  }

  const handleListen = useCallback(() => {
    if (recording.audioUrl) setShowPreview(true)
  }, [recording.audioUrl])

  const handleDownload = useCallback(() => {
    if (!recording.audioBlob) return
    const url = URL.createObjectURL(recording.audioBlob)
    const anchor = document.createElement('a')
    anchor.href = url
    const ext = recording.audioBlob.type.includes('mp4') ? 'mp4' : 'webm'
    anchor.download = `upfront-360-take-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [recording.audioBlob])

  const downloadCaptions = () => {
    if (!takeCaptions) return
    const key = takeCaptions.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'upfront-360'
    const url = URL.createObjectURL(new Blob([takeCaptions.srt], { type: 'application/x-subrip' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${key}.srt`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const isMobile = bp === 'mobile'
  const isTablet = bp === 'tablet'

  return (
    <div className="studio-shell h-[100dvh] flex flex-col bg-[#0a0a0f] text-studio-text overflow-hidden">
      {/* Header */}
      <header className="flex items-center px-2 sm:px-4 py-1.5 bg-[#0e0e16] border-b border-studio-border shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-studio-accent sm:w-4 sm:h-4">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="3" fill="currentColor" />
            </svg>
            <span className="text-studio-accent font-bold text-xs sm:text-sm tracking-tight">
              UPFRONT 360°
            </span>
          </div>
          {!isMobile && (
            <span className="text-[10px] text-studio-muted tracking-wider">STUDIO</span>
          )}
          <a href="/?page=home" className="ml-2 hidden rounded border border-studio-border px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-studio-muted hover:text-studio-text sm:inline-block">HUB</a>
          <a href="/?page=guests" className="hidden rounded border border-studio-accent/30 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-studio-accent hover:bg-studio-accent/10 sm:inline-block">+ GUEST</a>
        </div>

        <div className="flex-1 flex justify-center">
          <div className="bg-black/40 border border-studio-border rounded px-2 sm:px-4 py-1">
            <span className="timecode text-sm sm:text-lg text-studio-accent font-bold tracking-wider">
              {formatTimecode(playback.currentTime)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {scene === 'episode-pilot' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isRecording || importingVoice || restoringVoice}
                onClick={() => setVoiceEnabled(value => !value)}
                className="px-2 py-1 rounded border border-studio-border text-[9px] font-bold tracking-wider text-studio-accent"
                aria-pressed={voiceEnabled}
              >
                {voiceEnabled ? (privateVoicePack ? 'PRIVATE VOICE ON' : 'AI VOICE ON') : 'AI VOICE OFF'}
              </button>
              <button
                type="button"
                disabled={isRecording || importingVoice || restoringVoice}
                onClick={() => voiceInputRef.current?.click()}
                className="px-2 py-1 rounded border border-studio-border text-[9px] font-bold tracking-wider text-studio-muted hover:text-studio-text"
                title="Import a locally rendered private voice pack. Files stay in this browser."
              >
                {restoringVoice ? 'RESTORING…' : importingVoice ? 'CHECKING AUDIO…' : privateVoicePack ? `${privateVoicePack.count}/${manifest.turns.length} LOCAL` : 'IMPORT LOCAL'}
              </button>
              {privateVoicePack && (
                <button
                  type="button"
                  disabled={isRecording || importingVoice || restoringVoice}
                  onClick={() => { void clearPrivateVoicePack() }}
                  className="px-2 py-1 rounded border border-studio-border text-[9px] font-bold tracking-wider text-studio-muted hover:text-red-300"
                  title="Remove the private voice pack from this browser"
                >
                  CLEAR
                </button>
              )}
              <input
                ref={voiceInputRef}
                type="file"
                accept="audio/*"
                multiple
                onChange={importPrivateVoicePack}
                className="hidden"
                aria-label="Import private local voice pack"
              />
            </div>
          )}
          {!isMobile && (
            <div className="text-right">
              <div className="text-[10px] text-studio-muted truncate max-w-32">
                {manifest.subtitle}
              </div>
              <div className="text-[9px] text-studio-muted/60">
                {manifest.turns.length} turns{scene === 'episode-pilot' ? ` · ${voiceMode === 'private-local' ? 'LOCAL VOICE' : voiceMode === 'browser-fallback' ? 'BROWSER FALLBACK' : 'VOICE OFF'}${voiceStorageStatus === 'restored' ? ' · RESTORED' : voiceStorageStatus === 'saved' ? ' · SAVED HERE' : ''}` : ''}
              </div>
            </div>
          )}
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
            isRecording
              ? 'bg-red-500/15 border-red-500/30'
              : 'bg-black/20 border-studio-border'
          }`}>
            <div
              className={`w-2 h-2 rounded-full ${isRecording ? 'tally-recording' : ''}`}
              style={{ backgroundColor: isRecording ? '#ff3333' : '#333' }}
            />
            <span className={`text-[9px] font-bold tracking-wider ${
              isRecording ? 'text-red-400' : 'text-studio-muted'
            }`}>
              {isRecording ? 'REC' : 'STBY'}
            </span>
          </div>
        </div>
      </header>

      {scene === 'episode-pilot' && !directorOpen && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-studio-border px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{manifest.title}</p>
            {draftNotice && <p role="status" className="mt-0.5 text-[11px] leading-snug text-studio-muted">{draftNotice}</p>}
          </div>
          <button type="button"
            disabled={isRecording || importingVoice}
            className="rounded-md border border-studio-accent/40 bg-studio-accent/15 px-3 py-2 text-xs font-semibold text-studio-accent disabled:opacity-40"
            onClick={() => {
              if (episodeStarting.current || importingVoiceRef.current) return
              playback.pause()
              setDirectorOpen(true)
            }}>Edit episode</button>
          <button type="button"
            disabled={!takeCaptions || !recording.audioBlob || isRecording}
            onClick={downloadCaptions}
            title="Download editable captions for the recorded take"
            className="rounded-md border border-studio-border px-3 py-2 text-xs text-studio-text disabled:opacity-40">Download captions</button>
        </div>
      )}

      {directorOpen && <div className="mx-auto flex w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3">
        <EpisodeDirector initial={directorDraft} onApply={applyDirectorDraft} onClose={() => setDirectorOpen(false)} />
      </div>}

      {/* Mobile panel tabs */}
      {isMobile && !directorOpen && (
        <div className="flex border-b border-studio-border shrink-0 bg-[#0e0e16]">
          {(['stage', 'script', 'director'] as MobilePanel[]).map(panel => (
            <button
              key={panel}
              onClick={() => setMobilePanel(panel)}
              className={`flex-1 py-2 text-[10px] uppercase tracking-widest font-semibold transition-colors ${
                mobilePanel === panel
                  ? 'text-studio-accent border-b-2 border-studio-accent bg-white/[0.03]'
                  : 'text-studio-muted'
              }`}
            >
              {panel === 'stage' ? 'Stage' : panel === 'script' ? 'Script' : 'Director'}
            </button>
          ))}
        </div>
      )}

      {/* Main content */}
      <div className={`${directorOpen ? 'hidden' : 'flex'} flex-1 min-h-0 ${isMobile ? 'flex-col' : ''}`}>
        {/* Left: Script — hidden on mobile unless selected, hidden on tablet */}
        {!isMobile && !isTablet && (
          <div className="studio-script-panel w-60 shrink-0 p-1.5 overflow-hidden flex flex-col">
            <Teleprompter manifest={manifest} currentTurnIndex={playback.currentTurnIndex} />
          </div>
        )}
        {isMobile && mobilePanel === 'script' && (
          <div className="flex-1 p-1.5 overflow-hidden flex flex-col">
            <Teleprompter manifest={manifest} currentTurnIndex={playback.currentTurnIndex} />
          </div>
        )}

        {/* Center: Stage + Controls + Timeline */}
        {(!isMobile || mobilePanel === 'stage') && (
          <div className="studio-main-stage flex-1 flex flex-col min-w-0 p-1.5 gap-1.5">
            <div className="flex-1 relative min-h-0 flex flex-col">
              {/* Booth label */}
              <div className="flex items-center gap-2 px-2 py-1 shrink-0">
                <span className="text-[9px] text-studio-muted uppercase tracking-widest font-semibold">Booth A</span>
                <div className="flex-1 h-px bg-studio-border" />
                {currentTurn && (
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                      }}
                    />
                    <span className="text-[9px] text-studio-muted uppercase tracking-wider">
                      {currentTurn.speaker}
                    </span>
                  </div>
                )}
                <div className="bg-black/30 rounded px-1.5 py-0.5 border border-studio-border">
                  <span className="text-[8px] text-studio-muted uppercase tracking-wider">
                    {currentCamera}
                  </span>
                </div>
              </div>

              {/* Stage canvas */}
              <div
                ref={stageContainerRef}
                className="flex-1 relative rounded-lg overflow-hidden booth-viewport min-h-0"
                style={{
                  border: '1px solid rgba(100, 110, 140, 0.15)',
                  boxShadow: 'inset 0 0 30px rgba(0, 0, 0, 0.3), 0 0 20px rgba(0, 0, 0, 0.2)',
                }}
              >
                <Stage
                  frame={liveFrame}
                  camera={currentCamera}
                  width={stageDims.width}
                  height={stageDims.height}
                  isRecording={isRecording}
                  canvasRef={stageCanvasRef}
                />

                {showPreview && recording.audioUrl && !isRecording && (
                  <div className="absolute inset-0 z-30 flex flex-col bg-black/95">
                    <button type="button" onClick={() => setShowPreview(false)} className="self-end px-2 py-1 text-xs">Close preview</button>
                    <video src={recording.audioUrl} controls playsInline aria-label="Recorded take preview" className="w-full min-h-0 flex-1" />
                  </div>
                )}
                {/* Caption overlay */}
                {playback.frame?.captionText && (
                  <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 max-w-[85%] sm:max-w-[70%]">
                    <div className="bg-black/75 backdrop-blur-sm rounded-lg px-3 sm:px-5 py-2 sm:py-2.5 text-center border border-white/5">
                      <span
                        className="text-[9px] sm:text-[10px] uppercase tracking-widest font-bold mr-2"
                        style={{
                          color: playback.frame.captionSpeaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                        }}
                      >
                        {playback.frame.captionSpeaker}
                      </span>
                      <span className="text-xs sm:text-sm text-white/90">
                        {playback.frame.captionText}
                      </span>
                    </div>
                  </div>
                )}

                {/* Turn indicator */}
                {currentTurn && (
                  <div className="absolute top-2 sm:top-3 left-2 sm:left-3">
                    <div
                      className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-[8px] sm:text-[9px] uppercase tracking-wider font-bold border"
                      style={{
                        backgroundColor:
                          currentTurn.speaker === 'tiff'
                            ? 'rgba(212, 168, 83, 0.15)'
                            : 'rgba(74, 158, 168, 0.15)',
                        borderColor:
                          currentTurn.speaker === 'tiff'
                            ? 'rgba(212, 168, 83, 0.25)'
                            : 'rgba(74, 158, 168, 0.25)',
                        color: currentTurn.speaker === 'tiff' ? '#d4a853' : '#4a9ea8',
                      }}
                    >
                      {playback.currentTurnIndex + 1} / {manifest.turns.length}
                    </div>
                  </div>
                )}

                {/* Live lip sync indicator during recording */}
                {isRecording && recording.lipSync.energy > 0.05 && (
                  <div className="absolute top-2 sm:top-3 right-2 sm:right-3">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/20 border border-red-500/30">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-400 tally-recording" />
                      <span className="text-[8px] sm:text-[9px] text-red-300 font-bold tracking-wider">
                        LIP SYNC
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {episodeError && <p role="alert" className="p-2 text-sm text-red-300">{episodeError}</p>}

            {/* Controls */}
            {recording.recordingError && (
              <p role="alert" className="px-3 py-2 text-sm text-red-300">
                {recording.recordingError}
              </p>
            )}
            <Controls
              isPlaying={playback.isPlaying}
              takeState={recording.takeState}
              transportLocked={scene === 'episode-pilot' && isRecording}
              onPlay={() => { void startEpisodePlayback(false) }}
              onPause={playback.pause}
              onRestart={() => { void startEpisodePlayback(true) }}
              onRecord={() => { void handleRecord() }}
              onStopRecording={() => {
                if (scene === 'episode-pilot') {
                  episodeCaptureActive.current = false
                  setTakeCaptions(null)
                  playback.pause()
                  episodeBus.stopEpisodeTrack()
                }
                recording.stopRecording()
              }}
              onListen={handleListen}
              onDownload={handleDownload}
              onKeep={recording.keepTake}
              onRetake={() => { setShowPreview(false); setTakeCaptions(null); recording.retake() }}
              onDelete={() => { setShowPreview(false); setTakeCaptions(null); recording.deleteTake() }}
              audioLevels={recording.audioLevels}
              compact={isMobile}
            />

            {/* Timeline */}
            <Timeline
              manifest={manifest}
              currentTime={playback.currentTime}
              currentTurnIndex={playback.currentTurnIndex}
              seekDisabled={scene === 'episode-pilot' && isRecording}
              onSeek={playback.seek}
              compact={isMobile}
            />
          </div>
        )}

        {/* Right: Director Panel — hidden on mobile unless selected */}
        {!isMobile && !isTablet && (
          <div className="studio-director-panel w-52 shrink-0 p-1.5">
            <DirectorPanel
              currentCamera={currentCamera}
              currentSpeaker={currentTurn?.speaker ?? null}
              currentEmotion={currentTurn ? currentTurn.emotion[0]?.state : undefined}
              currentIntent={currentTurn?.intent}
            />
          </div>
        )}
        {isMobile && mobilePanel === 'director' && (
          <div className="flex-1 p-1.5 overflow-hidden">
            <DirectorPanel
              currentCamera={currentCamera}
              currentSpeaker={currentTurn?.speaker ?? null}
              currentEmotion={currentTurn ? currentTurn.emotion[0]?.state : undefined}
              currentIntent={currentTurn?.intent}
            />
          </div>
        )}

        {/* Tablet: Script + Director in a sidebar drawer */}
        {isTablet && (
          <TabletSidebar
            manifest={manifest}
            currentTurnIndex={playback.currentTurnIndex}
            currentCamera={currentCamera}
            currentSpeaker={currentTurn?.speaker ?? null}
            currentEmotion={currentTurn ? currentTurn.emotion[0]?.state : undefined}
            currentIntent={currentTurn?.intent}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="flex items-center px-2 sm:px-4 py-1 bg-[#0a0a10] border-t border-studio-border shrink-0">
        <span className="text-[8px] sm:text-[9px] text-studio-muted tracking-wider truncate">
          {manifest.title}
        </span>
        {!isMobile && (
          <>
            <span className="text-[9px] text-studio-muted/40 mx-2">|</span>
            <span className="text-[9px] text-studio-muted tracking-wider">
              {manifest.subtitle}
            </span>
          </>
        )}
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          {!isMobile && (
            <span className="text-[9px] text-studio-muted">
              Session: {formatTimecode(sessionElapsed)}
            </span>
          )}
          <span className={`text-[8px] sm:text-[9px] font-semibold tracking-wider ${
            sessionStatus === 'RECORDING' ? 'text-red-400'
              : sessionStatus === 'PLAYBACK' ? 'text-green-400'
              : 'text-studio-muted'
          }`}>
            {sessionStatus}
          </span>
        </div>
      </footer>
    </div>
  )
}

function TabletSidebar({
  manifest,
  currentTurnIndex,
  currentCamera,
  currentSpeaker,
  currentEmotion,
  currentIntent,
}: {
  manifest: ReturnType<typeof createDemoScene>
  currentTurnIndex: number
  currentCamera: string
  currentSpeaker: string | null
  currentEmotion?: string
  currentIntent?: string
}) {
  const [tab, setTab] = useState<'script' | 'director'>('script')

  return (
    <div className="w-56 shrink-0 p-1.5 flex flex-col gap-1.5 overflow-hidden">
      <div className="flex border-b border-studio-border">
        {(['script', 'director'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-1.5 text-[9px] uppercase tracking-widest font-semibold transition-colors ${
              tab === t
                ? 'text-studio-accent border-b border-studio-accent'
                : 'text-studio-muted'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-hidden">
        {tab === 'script' ? (
          <Teleprompter manifest={manifest} currentTurnIndex={currentTurnIndex} />
        ) : (
          <DirectorPanel
            currentCamera={currentCamera as any}
            currentSpeaker={currentSpeaker}
            currentEmotion={currentEmotion}
            currentIntent={currentIntent}
          />
        )}
      </div>
    </div>
  )
}
