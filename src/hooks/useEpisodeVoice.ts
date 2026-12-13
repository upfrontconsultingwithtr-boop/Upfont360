'use client'
import { useEffect } from 'react'
import { Speaker } from '@/lib/types'

interface EpisodeVoiceOptions {
  enabled: boolean
  isPlaying: boolean
  turnIndex: number
  speaker?: Speaker
  text?: string
}

/** Browser-only rehearsal voice. It never records or uploads microphone data. */
export function useEpisodeVoice({ enabled, isPlaying, turnIndex, speaker, text }: EpisodeVoiceOptions) {
  useEffect(() => {
    if (!enabled || !isPlaying || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = speaker === 'tiff' ? 1.03 : 0.96
    utterance.pitch = speaker === 'tiff' ? 1.08 : 0.88
    utterance.volume = 0.92
    window.speechSynthesis.speak(utterance)
    return () => window.speechSynthesis.cancel()
  }, [enabled, isPlaying, speaker, text, turnIndex])

  useEffect(() => () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])
}
