'use client'

import { useCallback, useEffect, useRef } from 'react'

/** Browser-local playback and export use the same mix. No microphone or upload. */
export function useEpisodeAudioBus() {
  const busRef = useRef<{ context: AudioContext; output: MediaStreamAudioDestinationNode } | null>(null)
  const unlock = useCallback(async () => {
    if (!busRef.current) {
      const context = new AudioContext()
      busRef.current = { context, output: context.createMediaStreamDestination() }
    }
    const bus = busRef.current
    if (bus.context.state === 'suspended') await bus.context.resume()
    return bus
  }, [])

  const route = useCallback((audio: HTMLAudioElement) => {
    const bus = busRef.current
    if (!bus || bus.context.state !== 'running') return undefined
    const source = bus.context.createMediaElementSource(audio)
    source.connect(bus.context.destination)
    source.connect(bus.output)
    return () => source.disconnect()
  }, [])

  useEffect(() => () => {
    const bus = busRef.current
    busRef.current = null
    if (bus) {
      bus.output.stream.getTracks().forEach(track => track.stop())
      if (bus.context.state !== 'closed') void bus.context.close().catch(() => {})
    }
  }, [])

  return { unlock, route }
}
