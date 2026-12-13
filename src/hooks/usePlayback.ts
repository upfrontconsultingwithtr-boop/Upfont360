'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import { EpisodeManifest } from '@/lib/types'
import { getDirectorFrame, DirectorFrame } from '@/lib/performance-director'

interface PlaybackState {
  isPlaying: boolean
  currentTime: number
  currentTurnIndex: number
  frame: DirectorFrame | null
}

export function usePlayback(manifest: EpisodeManifest, onComplete?: () => void) {
  const [state, setState] = useState<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    currentTurnIndex: -1,
    frame: null,
  })

  const rafRef = useRef<number>(0)
  const startWallRef = useRef<number>(0)
  const startOffsetRef = useRef<number>(0)
  const frameCountRef = useRef<number>(0)

  const tick = useCallback(() => {
    const elapsed = Date.now() - startWallRef.current
    const currentTime = startOffsetRef.current + elapsed
    frameCountRef.current++

    if (currentTime > manifest.totalDuration) {
      setState(s => ({ ...s, isPlaying: false, currentTime: 0, currentTurnIndex: -1 }))
      onComplete?.()
      return
    }

    const turnIndex = manifest.turns.findIndex(
      t => currentTime >= t.startTime && currentTime < t.startTime + t.duration
    )

    const frame = getDirectorFrame(manifest.turns, currentTime, frameCountRef.current)

    setState({
      isPlaying: true,
      currentTime,
      currentTurnIndex: turnIndex,
      frame,
    })

    rafRef.current = requestAnimationFrame(tick)
  }, [manifest, onComplete])

  const play = useCallback(() => {
    startWallRef.current = Date.now()
    startOffsetRef.current = state.currentTime
    frameCountRef.current = 0
    setState(s => ({ ...s, isPlaying: true }))
    rafRef.current = requestAnimationFrame(tick)
  }, [state.currentTime, tick])

  const pause = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setState(s => ({ ...s, isPlaying: false }))
  }, [])

  const seek = useCallback((time: number) => {
    startOffsetRef.current = time
    startWallRef.current = Date.now()
    const frame = getDirectorFrame(manifest.turns, time, frameCountRef.current)
    setState(s => ({ ...s, currentTime: time, frame }))
  }, [manifest])

  const restart = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    startOffsetRef.current = 0
    startWallRef.current = Date.now()
    frameCountRef.current = 0
    setState({ isPlaying: true, currentTime: 0, currentTurnIndex: -1, frame: null })
    rafRef.current = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  return { ...state, play, pause, seek, restart }
}
