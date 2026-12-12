'use client'
import { useState, useRef, useCallback, useEffect, type RefObject } from 'react'
import { TakeState } from '@/lib/types'
import { VoiceLipSyncEngine, VoiceLipSyncState } from '@/lib/voice-lip-sync'

interface RecordingState {
  takeState: TakeState
  videoBlob: Blob | null
  videoUrl: string | null
  audioLevels: number[]
  duration: number
  lipSync: VoiceLipSyncState
}

export function useRecording(canvasRef?: RefObject<HTMLCanvasElement>) {
  const [state, setState] = useState<RecordingState>({
    takeState: 'empty',
    videoBlob: null,
    videoUrl: null,
    audioLevels: new Array(32).fill(0),
    duration: 0,
    lipSync: { viseme: 'rest', weight: 0, energy: 0 },
  })
  const [recordingError, setRecordingError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(false)
  const startingRef = useRef(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const rafRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const videoUrlRef = useRef<string | null>(null)
  const lipSyncEngineRef = useRef<VoiceLipSyncEngine>(new VoiceLipSyncEngine())

  const updateLevels = useCallback(() => {
    if (!analyserRef.current) return
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(data)
    const levels = Array.from(data.slice(0, 32)).map(v => v / 255)

    const lipSync = lipSyncEngineRef.current.update()

    setState(s => ({
      ...s,
      audioLevels: levels,
      duration: Date.now() - startTimeRef.current,
      lipSync,
    }))
    rafRef.current = requestAnimationFrame(updateLevels)
  }, [])

  const startRecording = useCallback(async () => {
    if (startingRef.current || mediaRecorderRef.current?.state === 'recording') return
    startingRef.current = true
    setIsStarting(true)
    setRecordingError(null)
    let canvasStream: MediaStream | undefined
    let audioCtx: AudioContext | undefined
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setRecordingError('This browser cannot record a take here. Open the studio over HTTPS in a browser with microphone and recording support.')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      audioCtx = new AudioContext()
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser

      // Capture the rendered studio canvas and live microphone together so
      // recording happens directly inside the production hub.
      const mixedAudio = audioCtx.createMediaStreamDestination()
      source.connect(mixedAudio)
      canvasStream = canvasRef?.current?.captureStream?.(30)
      if (canvasRef && !canvasStream?.getVideoTracks().length) {
        throw new DOMException('Studio video is unavailable', 'NotSupportedError')
      }
      const recordStream = new MediaStream([
        ...(canvasStream?.getVideoTracks() ?? []),
        ...mixedAudio.stream.getAudioTracks(),
      ])

      await lipSyncEngineRef.current.connect(stream)

      const mimeType = ['video/mp4;codecs=avc1.42001f,mp4a.40.2', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find(type => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(recordStream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        canvasStream?.getTracks().forEach(track => track.stop())
        void audioCtx?.close().catch(() => {})
        const chunks = chunksRef.current
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks.find(chunk => chunk.type)?.type || '' })
        if (!blob.size) {
          setRecordingError('This take did not save any video. Record a new take and give it a moment before pressing Stop.')
          setState(s => ({ ...s, takeState: 'empty', audioLevels: new Array(32).fill(0) }))
          return
        }
        const url = URL.createObjectURL(blob)
        videoUrlRef.current = url
        setState(s => ({
          ...s,
          takeState: 'recorded',
          videoBlob: blob,
          videoUrl: url,
          audioLevels: new Array(32).fill(0),
          lipSync: { viseme: 'rest', weight: 0, energy: 0 },
        }))
      }

      mediaRecorderRef.current = recorder
      startTimeRef.current = Date.now()
      recorder.start(100)
      setState(s => ({ ...s, takeState: 'recording', duration: 0 }))
      rafRef.current = requestAnimationFrame(updateLevels)
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      const message = name === 'NotAllowedError' || name === 'SecurityError'
        ? 'Microphone access is blocked. Allow the microphone in your browser’s site settings, then press Record again.'
        : name === 'NotFoundError'
          ? 'No microphone was found. Connect one or select a different input, then try again.'
          : name === 'NotReadableError'
            ? 'The microphone could not be opened. Close other apps using it and retry.'
            : name === 'NotSupportedError'
              ? 'Video recording is not available in this browser. Try an up-to-date browser that supports studio capture.'
              : 'Recording could not start. Reload the studio and try again.'
      streamRef.current?.getTracks().forEach(track => track.stop())
      canvasStream?.getTracks().forEach(track => track.stop())
      lipSyncEngineRef.current.disconnect()
      if (audioCtx?.state !== 'closed') void audioCtx?.close().catch(() => {})
      setRecordingError(message)
    } finally {
      startingRef.current = false
      setIsStarting(false)
    }
  }, [canvasRef, updateLevels])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
    }
    streamRef.current?.getTracks().forEach(t => t.stop())
    cancelAnimationFrame(rafRef.current)
    lipSyncEngineRef.current.disconnect()
  }, [])

  const keepTake = useCallback(() => {
    setState(s => ({ ...s, takeState: 'kept' }))
  }, [])

  const retake = useCallback(() => {
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current)
    videoUrlRef.current = null
    setState({
      takeState: 'empty',
      videoBlob: null,
      videoUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [])

  const deleteTake = retake

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach(t => t.stop())
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current)
      lipSyncEngineRef.current.disconnect()
    }
  }, [])

  return {
    ...state,
    recordingError,
    isStarting,
    startRecording,
    stopRecording,
    keepTake,
    retake,
    deleteTake,
  }
}
