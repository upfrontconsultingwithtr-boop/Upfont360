'use client'

import { useCallback, useEffect, useRef } from 'react'
import {DIALOGUE_RATE,LONG_MIX_THRESHOLD_MS,prepareLongDialogue,validateEpisodeDuration} from '@/lib/long-episode-audio'
import {analyzeFrameToViseme,type VoiceLipSyncState} from '@/lib/voice-lip-sync'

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

  const episodeSource = useRef<AudioScheduledSourceNode | null>(null)
  const episodeCleanup=useRef<(()=>void)|null>(null)
  const programMonitor = useRef<{node:AnalyserNode;bins:Uint8Array<ArrayBuffer>}|null>(null)
  const readProgramSpeech = useCallback(():VoiceLipSyncState=>{
    const current=programMonitor.current
    if(!current)return {viseme:'rest',weight:0,energy:0}
    current.node.getByteFrequencyData(current.bins)
    return analyzeFrameToViseme(current.bins)
  },[])
  const stopEpisodeTrack = useCallback(() => {
    const source = episodeSource.current
    episodeSource.current = null
    programMonitor.current=null
    episodeCleanup.current?.()
    episodeCleanup.current=null
    if (source) {
      source.stop()
      source.disconnect()
    }
  }, [])

  const micRef = useRef<{ stream: MediaStream; source: MediaStreamAudioSourceNode; gate: GainNode; analyser: AnalyserNode } | null>(null)
  const stopMicrophone = useCallback(() => {
    const mic = micRef.current
    micRef.current = null
    if (!mic) return
    mic.stream.getTracks().forEach(track => track.stop())
    mic.source.disconnect()
    mic.gate.disconnect()
    mic.analyser.disconnect()
  }, [])

  const connectMicrophone = useCallback(async () => {
    const bus = await unlock()
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot supply a microphone.')
    stopMicrophone()
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation:true, noiseSuppression:true, autoGainControl:true },
    })
    try {
      if (busRef.current !== bus || bus.context.state === 'closed') throw new Error('The studio closed before the microphone was ready.')
      const source = bus.context.createMediaStreamSource(stream)
      const gate = bus.context.createGain()
      gate.gain.value = 0
      const analyser = bus.context.createAnalyser()
      analyser.fftSize = 64
      analyser.smoothingTimeConstant = 0.6
      source.connect(analyser)
      source.connect(gate)
      gate.connect(bus.output)
      micRef.current = { stream, source, gate, analyser }
      return analyser
    } catch (error) {
      stream.getTracks().forEach(track => track.stop())
      throw error
    }
  }, [stopMicrophone, unlock])

  const prepareSilentEpisodeTrack = useCallback(async (totalMs:number) => {
    const bus = await unlock()
    validateEpisodeDuration(totalMs)
    return () => {
      stopEpisodeTrack()
      const source = bus.context.createConstantSource()
      const gain = bus.context.createGain()
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(bus.output)
      const start = bus.context.currentTime + 0.01
      source.start(start)
      source.stop(start + totalMs / 1000 + 0.25)
      source.onended = () => {
        gain.disconnect()
        source.disconnect()
        if (episodeSource.current === source) episodeSource.current = null
      }
      episodeSource.current = source
      return () => Math.max(0,(bus.context.currentTime-start)*1000)
    }
  }, [stopEpisodeTrack, unlock])

  const prepareEpisodeTrack = useCallback(async (
    files: Array<{ url: string; startTime: number; endTime: number }>, totalMs: number,
    liveWindows: Array<{ start: number; end: number }> = [],
  ) => {
    const bus = await unlock()
    const rate = bus.context.sampleRate
    validateEpisodeDuration(totalMs)
    if(totalMs>LONG_MIX_THRESHOLD_MS){
      // Decode one line at a time before arming; do not retain a full stereo mixed timeline.
      // A compact mono speech path keeps even a fully voiced 25 minute programme under 192 MiB PCM.
      const decoder=new OfflineAudioContext(1,1,DIALOGUE_RATE)
      const clips=await prepareLongDialogue(files,totalMs,async url=>{
        const response=await fetch(url)
        if(!response.ok)throw new Error('Could not read episode audio')
        return decoder.decodeAudioData(await response.arrayBuffer())
      },length=>bus.context.createBuffer(1,length,DIALOGUE_RATE))
      return ()=>{
        stopEpisodeTrack()
        const clock=bus.context.createConstantSource()
        const silence=bus.context.createGain();silence.gain.value=0
        clock.connect(silence);silence.connect(bus.output)
        const gain=bus.context.createGain();gain.gain.value=.9
        gain.connect(bus.context.destination);gain.connect(bus.output)
        const monitor=bus.context.createAnalyser();monitor.fftSize=64;monitor.smoothingTimeConstant=.62
        gain.connect(monitor)
        programMonitor.current={node:monitor,bins:new Uint8Array(monitor.frequencyBinCount)}
        const sources=new Set<AudioBufferSourceNode>()
        const cleanup=()=>{
          for(const node of sources){node.onended=null;try{node.stop()}catch{};node.disconnect()}
          sources.clear();gain.disconnect();monitor.disconnect();silence.disconnect()
          const gate=micRef.current?.gate.gain
          if(gate){gate.cancelScheduledValues(bus.context.currentTime);gate.setValueAtTime(0,bus.context.currentTime)}
        }
        episodeCleanup.current=cleanup
        const start=bus.context.currentTime+.10
        episodeSource.current=clock
        try{
          for(const clip of clips){
            const node=bus.context.createBufferSource()
            node.buffer=clip.buffer;node.connect(gain);sources.add(node)
            node.onended=()=>{node.disconnect();sources.delete(node)}
            node.start(start+clip.startTime/1000)
          }
          clock.start(start);clock.stop(start+totalMs/1000+.25)
          clock.onended=()=>{
            clock.disconnect()
            if(episodeSource.current===clock){episodeSource.current=null;programMonitor.current=null;episodeCleanup.current=null;cleanup()}
          }
          const gate=micRef.current?.gate.gain
          if(gate){
            gate.cancelScheduledValues(start);gate.setValueAtTime(0,start)
            for(const window of liveWindows){
              const a=start+window.start/1000,b=start+window.end/1000,fade=Math.min(.022,(b-a)/4)
              gate.setValueAtTime(0,a);gate.linearRampToValueAtTime(1,a+fade)
              gate.linearRampToValueAtTime(1,b-fade);gate.linearRampToValueAtTime(0,b)
            }
          }
        }catch(error){
          cleanup();episodeCleanup.current=null;episodeSource.current=null;programMonitor.current=null;try{clock.stop()}catch{};clock.disconnect();throw error
        }
        return ()=>Math.max(0,(bus.context.currentTime-start)*1000)
      }
    }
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
      const monitor=bus.context.createAnalyser()
      monitor.fftSize=64
      monitor.smoothingTimeConstant=.62
      gain.connect(monitor) // observation only; do not route to speakers/output again
      programMonitor.current={node:monitor,bins:new Uint8Array(monitor.frequencyBinCount)}
      source.onended = () => {
        gain.disconnect()
        source.disconnect()
        if (episodeSource.current === source){episodeSource.current = null;programMonitor.current=null}
      }
      episodeSource.current = source
      const start = bus.context.currentTime + 0.01
      source.start(start)
      const gate = micRef.current?.gate.gain
      if (gate) {
        gate.cancelScheduledValues(start)
        gate.setValueAtTime(0,start)
        for (const window of liveWindows) {
          const a = start + window.start / 1000
          const b = start + window.end / 1000
          const fade = Math.min(0.022,(b-a)/4)
          gate.setValueAtTime(0,a)
          gate.linearRampToValueAtTime(1,a+fade)
          gate.setValueAtTime(1,b-fade)
          gate.linearRampToValueAtTime(0,b)
        }
      }
      return () => Math.max(0,(bus.context.currentTime-start)*1000)
    }
  }, [stopEpisodeTrack, unlock])

  useEffect(() => () => {
    stopEpisodeTrack()
    stopMicrophone()
    const bus = busRef.current
    busRef.current = null
    if (bus) {
      bus.output.stream.getTracks().forEach(track => track.stop())
      if (bus.context.state !== 'closed') void bus.context.close().catch(() => {})
    }
  }, [stopEpisodeTrack, stopMicrophone])

  return { unlock, route, prepareEpisodeTrack, prepareSilentEpisodeTrack, stopEpisodeTrack, connectMicrophone, stopMicrophone,readProgramSpeech }
}
