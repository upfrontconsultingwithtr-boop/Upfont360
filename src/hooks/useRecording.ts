'use client'
import { useState, useRef, useCallback, useEffect, type RefObject } from 'react'
import { TakeState } from '@/lib/types'
import { analyzeFrameToViseme, VoiceLipSyncEngine, VoiceLipSyncState } from '@/lib/voice-lip-sync'

interface RecordingState {
  takeState: TakeState
  audioBlob: Blob | null
  audioUrl: string | null
  audioLevels: number[]
  duration: number
  lipSync: VoiceLipSyncState
}

export function useRecording(canvasRef?: RefObject<HTMLCanvasElement>) {
  const [recordingError, setRecordingError] = useState<string | null>(null)
  const [isFinalizing,setIsFinalizing]=useState(false)
  const [state, setState] = useState<RecordingState>({
    takeState: 'empty',
    audioBlob: null,
    audioUrl: null,
    audioLevels: new Array(32).fill(0),
    duration: 0,
    lipSync: { viseme: 'rest', weight: 0, energy: 0 },
  })

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const canvasVideoTrack = useRef<CanvasCaptureMediaStreamTrack | null>(null)
  const requestVideoFrame = useCallback(() => { canvasVideoTrack.current?.requestFrame?.() },[])
  const analyserRef = useRef<AnalyserNode | null>(null)
  const episodeMicAnalyser = useRef(false)
  const streamRef = useRef<MediaStream | null>(null)
  const recordStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const stopTimer=useRef<number|null>(null)
  const rafRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const lipSyncEngineRef = useRef<VoiceLipSyncEngine>(new VoiceLipSyncEngine())
  const isRecordingRef = useRef<boolean>(false)
  const mounted = useRef(false)
  const takeUrl = useRef<string | null>(null)

  const updateLevels = useCallback(() => {
    if (!analyserRef.current) {
      setState(s => ({ ...s, duration: Date.now() - startTimeRef.current }))
      rafRef.current = requestAnimationFrame(updateLevels)
      return
    }
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(data)
    const levels = Array.from(data.slice(0, 32)).map(v => v / 255)

    const lipSync = episodeMicAnalyser.current ? analyzeFrameToViseme(data) : lipSyncEngineRef.current.update()

    setState(s => ({
      ...s,
      audioLevels: levels,
      duration: Date.now() - startTimeRef.current,
      lipSync,
    }))
    rafRef.current = requestAnimationFrame(updateLevels)
  }, [])

  /** Release every resource tied to a recording session */
  const cleanupSession = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    if(stopTimer.current!==null){window.clearTimeout(stopTimer.current);stopTimer.current=null}
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    recordStreamRef.current?.getTracks().forEach(t => t.stop())
    recordStreamRef.current = null
    canvasVideoTrack.current = null
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close().catch(() => {})
    }
    audioContextRef.current = null
    analyserRef.current = null
    episodeMicAnalyser.current = false
    mediaRecorderRef.current = null
    lipSyncEngineRef.current.disconnect()
    isRecordingRef.current = false
  }, [])

  const startRecording = useCallback(async (episodeTrack?: MediaStreamTrack, episodeAnalyser?: AnalyserNode) => {
    // Prevent double-start
    if (isRecordingRef.current) return false
    setRecordingError(null)
    setIsFinalizing(false)
    const canvas = canvasRef?.current
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder !== 'function') {
      setRecordingError('This browser cannot record the stage here. You can still rehearse, or open the studio in an updated browser to record.')
      return false
    }
    if (!episodeTrack && typeof AudioContext !== 'function' || !episodeTrack && typeof navigator.mediaDevices?.getUserMedia !== 'function') {
      setRecordingError('This browser cannot start microphone recording. Allow microphone access or use an updated browser.')
      return false
    }
    isRecordingRef.current = true
    let micReady = false

    try {
      let audioTrack: MediaStreamTrack
      if (episodeTrack) {
        if (episodeTrack.readyState !== 'live') throw new Error('Episode audio is unavailable')
        if (episodeAnalyser) { analyserRef.current = episodeAnalyser; episodeMicAnalyser.current = true }
        audioTrack = episodeTrack.clone()
        recordStreamRef.current = new MediaStream([audioTrack])
      } else {
        // Start the audio session while the Record click is still fresh; some
        // browsers otherwise suspend it behind the permission prompt.
        const audioCtx = new AudioContext()
        audioContextRef.current = audioCtx
        const audioStarted = audioCtx.state === 'suspended'
          ? audioCtx.resume().then(() => true, () => false)
          : Promise.resolve(true)
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, sampleRate: 48000 },
        })
        if (!mounted.current) { stream.getTracks().forEach(t=>t.stop()); return false }
        streamRef.current = stream
        micReady = true
        if (!await audioStarted) throw new Error('The browser audio session could not start')
        const source = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 64
        analyser.smoothingTimeConstant = 0.6
        source.connect(analyser)
        analyserRef.current = analyser
        const mixedAudio = audioCtx.createMediaStreamDestination()
        source.connect(mixedAudio)
        audioTrack = mixedAudio.stream.getAudioTracks()[0]
        recordStreamRef.current = new MediaStream([audioTrack])
        await lipSyncEngineRef.current.connect(stream)
        if(!mounted.current) { cleanupSession(); return false }
      }

      const canvasStream = canvas.captureStream(30)
      canvasVideoTrack.current = (canvasStream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack | undefined) ?? null
      if (episodeTrack && !canvasStream?.getVideoTracks().length) throw new Error('No stage video track')

      const recordStream = new MediaStream([...(canvasStream?.getVideoTracks() ?? []), audioTrack])
      recordStreamRef.current = recordStream

      // Select the best available codec with bitrate targets for quality
      const mimeType = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ].find(type => MediaRecorder.isTypeSupported?.(type))

      const recorderOptions: MediaRecorderOptions = {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 4_000_000, // 4 Mbps for crisp canvas capture
        audioBitsPerSecond: 128_000,   // 128 kbps audio
      }

      const recorder = new MediaRecorder(recordStream, recorderOptions)
      const chunks:Blob[]=[]

      recorder.ondataavailable = (e) => {
        if (mediaRecorderRef.current===recorder && e.data.size > 0) chunks.push(e.data)
      }

      recorder.onerror = (e) => {
        if(mediaRecorderRef.current!==recorder)return
        setIsFinalizing(false)
        console.error('MediaRecorder error:', e)
        setRecordingError('The take stopped unexpectedly and was not saved. Try recording again.')
        recorder.onstop = null
        cleanupSession()
        setState(s => ({
          ...s,
          takeState: 'empty',
          audioLevels: new Array(32).fill(0),
          lipSync: { viseme: 'rest', weight: 0, energy: 0 },
        }))
      }

      recorder.onstop = () => {
        if(mediaRecorderRef.current!==recorder)return
        if(stopTimer.current!==null){window.clearTimeout(stopTimer.current);stopTimer.current=null}
        setIsFinalizing(false)
        isRecordingRef.current = false
        if (chunks.length === 0) {
          setRecordingError('No video was saved. Let the take run a little longer before stopping, then try again.')
          cleanupSession()
          setState(s => ({
            ...s,
            takeState: 'empty',
            audioLevels: new Array(32).fill(0),
            lipSync: { viseme: 'rest', weight: 0, energy: 0 },
          }))
          return
        }

        const type = recorder.mimeType || chunks.find(chunk => chunk.type)?.type || mimeType || ''
        const blob = new Blob(chunks, { type })
        if(!mounted.current){cleanupSession();return}
        if(takeUrl.current) URL.revokeObjectURL(takeUrl.current)
        const url = URL.createObjectURL(blob)
        takeUrl.current=url
        setState(s => ({
          ...s,
          takeState: 'recorded',
          duration: Math.max(0, Date.now() - startTimeRef.current),
          audioBlob: blob,
          audioUrl: url,
          audioLevels: new Array(32).fill(0),
          lipSync: { viseme: 'rest', weight: 0, energy: 0 },
        }))
        // Don't call cleanupSession here — the stream tracks are stopped
        // but we keep the blob/url for playback. Only release the recording
        // session's live resources.
        cancelAnimationFrame(rafRef.current)
        streamRef.current?.getTracks().forEach(track=>track.stop())
        streamRef.current=null
        lipSyncEngineRef.current.disconnect()
        recordStream.getTracks().forEach(track => track.stop())
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') void audioContextRef.current.close().catch(() => {})
        recordStreamRef.current = null
        canvasVideoTrack.current = null
        audioContextRef.current = null
        analyserRef.current = null
        episodeMicAnalyser.current = false
        mediaRecorderRef.current = null
      }

      mediaRecorderRef.current = recorder
      startTimeRef.current = Date.now()
      recorder.start(100) // 100ms timeslice for smooth progress
      try{canvasVideoTrack.current?.requestFrame?.()}catch{}
      setState(s => ({ ...s, takeState: 'recording', duration: 0 }))
      rafRef.current = requestAnimationFrame(updateLevels)
      return true
    } catch (err) {
      console.error('Recording failed to start:', err)
      const name = err instanceof Error || err instanceof DOMException ? err.name : ''
      setRecordingError(!micReady && (name === 'NotAllowedError' || name === 'SecurityError')
        ? 'Microphone access is blocked. Allow it in your browser settings, then press Record again.'
        : !micReady && (name === 'NotFoundError' || name === 'NotReadableError')
          ? 'No microphone is available. Connect one or close any app using it, then press Record again.'
          : 'The studio could not start recording video and sound. Try again or use another browser.')
      isRecordingRef.current = false
      cleanupSession()
      setState(s => ({
        ...s,
        takeState: 'empty',
        audioLevels: new Array(32).fill(0),
        lipSync: { viseme: 'rest', weight: 0, energy: 0 },
      }))
      return false
    }
  }, [updateLevels, cleanupSession, canvasRef])

  const stopRecording = useCallback(() => {
    const recorder=mediaRecorderRef.current
    if(recorder?.state!=='recording')return
    setIsFinalizing(true)
    cancelAnimationFrame(rafRef.current)
    // Keep streams in place until the recorder has emitted its final chunks.
    // Drain pending data first, then let the stop event clear the session.
    try{recorder.requestData()}catch{}
    stopTimer.current=window.setTimeout(()=>{
      if(mediaRecorderRef.current!==recorder)return
      recorder.onstop=null;recorder.ondataavailable=null;recorder.onerror=null
      cleanupSession()
      setIsFinalizing(false)
      setRecordingError('The browser did not finish this take. No file was saved. You can record again.')
      setState(s=>({...s,takeState:'empty',audioLevels:new Array(32).fill(0),lipSync:{viseme:'rest',weight:0,energy:0}}))
    },8000)
    try{
      recorder.stop()
      // Stop the physical microphone on request; only the recorder-owned
      // output tracks stay alive long enough to deliver the final bytes.
      streamRef.current?.getTracks().forEach(track=>track.stop())
      streamRef.current=null
      lipSyncEngineRef.current.disconnect()
    }catch{
      cleanupSession()
      setIsFinalizing(false)
      setRecordingError('The browser could not finish this take. You can record again.')
      setState(s=>({...s,takeState:'empty'}))
    }
  },[cleanupSession])

  const keepTake = useCallback(() => {
    setState(s => ({ ...s, takeState: 'kept' }))
  }, [])

  const retake = useCallback(() => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl)
    setState({
      takeState: 'empty',
      audioBlob: null,
      audioUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [state.audioUrl])

  const deleteTake = useCallback(() => {
    if (state.audioUrl) URL.revokeObjectURL(state.audioUrl)
    setState({
      takeState: 'empty',
      audioBlob: null,
      audioUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [state.audioUrl])

  // Clean up all resources on unmount
  useEffect(() => {
    mounted.current=true
    return () => {
      mounted.current=false
      const recorder=mediaRecorderRef.current
      if(recorder){recorder.onstop=null;recorder.onerror=null;recorder.ondataavailable=null;if(recorder.state!=='inactive')recorder.stop()}
      cleanupSession()
      if(takeUrl.current)URL.revokeObjectURL(takeUrl.current)
    }
  }, [cleanupSession])

  return {
    ...state,
    recordingError,
    isFinalizing,
    requestVideoFrame,
    startRecording,
    stopRecording,
    keepTake,
    retake,
    deleteTake,
  }
}
