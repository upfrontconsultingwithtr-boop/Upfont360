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

  const episodeSource = useRef<AudioBufferSourceNode | null>(null)
  const stopEpisodeTrack = useCallback(() => {
    const source = episodeSource.current
    episodeSource.current = null
    if (source) {
      source.stop()
      source.disconnect()
    }
  }, [])

  const prepareEpisodeTrack = useCallback(async (
    files: Array<{ url: string; startTime: number; endTime: number }>, totalMs: number,
  ) => {
    const bus = await unlock()
    const rate = bus.context.sampleRate
    if (totalMs <= 0 || totalMs > 300_000) throw new Error('Episode exceeds the local five-minute mix limit')
    const decoded = await Promise.all(files.map(async file => {
      const response = await fetch(file.url)
      if (!response.ok) throw new Error('Could not read episode audio')
      return { ...file, buffer: await bus.context.decodeAudioData(await response.arrayBuffer()) }
    }))
    const mix = bus.context.createBuffer(2, Math.ceil(totalMs * rate / 1000), rate)
    for (const file of decoded) {
      const at = Math.round(file.startTime * rate / 1000)
      const room = Math.min(mix.length - at, Math.round(file.endTime * rate / 1000) - at)
      if (room <= 0 || file.buffer.length > room) throw new Error('Audio is longer than its scheduled turn')
      for (let lane = 0; lane < 2; lane++) {
        const samples = file.buffer.getChannelData(Math.min(lane, file.buffer.numberOfChannels - 1))
        mix.copyToChannel(samples, lane, at)
      }
    }
    return () => {
      stopEpisodeTrack()
      const source = bus.context.createBufferSource()
      source.buffer = mix
      const gain = bus.context.createGain()
      gain.gain.value = 0.9
      source.connect(gain)
      gain.connect(bus.context.destination)
      gain.connect(bus.output)
      source.onended = () => {
        gain.disconnect()
        source.disconnect()
        if (episodeSource.current === source) episodeSource.current = null
      }
      episodeSource.current = source
      source.start()
    }
  }, [stopEpisodeTrack, unlock])

  useEffect(() => () => {
    stopEpisodeTrack()
    const bus = busRef.current
    busRef.current = null
    if (bus) {
      bus.output.stream.getTracks().forEach(track => track.stop())
      if (bus.context.state !== 'closed') void bus.context.close().catch(() => {})
    }
  }, [stopEpisodeTrack])

  return { unlock, route, prepareEpisodeTrack, stopEpisodeTrack }
}
