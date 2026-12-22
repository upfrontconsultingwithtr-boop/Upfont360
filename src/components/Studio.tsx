'use client'
import { useState, useEffect, useRef, useMemo, useCallback, type ChangeEvent } from 'react'
import { createDemoScene } from '@/lib/demo-scene'
import { createLikenessTestScene } from '@/lib/likeness-test-scene'
import { createEpisodePilotScene, DIRECTOR_STORAGE_KEY, DIRECTOR_SHOTS, makePilotDraft, readDirectorDraft, sameDirectorDialogue, type DirectorDraft } from '@/lib/episode-pilot-scene'
import { isSeasonEpisodeId, makeSeasonDraft, type SeasonEpisodeId } from '@/lib/season-episodes'
import { useLiveCameras, type CameraSlot } from '@/hooks/useLiveCameras'
import { usePlayback } from '@/hooks/usePlayback'
import { useRecording } from '@/hooks/useRecording'
import { useEpisodeAudioBus } from '@/hooks/useEpisodeAudioBus'
import { useEpisodeVoice } from '@/hooks/useEpisodeVoice'
import {CINEMATIC_DEFAULT,CINEMATIC_KEY,getCinematicFrame,readCinematicPackage,withCinematicHandles} from '@/lib/cinematic-package'
import { EPISODE_CASTS, liveWindows, speakerIsLive, splitEpisodeCast, withLiveCountIn, type EpisodeCast } from '@/lib/episode-cast'
import { makeEpisodeSrt } from '@/lib/episode-captions'
import { fitEpisodeToAudio } from '@/lib/episode-audio-timing'
import {
  forgetStoredVoice, mapPrivateVoiceFiles, measurePrivateVoicePack, readVoiceForDialogue,
  revokePrivateVoicePack, saveVoiceForDialogue, voiceDialogueSignature, PrivateVoicePack,
} from '@/lib/private-voice-pack'
import { DirectorFrame } from '@/lib/performance-director'
import Stage from './Stage'
import EpisodeDirector from './EpisodeDirector'
import TakeLibrary from './TakeLibrary'
import { inspectTakeVideo } from '@/lib/take-edit'
import { addTake, type TakeMeta } from '@/lib/take-library'
import Timeline from './Timeline'
import Teleprompter from './Teleprompter'
import DirectorPanel from './DirectorPanel'
import Controls from './Controls'
import StudioPreflight from './StudioPreflight'
import {episodePreflight} from '@/lib/episode-preflight'
import type {VoiceLipSyncState} from '@/lib/voice-lip-sync'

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

export default function Studio({workspace,initialScene='demo'}:{workspace?:'cohost';initialScene?:'demo'|'likeness-test'|'episode-pilot'} = {}) {
  const [scene, setScene] = useState<'demo' | 'likeness-test' | 'episode-pilot'>(initialScene)
  const [sceneReady, setSceneReady] = useState(false)
  const [directorDraft, setDirectorDraft] = useState(makePilotDraft)
  const [seasonEpisodeId, setSeasonEpisodeId] = useState<SeasonEpisodeId | null>(null)
  const [castMode, setCastMode] = useState<EpisodeCast>(workspace==='cohost'?'tiff-live':'ai-duo')
  const [cameraPanel, setCameraPanel] = useState(false)
  const [onAirCamera,setOnAirCamera] = useState<'follow'|typeof DIRECTOR_SHOTS[number]>('follow')
  const [cameraDevice, setCameraDevice] = useState('')
  const [showStageCaptions, setShowStageCaptions] = useState(false)
  const [cinematicLook,setCinematicLook]=useState(CINEMATIC_DEFAULT)
  const localCameras = useLiveCameras()
  const anyCamera = !!(localCameras.feeds.shared || localCameras.feeds.tiff || localCameras.feeds.reco)
  // Keep AI-only recording on the deterministic cinematic canvas until the optional
  // fitted bridge is available in the hosted asset bundle. This preserves the
  // broadcast artwork, motion, camera cuts, and export path instead of showing a blank stage.
  const fitted3dActive=false
  const [directorOpen, setDirectorOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [libraryFocus, setLibraryFocus] = useState<string>()
  const [libraryStatus, setLibraryStatus] = useState('')
  const keepInProgress = useRef(false)
  const [draftNotice, setDraftNotice] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const query = params.get('scene')
    const requestedTake=params.get('take')
    const requestedEpisode=params.get('episode')
    setSeasonEpisodeId(isSeasonEpisodeId(requestedEpisode) ? requestedEpisode : null)
    if(workspace==='cohost'&&requestedTake&&/^[a-f0-9-]{36}$/i.test(requestedTake)){setLibraryFocus(requestedTake);setLibraryOpen(true)}
    const requested = workspace==='cohost'?'episode-pilot':query==='likeness-test'||query==='episode-pilot'||query==='demo'?query:initialScene
    setScene(requested)
    if (requested === 'episode-pilot') {
      try {setCinematicLook(readCinematicPackage(JSON.parse(localStorage.getItem(CINEMATIC_KEY)||'null')))}catch{}
      try {
        const raw = localStorage.getItem(DIRECTOR_STORAGE_KEY)
        if (raw) setDirectorDraft(readDirectorDraft(JSON.parse(raw)))
      } catch {
        setDraftNotice('The saved draft could not be opened. The sample episode is loaded.')
      }
    }
    setSceneReady(true)
  }, [workspace,initialScene])
  const [privateVoicePack, setPrivateVoicePack] = useState<(PrivateVoicePack & { durations: Record<string, number> }) | null>(null)
  const [importingVoice, setImportingVoice] = useState(false)
  const [restoringVoice, setRestoringVoice] = useState(false)
  const [hasSavedVoice, setHasSavedVoice] = useState(false)
  const [voiceNotice, setVoiceNotice] = useState('')
  const [forgetConfirm,setForgetConfirm] = useState(false)
  const importingVoiceRef = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const activeDirectorDraft = useMemo(() => seasonEpisodeId ? makeSeasonDraft(seasonEpisodeId) : directorDraft, [seasonEpisodeId, directorDraft])
  const sourceManifest = useMemo(() => scene === 'likeness-test' ? createLikenessTestScene() : scene === 'episode-pilot' ? createEpisodePilotScene(activeDirectorDraft) : createDemoScene(), [scene, activeDirectorDraft])
  const voiceDialogue = useMemo(() => JSON.stringify(sourceManifest.turns.map(turn=>({speaker:turn.speaker,text:turn.text}))),[sourceManifest])
  const manifest = useMemo(() => {
    if (scene !== 'episode-pilot') return sourceManifest
    const measured = Object.fromEntries(
      splitEpisodeCast(sourceManifest,castMode).recorded
        .filter(turn => privateVoicePack?.durations[turn.id])
        .map(turn=>[turn.id,privateVoicePack!.durations[turn.id]]),
    )
    return withCinematicHandles(withLiveCountIn(fitEpisodeToAudio(sourceManifest,measured),castMode),cinematicLook)
  },[scene,sourceManifest,privateVoicePack,castMode,cinematicLook])
  const stageCanvasRef = useRef<HTMLCanvasElement>(null)
  const [stageStatus,setStageStatus] = useState<'loading'|'ready'|'failed'>('loading')
  const [captureSupport,setCaptureSupport] = useState<boolean|null>(null)
  const [microphoneSupport,setMicrophoneSupport] = useState<boolean|null>(null)
  useEffect(()=>{
    setCaptureSupport(typeof MediaRecorder==='function'&&typeof HTMLCanvasElement.prototype.captureStream==='function')
    setMicrophoneSupport(typeof navigator.mediaDevices?.getUserMedia==='function')
  },[])
  const recording = useRecording(stageCanvasRef)
  const [showPreview, setShowPreview] = useState(false)
  const [outputNotice,setOutputNotice]=useState('')
  const [takeTitle,setTakeTitle] = useState('')
  const recordedCast = useRef<EpisodeCast | null>(null)
  const [startingEpisode,setStartingEpisode] = useState(false)
  const [takeCaptions, setTakeCaptions] = useState<{ title: string; srt: string } | null>(null)
  const episodeCaptureActive = useRef(false)
  const episodeBus = useEpisodeAudioBus()
  const finishEpisode = useCallback(() => {
    if (!episodeCaptureActive.current) return
    episodeCaptureActive.current = false
    recording.stopRecording()
    episodeBus.stopEpisodeTrack()
    episodeBus.stopMicrophone()
    setShowPreview(true)
  }, [recording.stopRecording, episodeBus.stopEpisodeTrack, episodeBus.stopMicrophone])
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
    let canceled = false
    setRestoringVoice(true)
    const dialogue = JSON.parse(voiceDialogue) as Array<{speaker:string;text:string}>
    const ids = new Set(dialogue.map((_,i)=>`episode-pilot-${i+1}`))
    void voiceDialogueSignature(dialogue)
      .then(signature=>readVoiceForDialogue(signature,ids))
      .then(({pack,hasSavedAudio})=>{
        if (canceled) { revokePrivateVoicePack(pack); return }
        setHasSavedVoice(hasSavedAudio)
        if (pack) setPrivateVoicePack(pack)
      }).catch(()=>{})
      .finally(()=>{ if (!canceled) setRestoringVoice(false) })
    return () => { canceled = true }
  },[scene,sceneReady,voiceDialogue])

  const importPrivateVoicePack = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
      .filter(file => /\.(wav|mp3|ogg|webm|m4a)$/i.test(file.name))
    event.target.value = ''
    if (importingVoiceRef.current || restoringVoice || episodeStarting.current || recording.takeState === 'recording') return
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
      setPrivateVoicePack({ ...next, durations })
      try {
        await saveVoiceForDialogue(await voiceDialogueSignature(sourceManifest.turns),next,durations)
        if (mounted.current) { setHasSavedVoice(true); setVoiceNotice('Voice files saved in this browser for this exact dialogue.') }
      } catch {
        if (mounted.current) setVoiceNotice('Voice files loaded for this session only. Browser storage was unavailable.')
      }
    } catch {
      revokePrivateVoicePack(next)
      if (mounted.current) setEpisodeError('One or more audio files could not be read. The previous pack was kept.')
    } finally {
      importingVoiceRef.current = false
      if (mounted.current) setImportingVoice(false)
    }
  }

  const clearVoiceForBrowser = async () => {
    if (importingVoiceRef.current || restoringVoice || episodeStarting.current || recording.takeState === 'recording') return
    try {
      await forgetStoredVoice()
      playback.pause()
      playback.seek(0)
      setPrivateVoicePack(null)
      setHasSavedVoice(false)
      setForgetConfirm(false)
      setVoiceNotice('Stored voice files removed from this browser.')
    } catch { setVoiceNotice('Could not remove stored voice files in this browser.') }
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
    if (sceneReady && !autoStarted && scene !== 'episode-pilot' && !libraryOpen && !directorOpen) {
      const timer = setTimeout(() => {
        setAutoStarted(true)
        playback.play()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [autoStarted, playback, sceneReady, scene, libraryOpen, directorOpen])

  useEffect(() => {
    const interval = setInterval(() => {
      setSessionElapsed(Date.now() - sessionStart)
    }, 1000)
    return () => clearInterval(interval)
  }, [sessionStart])

  const currentTurn = playback.currentTurnIndex >= 0
    ? manifest.turns[playback.currentTurnIndex]
    : null
  const currentCamera = onAirCamera === 'follow' ? playback.frame?.camera ?? 'wide' : onAirCamera
  const voiceOffsetRef=useRef(0)
  voiceOffsetRef.current=currentTurn ? Math.max(0,playback.currentTime-currentTurn.startTime)/1000 : 0
  const currentVoiceOffset=useCallback(()=>voiceOffsetRef.current,[])
  const isRecording = recording.takeState === 'recording'
  const requiredVoiceTurns=useMemo(()=>splitEpisodeCast(sourceManifest,castMode),[sourceManifest,castMode])
  const takePreflight=episodePreflight({
    stage:stageStatus,capture:captureSupport,pendingCamera:!!localCameras.pending,
    preparing:startingEpisode||importingVoice||restoringVoice,recording:isRecording,finalizing:recording.isFinalizing,
    takeReady:recording.takeState==='recorded',needed:requiredVoiceTurns.recorded.length,
    loaded:requiredVoiceTurns.recorded.filter(turn=>!!privateVoicePack?.files[turn.id]).length,
    live:requiredVoiceTurns.live.length,voiceOn:voiceEnabled,microphone:microphoneSupport,
    aiOnlyFallback:castMode==='ai-duo',
  })
  useEffect(() => {
    if (recording.recordingError && episodeCaptureActive.current) {
      episodeCaptureActive.current = false
      episodeBus.stopEpisodeTrack()
      episodeBus.stopMicrophone()
      playback.pause()
    }
  },[recording.recordingError,episodeBus.stopEpisodeTrack,episodeBus.stopMicrophone,playback.pause])
  useEffect(()=>{
    if(!isRecording)return
    const keepVideoVisible=()=>{
      if(document.visibilityState!=='hidden')return
      const wasEpisodeCapture=episodeCaptureActive.current
      if(wasEpisodeCapture)episodeCaptureActive.current=false
      recording.stopRecording()
      if(wasEpisodeCapture){
        episodeBus.stopEpisodeTrack()
        episodeBus.stopMicrophone()
      }
      playback.pause()
      setTakeCaptions(null)
      setEpisodeError('Recording stopped when this tab was hidden. Review the partial take or retake with the studio open.')
    }
    document.addEventListener('visibilitychange',keepVideoVisible)
    return ()=>document.removeEventListener('visibilitychange',keepVideoVisible)
  },[isRecording,playback.pause,recording.stopRecording,episodeBus.stopEpisodeTrack,episodeBus.stopMicrophone])

  const sessionStatus = recording.isFinalizing ? 'FINISHING' : isRecording ? 'RECORDING' : playback.isPlaying ? 'PLAYBACK' : 'IDLE'
  useEpisodeVoice({
    enabled: scene === 'episode-pilot' && voiceEnabled && (!isRecording || castMode==='ai-duo') && !!currentTurn && !speakerIsLive(castMode,currentTurn.speaker),
    isPlaying: playback.isPlaying,
    turnIndex: playback.currentTurnIndex,
    turnId: currentTurn?.id,
    speaker: currentTurn?.speaker,
    text: currentTurn?.text,
    localAudio: currentTurn ? privateVoicePack?.files[currentTurn.id] : undefined,
    localDurationSeconds: currentTurn ? (privateVoicePack?.durations[currentTurn.id] ?? 0)/1000 : undefined,
    currentOffset: currentVoiceOffset,
    seekRevision: playback.seekRevision,
    onMode: setVoiceMode,
    routeAudio: episodeBus.route,
    allowFallback: !isRecording || castMode==='ai-duo',
  })

  const liveFrame: DirectorFrame | null = useMemo(() => {
    if (!isRecording || !playback.frame) return playback.frame
    const speaker = scene === 'episode-pilot'
      ? currentTurn && currentTurn.speaker !== 'guest' && speakerIsLive(castMode,currentTurn.speaker) ? currentTurn.speaker : null
      : 'tiff'
    if (!speaker) return playback.frame
    const frame = { ...playback.frame }
    frame[speaker] = {
      ...frame[speaker],
      isSpeaking: recording.lipSync.energy > 0.05,
      viseme: recording.lipSync.viseme,
      visemeWeight: recording.lipSync.weight,
    }
    return frame
  }, [scene, castMode, currentTurn, playback.frame, isRecording, recording.lipSync])

  const armingSlate=startingEpisode&&!isRecording&&cinematicLook.opening
  const cinematic=scene==='episode-pilot'?getCinematicFrame(manifest,cinematicLook,castMode,
    armingSlate?260:playback.currentTime,armingSlate||isRecording||playback.isPlaying||playback.currentTime>0):undefined
  const avatarSpeaker=isRecording&&scene==='episode-pilot'&&currentTurn?.speaker!=='guest'?currentTurn?.speaker:undefined
  const liveAvatar=avatarSpeaker&&speakerIsLive(castMode,avatarSpeaker)
  const fallbackVisemes=['aa','ee','oh','rest'] as const
  const fallbackSignal:VoiceLipSyncState={
    viseme:fallbackVisemes[Math.floor(playback.currentTime/135)%fallbackVisemes.length],
    weight:.68,energy:.64,
  }
  const avatarSpeech=avatarSpeaker&&(cinematicLook.enabled||(workspace==='cohost'&&liveAvatar))
    ?{host:avatarSpeaker,signal:liveAvatar?recording.lipSync:(isRecording?fallbackSignal:episodeBus.readProgramSpeech())}:undefined
  const stageFrame = showStageCaptions && currentTurn && liveFrame
    ? { ...liveFrame, captionText: currentTurn.text, captionSpeaker: currentTurn.speaker }
    : liveFrame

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
    setOutputNotice('')
    if (localCameras.pending) {
      setEpisodeError('Wait for camera permission to finish before recording.')
      return
    }
    if (stageCanvasRef.current?.dataset.ready !== 'true') {
      setEpisodeError('Wait for the stage artwork to finish loading before recording.')
      return
    }
    if (scene !== 'episode-pilot') {
      setEpisodeError('')
      if (await recording.startRecording()) { recordedCast.current=null; setTakeTitle('Studio take') }
      return
    }
    if (episodeStarting.current || importingVoiceRef.current || restoringVoice) return
    if (typeof MediaRecorder !== 'function' || typeof stageCanvasRef.current?.captureStream !== 'function') {
      setEpisodeError('This browser cannot record the stage here. You can still rehearse.')
      return
    }
    const cast = splitEpisodeCast(manifest,castMode)
    const localAudioReady=cast.recorded.length>0 && voiceEnabled && cast.recorded.every(turn=>!!privateVoicePack?.files[turn.id])
    const aiOnlyVisualFallback=castMode==='ai-duo' && !localAudioReady
    if (cast.recorded.length && !localAudioReady && !aiOnlyVisualFallback) {
      setEpisodeError('Import local audio for every AI line in this cast before recording. Live lines use the shared microphone.')
      return
    }
    episodeStarting.current = true
    setStartingEpisode(true)
    setEpisodeError('')
    playback.pause()
    try {
      const bus = await episodeBus.unlock()
      const startMix = localAudioReady
        ? await episodeBus.prepareEpisodeTrack(cast.recorded.map(turn => ({
            url: privateVoicePack!.files[turn.id],
            startTime: turn.startTime,
            endTime: turn.startTime + turn.duration,
          })), manifest.totalDuration, liveWindows(manifest,castMode))
        : await episodeBus.prepareSilentEpisodeTrack(manifest.totalDuration)
      const analyser = cast.live.length ? await episodeBus.connectMicrophone() : undefined
      if (await recording.startRecording(bus.output.stream.getAudioTracks()[0],analyser)) {
        episodeCaptureActive.current = true
        recordedCast.current=castMode
        setTakeTitle(manifest.title)
        setTakeCaptions({ title: manifest.title, srt: makeEpisodeSrt(manifest) })
        setShowPreview(false)
        const episodeClock=startMix()
        playback.restart(episodeClock)
      }
      else {
        episodeBus.stopMicrophone()
        setEpisodeError('This browser could not start an episode recording.')
      }
    } catch (e) {
      episodeCaptureActive.current = false
      recording.stopRecording()
      episodeBus.stopEpisodeTrack()
      episodeBus.stopMicrophone()
      setEpisodeError(e instanceof DOMException && e.name === 'NotAllowedError'
        ? 'Microphone access is blocked. Allow it in this browser to record live lines, or choose an all-AI cast.'
        : 'The episode audio could not start. Check the microphone or local audio files, and keep the episode under five minutes.')
    } finally { episodeStarting.current = false; setStartingEpisode(false) }
  }

  const applyDirectorDraft = (draft: DirectorDraft) => {
    if (recording.takeState === 'recording' || importingVoiceRef.current || episodeStarting.current) return
    playback.pause()
    playback.seek(0)
    setShowPreview(false)
    setEpisodeError('')
    const changed = !sameDirectorDialogue(directorDraft, draft)
    if (changed) { setPrivateVoicePack(null); setVoiceNotice('') }
    setDirectorDraft(draft)
    setOnAirCamera('follow')
    setDirectorOpen(false)
    setMobilePanel('stage')
    const message = changed ? 'Episode applied. Import matching voices for any AI lines before recording.' : 'Episode applied to the stage.'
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
    const original=recording.audioBlob
    if(!original)return
    setOutputNotice('')
    try {
      const url=URL.createObjectURL(original)
      const anchor=document.createElement('a')
      anchor.href=url
      const ext=original.type.includes('mp4')?'mp4':'webm'
      anchor.download='upfront-360-take-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),5000)
      if(mounted.current)setOutputNotice('Download sent to this browser. Check Downloads if it didn’t open.')
    } catch {
      if(mounted.current)setOutputNotice('Download could not start. The take is still available to preview or try again.')
    }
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

  const keepInLibrary = async () => {
    if (keepInProgress.current || !recording.audioBlob) return
    keepInProgress.current = true
    setLibraryStatus('')
    try {
      const video = recording.audioBlob
      const meta: TakeMeta = {
        id: crypto.randomUUID(),
        title: takeTitle || takeCaptions?.title || 'Studio take',
        createdAt: Date.now(),
        duration: await inspectTakeVideo(video).catch(()=>Math.max(0.1,recording.duration/1000)),
        size: video.size,
        type: video.type,
        source: 'studio',
        ...(recordedCast.current==='ai-duo'&&takeCaptions?{edition:'ai-episode' as const}:{}),
        captions: takeCaptions?.srt,
      }
      await addTake(meta, video)
      recording.keepTake()
      setLibraryFocus(meta.id)
      setLibraryStatus('Take saved in this browser’s library.')
    } catch {
      setLibraryStatus('Could not save to browser storage. Download this take to keep it.')
    } finally { keepInProgress.current = false }
  }

  const openLibrary = () => {
    if (isRecording || episodeStarting.current || importingVoiceRef.current || keepInProgress.current) return
    playback.pause()
    localCameras.stopAll()
    setCameraPanel(false)
    setShowPreview(false)
    setLibraryOpen(true)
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
          {!workspace && <a href="/production" className="ml-1 rounded border border-studio-border px-2 py-1 text-[9px] text-studio-accent">Production rooms</a>}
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
                {manifest.turns.length} turns{scene === 'episode-pilot' ? ` · ${voiceMode === 'private-local' ? 'LOCAL VOICE' : voiceMode === 'browser-fallback' ? 'BROWSER FALLBACK' : 'VOICE OFF'}` : ''}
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

      {scene === 'episode-pilot' && !directorOpen && !libraryOpen && (
        <div className="flex shrink-0 flex-col gap-2 border-b border-studio-border px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{manifest.title}</p>
            {draftNotice && <p role="status" className="mt-0.5 text-[11px] leading-snug text-studio-muted">{draftNotice}</p>}
          </div>
          <button type="button"
            disabled={isRecording || importingVoice || restoringVoice}
            className="rounded-md border border-studio-accent/40 bg-studio-accent/15 px-3 py-2 text-xs font-semibold text-studio-accent disabled:opacity-40"
            onClick={() => {
              if (episodeStarting.current || importingVoiceRef.current || restoringVoice) return
              playback.pause()
              localCameras.stopAll()
              setCameraPanel(false)
              setDirectorOpen(true)
            }}>Edit episode</button>
          <button type="button"
            disabled={!takeCaptions || !recording.audioBlob || isRecording}
            onClick={downloadCaptions}
            title="Download editable captions for the recorded take"
            className="rounded-md border border-studio-border px-3 py-2 text-xs text-studio-text disabled:opacity-40">Download captions</button>
          </div>
          <StudioPreflight result={takePreflight} onAction={()=>{
            if(takePreflight.action==="import")voiceInputRef.current?.click()
            else if(takePreflight.action==="enable")setVoiceEnabled(true)
          }}/>
        </div>
      )}

      {!directorOpen && !libraryOpen && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-studio-border px-3 py-1.5">
          <button type="button" onClick={openLibrary} disabled={isRecording || importingVoice || restoringVoice} className="rounded-md border border-studio-border px-2 py-1.5 text-xs text-studio-text disabled:opacity-35">Take library</button>
          {libraryStatus && <p role="status" className="text-[11px] text-studio-muted">{libraryStatus}</p>}
          {(scene !== 'episode-pilot' || castMode !== 'ai-duo') && (
            <button type="button" onClick={()=>setCameraPanel(open=>!open)} aria-expanded={cameraPanel}
              disabled={isRecording} className="rounded-md border border-studio-border px-2 py-1.5 text-xs text-studio-text">
              Camera setup
            </button>
          )}
          {(anyCamera || localCameras.pending) && (
            <button type="button" onClick={()=>localCameras.stopAll()} className="rounded-md border border-red-400/30 px-2 py-1.5 text-xs text-red-300">
              Cameras off
            </button>
          )}
          {scene === 'episode-pilot' && (
            <>
              <label className="flex items-center gap-1 text-xs text-studio-muted">Episode cast
                <select aria-label="Episode cast" value={castMode} disabled={isRecording || importingVoice || restoringVoice} className="rounded-md border border-studio-border bg-black/30 p-1.5 text-xs text-studio-text"
                  onChange={event => {
                    if (episodeStarting.current) return
                    playback.pause()
                    playback.seek(0)
                    setEpisodeError('')
                    localCameras.stopAll()
                    setCameraPanel(false)
                    setCastMode(event.target.value as EpisodeCast)
                  }}>
                    {EPISODE_CASTS.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
              {castMode !== 'ai-duo' && <span className="text-[11px] text-studio-muted">Scripted timing; speak when your line is cued. Live hosts share this device’s mic.</span>}
              <label className="flex items-center gap-1 text-xs text-studio-muted">
                <input type="checkbox" checked={showStageCaptions} onChange={event=>setShowStageCaptions(event.target.checked)} disabled={isRecording} />
                Record on-screen captions
              </label>
              {cinematicLook.enabled&&<span className="rounded border border-studio-accent/30 px-2 py-1 text-[10px] text-studio-accent">Cinematic graphics on</span>}
              {(hasSavedVoice || privateVoicePack) && !forgetConfirm && (
                <button type="button" disabled={isRecording || importingVoice || restoringVoice}
                  className="rounded-md border border-studio-border px-2 py-1.5 text-xs text-studio-muted"
                  onClick={()=>setForgetConfirm(true)}>Forget local voices</button>
              )}
              {forgetConfirm && (
                <span className="flex flex-wrap items-center gap-2 text-xs text-red-300">
                  Remove voice files stored here?
                  <button type="button" disabled={isRecording || importingVoice || restoringVoice} className="rounded border border-red-400/40 px-2 py-1" onClick={()=>void clearVoiceForBrowser()}>Confirm forget voices</button>
                  <button type="button" className="rounded border border-studio-border px-2 py-1" onClick={()=>setForgetConfirm(false)}>Cancel</button>
                </span>
              )}
              {voiceNotice && <span role="status" className="text-[11px] text-studio-muted">{voiceNotice}</span>}
            </>
          )}
        </div>
      )}

      {cameraPanel && !directorOpen && !libraryOpen && (
        <div className="shrink-0 border-b border-studio-border px-3 py-2 text-xs">
          <div className="flex flex-wrap gap-2">
            <select aria-label="Choose camera device" value={cameraDevice} onChange={event=>setCameraDevice(event.target.value)}
              disabled={isRecording || !!localCameras.pending} className="rounded border border-studio-border bg-black/30 px-2 text-studio-text">
              <option value="">Default camera</option>
              {localCameras.devices.filter(d=>d.deviceId).map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||`Camera ${i+1}`}</option>)}
            </select>
            {([['shared','Shared camera'],['tiff','Tiff camera'],['reco','Reco camera']] as [CameraSlot,string][]).filter(([slot])=>
              scene!=='episode-pilot' || (slot==='shared'?castMode==='live-duo':speakerIsLive(castMode,slot)),
            ).map(([slot,label])=>(
              <button key={slot} type="button" onClick={()=>void localCameras.start(slot,cameraDevice || undefined)}
                disabled={isRecording || !!localCameras.pending} aria-pressed={!!localCameras.feeds[slot]}
                className="rounded border border-studio-border px-2 py-1.5 text-studio-text">{label}</button>
            ))}
          </div>
          <p className="mt-1 text-studio-muted">Video stays on this device and appears in your take. Camera effects and remote guests are not included here.</p>
          {localCameras.notice && <p role="alert" className="mt-1 text-red-300">{localCameras.notice}</p>}
          {localCameras.pending && <p role="status" className="mt-1">Waiting for camera permission…</p>}
          {anyCamera && <p role="status" className="mt-1 text-studio-accent">Camera on stage</p>}
        </div>
      )}

      {libraryOpen && <div className="mx-auto flex w-full max-w-6xl flex-1 min-h-0 p-2 sm:p-3">
        <TakeLibrary initialId={libraryFocus} onClose={() => setLibraryOpen(false)} />
      </div>}

      {directorOpen && <div className="mx-auto flex w-full max-w-5xl flex-1 min-h-0 p-2 sm:p-3">
        <EpisodeDirector initial={directorDraft} onApply={applyDirectorDraft} onClose={() => setDirectorOpen(false)} />
      </div>}

      {/* Mobile panel tabs */}
      {isMobile && !directorOpen && !libraryOpen && (
        <div className="flex border-b border-studio-border shrink-0 bg-[#0e0e16]">
          {(['stage', 'script', 'director'] as MobilePanel[]).map(panel => (
            <button
              key={panel}
              disabled={isRecording || !!localCameras.pending}
              onClick={() => { if (!episodeStarting.current) setMobilePanel(panel) }}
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
      <div className={`${directorOpen || libraryOpen ? 'hidden' : 'flex'} flex-1 min-h-0 ${isMobile ? 'flex-col' : ''}`}>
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
                <select aria-label="On-air camera" value={onAirCamera} onChange={event=>setOnAirCamera(event.target.value as typeof onAirCamera)}
                  className="rounded border border-studio-border bg-[#101823] px-1.5 py-1 text-[10px] text-studio-text">
                  <option value="follow">Follow rundown</option>
                  <option value="wide">Two-shot</option>
                  <option value="closeup-tiff">Tiff close-up</option>
                  <option value="closeup-reco">Reco close-up</option>
                </select>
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
                  frame={stageFrame}
                  camera={currentCamera}
                  width={stageDims.width}
                  height={stageDims.height}
                  isRecording={isRecording}
                  broadcast={scene === 'episode-pilot' || onAirCamera !== 'follow'}
                  showCaptions={scene === 'episode-pilot' && showStageCaptions}
                  liveFeeds={localCameras.feeds}
                  cinematic={cinematic}
                  skylineReview={fitted3dActive}
                  skylineTime={playback.currentTime/1000}
                  recoCap={true}
                  naturalPerformance={!!cinematic?.look.naturalMotion}
                  onAssetState={setStageStatus}
                  avatarSpeech={avatarSpeech}
                  suspended={directorOpen || libraryOpen}
                  onCapturedFrame={recording.requestVideoFrame}
                  canvasRef={stageCanvasRef}
                />

                {isRecording && scene==='episode-pilot' && castMode!=='ai-duo' &&
                  playback.currentTime < (manifest.turns[0]?.startTime ?? 0) && (
                    <div aria-label="Presenter countdown" className="pointer-events-none absolute bottom-4 right-4 rounded-lg border border-studio-accent/40 bg-[#07131e]/95 px-4 py-2 text-center">
                      <span className="block text-[10px] uppercase tracking-wider text-studio-accent">Live in</span>
                      <span className="text-2xl font-bold tabular-nums">{Math.max(1,Math.ceil(((manifest.turns[0]?.startTime ?? 0)-playback.currentTime)/1000))}</span>
                    </div>
                  )}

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

            {startingEpisode && <p role="status" className="px-3 text-xs text-studio-accent">Preparing the take…</p>}
            {outputNotice && <p aria-live="polite" className="px-3 text-xs text-studio-muted">{outputNotice}</p>}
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
              transportLocked={(scene === 'episode-pilot' && isRecording) || recording.isFinalizing}
              onPlay={() => { void startEpisodePlayback(false) }}
              onPause={playback.pause}
              onRestart={() => { void startEpisodePlayback(true) }}
              onRecord={() => { void handleRecord() }}
              onStopRecording={() => {
                recording.stopRecording()
                if (scene === 'episode-pilot') {
                  episodeCaptureActive.current = false
                  setTakeCaptions(null)
                  playback.pause()
                  episodeBus.stopEpisodeTrack()
                  episodeBus.stopMicrophone()
                }
              }}
              onListen={handleListen}
              onDownload={handleDownload}
              onKeep={() => { void keepInLibrary() }}
              onRetake={() => { if (keepInProgress.current) return; setShowPreview(false); setTakeCaptions(null); setTakeTitle(''); recording.retake() }}
              onDelete={() => { if (keepInProgress.current) return; setShowPreview(false); setTakeCaptions(null); setTakeTitle(''); recording.deleteTake() }}
              audioLevels={recording.audioLevels}
              finalizing={recording.isFinalizing}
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
