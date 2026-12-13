'use client'
import { useEffect } from 'react'
import { Speaker } from '@/lib/types'

interface EpisodeVoiceOptions {
  enabled: boolean
  isPlaying: boolean
  turnIndex: number
  turnId?: string
  speaker?: Speaker
  text?: string
  localAudio?: string
  localDurationSeconds?: number
  currentOffset?: () => number
  seekRevision?: number
  routeAudio?: (audio: HTMLAudioElement) => (() => void) | undefined
  allowFallback?: boolean
  onMode?: (mode: 'private-local' | 'browser-fallback' | 'silent') => void
}

/** Browser-only rehearsal voice. It never records or uploads microphone data. */
export function useEpisodeVoice({
  enabled,
  isPlaying,
  turnIndex,
  turnId,
  speaker,
  text,
  localAudio,
  localDurationSeconds,
  currentOffset,
  seekRevision,
  onMode,
  routeAudio,
  allowFallback = true,
}: EpisodeVoiceOptions) {
  useEffect(() => {
    if (!enabled || !isPlaying || !text || typeof window === 'undefined') {
      onMode?.('silent')
      return
    }

    const resumeAt=Math.max(0,currentOffset?.() ?? 0)
    if (localDurationSeconds && localDurationSeconds <= resumeAt) {
      onMode?.('silent')
      return
    }

    // A local pack is the free, private voice-clone path. The object URL is
    // created from a user-selected file and is never sent to a server.
    if (localAudio) {
      const audio = new Audio(localAudio)
      audio.preload = 'auto'
      audio.volume = 0.95
      if (resumeAt > 0) audio.currentTime = resumeAt
      const disconnect = routeAudio?.(audio)
      let active = true
      const playLocal = async () => {
        try {
          window.speechSynthesis?.cancel()
          await audio.play()
          if (active) onMode?.('private-local')
        } catch {
          // Autoplay can be blocked until the user presses Play. In that case
          // fall back to the browser voice instead of leaving the stage silent.
          if (!active) return
          const canSpeak = allowFallback && resumeAt < 0.2
          onMode?.(canSpeak ? 'browser-fallback' : 'silent')
          if (canSpeak) speakBrowserVoice()
        }
      }
      void playLocal()
      return () => {
        active = false
        audio.pause()
        disconnect?.()
        audio.removeAttribute('src')
        audio.load()
        window.speechSynthesis?.cancel()
      }
    }

    if (!allowFallback || resumeAt >= 0.2 || !('speechSynthesis' in window)) {
      onMode?.('silent')
      return
    }

    onMode?.('browser-fallback')
    speakBrowserVoice()

    function speakBrowserVoice() {
      if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = speaker === 'tiff' ? 1.03 : 0.96
      utterance.pitch = speaker === 'tiff' ? 1.08 : 0.88
      utterance.volume = 0.92
      window.speechSynthesis.speak(utterance)
    }

    return () => window.speechSynthesis.cancel()
  // turnId makes the dependency explicit for packs whose files are keyed by
  // the stable manifest ID instead of the array position.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isPlaying, speaker, text, turnIndex, turnId, localAudio, localDurationSeconds, currentOffset, seekRevision, routeAudio, allowFallback])

  useEffect(() => () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])
}
