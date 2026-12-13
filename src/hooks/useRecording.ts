'use client'
import { useState, useRef, useCallback, useEffect, type RefObject } from 'react'
import { TakeState } from '@/lib/types'
import { VoiceLipSyncEngine, VoiceLipSyncState } from '@/lib/voice-lip-sync'

interface RecordingState {
  takeState: TakeState
  audioBlob: Blob | null
  audioUrl: string | null
  audioLevels: number[]
  duration: number
  lipSync: VoiceLipSyncState
}

export function useRecording(canvasRef?: RefObject<HTMLCanvasElement>) {
  const [state, setState] = useState<RecordingState>({
    takeState: 'empty',
    audioBlob: null,
    audioUrl: null,
    audioLevels: new Array(32).fill(0),
    duration: 0,
    lipSync: { viseme: 'rest', weight: 0, energy: 0 },
  })

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recordStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const rafRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const lipSyncEngineRef = useRef<VoiceLipSyncEngine>(new VoiceLipSyncEngine())
  const isRecordingRef = useRef<boolean>(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(true)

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

  /** Release every resource tied to a recording session */
  const cleanupSession = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    recordStreamRef.current?.getTracks().forEach(t => t.stop())
    recordStreamRef.current = null
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close()
    }
    audioContextRef.current = null
    analyserRef.current = null
    mediaRecorderRef.current = null
    lipSyncEngineRef.current.disconnect()
    isRecordingRef.current = false
  }, [])

  const startRecording = useCallback(async () => {
    // Prevent double-start
    if (isRecordingRef.current) return
    isRecordingRef.current = true
    setStarting(true)
    setError('')

    try {
      if (!canvasRef?.current?.captureStream || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw new DOMException('Video recording unavailable', 'NotSupportedError')
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
        },
      })
      if (!mounted.current) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      streamRef.current = stream

      const audioCtx = new AudioContext({ sampleRate: 48000 })
      audioContextRef.current = audioCtx

      // Resume AudioContext if it was created in suspended state (Safari)
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume()
      }

      if (!mounted.current) return
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      analyser.smoothingTimeConstant = 0.6
      source.connect(analyser)
      analyserRef.current = analyser

      // Capture the rendered studio canvas and live microphone together so
      // recording happens directly inside the production hub.
      const mixedAudio = audioCtx.createMediaStreamDestination()
      source.connect(mixedAudio)
      const canvasStream = canvasRef?.current?.captureStream(30)

      const recordStream = new MediaStream([
        ...(canvasStream?.getVideoTracks() ?? []),
        ...mixedAudio.stream.getAudioTracks(),
      ])
      recordStreamRef.current = recordStream
      if (!recordStream.getVideoTracks().some(track => track.readyState === 'live')) {
        throw new DOMException('Missing stage video', 'NotSupportedError')
      }

      await lipSyncEngineRef.current.connect(stream)
      if (!mounted.current) return

      // Select the best available codec with bitrate targets for quality
      const mimeType = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ].find(type => MediaRecorder.isTypeSupported(type))

      const recorderOptions: MediaRecorderOptions = {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 4_000_000, // 4 Mbps for crisp canvas capture
        audioBitsPerSecond: 128_000,   // 128 kbps audio
      }

      const recorder = new MediaRecorder(recordStream, recorderOptions)
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onerror = () => setError('Recording was interrupted. Check the take before downloading.')

      recorder.onstop = () => {
        if (!mounted.current) return
        cleanupSession()
        if (chunksRef.current.length === 0) {
          setError('No video was captured. Tap Record to try again.')
          setState(s => ({
            ...s,
            takeState: 'empty',
            audioLevels: new Array(32).fill(0),
            lipSync: { viseme: 'rest', weight: 0, energy: 0 },
          }))
          return
        }

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' })
        const url = URL.createObjectURL(blob)
        chunksRef.current = []
        setState(s => ({
          ...s,
          takeState: 'recorded',
          audioBlob: blob,
          audioUrl: url,
          audioLevels: new Array(32).fill(0),
          lipSync: { viseme: 'rest', weight: 0, energy: 0 },
        }))
      }

      mediaRecorderRef.current = recorder
      startTimeRef.current = Date.now()
      recorder.start(100) // 100ms timeslice for smooth progress
      setState(s => ({ ...s, takeState: 'recording', duration: 0 }))
      rafRef.current = requestAnimationFrame(updateLevels)
    } catch (err) {
      if (!mounted.current) return
      const name = err instanceof DOMException ? err.name : ''
      setError(name === 'NotAllowedError'
        ? 'Microphone blocked. Allow microphone access in site settings, then tap Record again.'
        : name === 'NotSupportedError'
          ? 'Video recording unavailable. Open the studio over HTTPS in a supported browser and retry.'
          : 'Recording could not start. Check your microphone connection and try again.')
      isRecordingRef.current = false
      cleanupSession()
      setState(s => ({
        ...s,
        takeState: 'empty',
        audioLevels: new Array(32).fill(0),
        lipSync: { viseme: 'rest', weight: 0, energy: 0 },
      }))
    } finally {
      if (mounted.current) setStarting(false)
    }
  }, [canvasRef, updateLevels, cleanupSession])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop() // triggers onstop handler which finalizes blob
    }
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    cancelAnimationFrame(rafRef.current)
  }, [])

  const keepTake = useCallback(() => {
    setState(s => ({ ...s, takeState: 'kept' }))
  }, [])

  const retake = useCallback(() => {
    setError('')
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
    setError('')
    setState({
      takeState: 'empty',
      audioBlob: null,
      audioUrl: null,
      audioLevels: new Array(32).fill(0),
      duration: 0,
      lipSync: { viseme: 'rest', weight: 0, energy: 0 },
    })
  }, [state.audioUrl])

  useEffect(() => {
    const url = state.audioUrl
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [state.audioUrl])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      cleanupSession()
    }
  }, [cleanupSession])

  return {
    ...state,
    starting,
    error,
    startRecording,
    stopRecording,
    keepTake,
    retake,
    deleteTake,
  }
}
