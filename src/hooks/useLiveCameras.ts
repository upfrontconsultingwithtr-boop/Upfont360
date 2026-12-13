'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
export type CameraSlot = 'shared' | 'tiff' | 'reco'
export type CameraFeeds = Partial<Record<CameraSlot, HTMLVideoElement>>
interface ActiveCamera { stream: MediaStream; video: HTMLVideoElement }
export function useLiveCameras() {
  const [feeds, setFeeds] = useState<CameraFeeds>({})
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [pending, setPending] = useState<CameraSlot | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const active = useRef<Partial<Record<CameraSlot, ActiveCamera>>>({})
  const sequence = useRef(0)
  const starting = useRef(false)
  const alive = useRef(true)
  const display = useCallback(() => {
    if (!alive.current) return
    const state: CameraFeeds = {}
    ;(['shared', 'tiff', 'reco'] as CameraSlot[]).forEach(k => {
      if (active.current[k]) state[k] = active.current[k]!.video
    })
    setFeeds(state)
  }, [])
  const stopSlot = useCallback((k: CameraSlot) => {
    const a = active.current[k]
    delete active.current[k]
    if (a) {
      a.video.pause()
      a.video.srcObject = null
      a.stream.getTracks().forEach(t => t.stop())
    }
    display()
  }, [display])
  const stopAll = useCallback(() => {
    sequence.current++
    starting.current = false
    if (alive.current) setPending(null)
    ;(['shared', 'tiff', 'reco'] as CameraSlot[]).forEach(stopSlot)
  }, [stopSlot])
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; stopAll() }
  }, [stopAll])
  const start = useCallback(async (k: CameraSlot, deviceId?: string) => {
    if (starting.current) return
    const id = ++sequence.current
    starting.current = true
    setPending(k)
    setNotice(null)
    let captured: MediaStream | undefined
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('Camera unsupported', 'NotSupportedError')
      captured = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }), width: { ideal: 960 }, height: { ideal: 540 } },
      })
      if (!alive.current || sequence.current !== id) return
      const track = captured.getVideoTracks()[0]
      if (!track) throw new DOMException('Camera unavailable', 'NotFoundError')
      const usingId = track.getSettings().deviceId
      if (k !== 'shared' && usingId && (['tiff', 'reco'] as CameraSlot[]).some(
        slot => slot !== k && active.current[slot]?.stream.getVideoTracks()[0]?.getSettings().deviceId === usingId,
      )) {
        setNotice('That camera is already in the other host slot. Choose another camera or use Shared camera.')
        return
      }
      const el = document.createElement('video')
      el.muted = true
      el.playsInline = true
      el.srcObject = captured
      await el.play()
      if (!alive.current || sequence.current !== id) { el.srcObject = null; return }
      if (k === 'shared') { stopSlot('tiff'); stopSlot('reco') }
      else stopSlot('shared')
      stopSlot(k)
      active.current[k] = { stream: captured, video: el }
      const current = captured
      captured = undefined
      track.addEventListener('ended', () => {
        if (active.current[k]?.stream !== current || !alive.current) return
        stopSlot(k)
        setNotice('A camera disconnected. Reconnect it or switch to the artwork.')
      }, { once: true })
      display()
      void navigator.mediaDevices.enumerateDevices().then(all => {
        if (alive.current && sequence.current === id) setDevices(all.filter(d => d.kind === 'videoinput'))
      }).catch(() => {})
    } catch (err) {
      if (!alive.current || sequence.current !== id) return
      const code = err instanceof DOMException ? err.name : ''
      setNotice(code === 'NotAllowedError' ? 'Camera permission was blocked. Allow it in site settings, then retry.'
        : code === 'NotFoundError' ? 'No camera found. Connect a camera and try again.'
        : 'The camera could not open. Close other apps using it and retry.')
    } finally {
      captured?.getTracks().forEach(t => t.stop())
      if (alive.current && sequence.current === id) { starting.current = false; setPending(null) }
    }
  }, [display, stopSlot])
  return { feeds, devices, start, stopAll, notice, pending }
}
