'use client'
import {drawIllustratedCast,ILLUSTRATED_CAST_CAMERA} from '@/lib/illustrated-cast-motion'
import {drawGraphicNovelDesk,drawGraphicNovelRoom} from '@/lib/graphic-novel-set'
import {drawCinematicPackage} from '@/lib/cinematic-canvas'
import type {CinematicFrame} from '@/lib/cinematic-package'
import {performanceTarget,smoothPerformance,REST_POSE,type HostPose,type PerformanceHost} from '@/lib/host-performance'
import { APPROVED_HOST_FRAMES } from '@/lib/approved-host-frames'
import { useRef, useEffect, useState, type RefObject, type MutableRefObject } from 'react'
import { CameraShot } from '@/lib/types'
import { DirectorFrame } from '@/lib/performance-director'
import type { VoiceLipSyncState } from '@/lib/voice-lip-sync'
import type { CameraFeeds } from '@/hooks/useLiveCameras'
import {SKYLINE_FRAME,boundedSkylineDelivery,skylineJaw,skylineShot,type SkylineRenderer} from '@/lib/private-skyline'

export type OfflineStageFrame={
  frame:DirectorFrame|null; camera:CameraShot; avatarSpeech?:StageProps['avatarSpeech']; cinematic?:CinematicFrame;
}
export type OfflineStagePaint=(timeMs:number,input:OfflineStageFrame)=>void

interface StageProps {
  graphicNovel?:boolean
  skylineReview?:boolean
  skylineTime?:number
  recoCap?:boolean
  illustratedPreview?:Blob
  offlinePaintRef?:MutableRefObject<OfflineStagePaint|null>
  frame: DirectorFrame | null
  camera: CameraShot
  width: number
  height: number
  isRecording?: boolean
  liveFeeds?: CameraFeeds
  broadcast?: boolean
  showCaptions?: boolean
  suspended?: boolean
  onCapturedFrame?: () => void
  canvasRef?: RefObject<HTMLCanvasElement>
  avatarSpeech?: { host: 'tiff' | 'reco'; signal: VoiceLipSyncState }
  readAuditionSpeech?: () => StageProps['avatarSpeech']
  soloHost?: 'tiff' | 'reco'
  cinematic?: CinematicFrame
  naturalPerformance?: boolean
  onAssetState?: (state:'loading'|'ready'|'failed')=>void
}

function drawCitySkylightWindows(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const windowTop = 0
  const windowBottom = h * 0.45

  // Dark night sky gradient
  const skyGrad = ctx.createLinearGradient(0, windowTop, 0, windowBottom)
  skyGrad.addColorStop(0, '#060818')
  skyGrad.addColorStop(0.5, '#0a0f28')
  skyGrad.addColorStop(1, '#0e1430')
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, windowTop, w, windowBottom)

  // Window frame pillars
  const pillarW = w * 0.015
  const pillars = [0, w * 0.25, w * 0.5, w * 0.75, w]
  ctx.fillStyle = '#0a0a12'
  for (const px of pillars) {
    ctx.fillRect(px - pillarW / 2, windowTop, pillarW, windowBottom)
  }

  // City skyline silhouette
  ctx.fillStyle = '#0c1020'
  const buildings = [
    { x: w * 0.03, bw: w * 0.06, bh: windowBottom * 0.55 },
    { x: w * 0.10, bw: w * 0.04, bh: windowBottom * 0.72 },
    { x: w * 0.15, bw: w * 0.07, bh: windowBottom * 0.65 },
    { x: w * 0.24, bw: w * 0.05, bh: windowBottom * 0.80 },
    { x: w * 0.30, bw: w * 0.06, bh: windowBottom * 0.60 },
    { x: w * 0.37, bw: w * 0.04, bh: windowBottom * 0.50 },
    { x: w * 0.42, bw: w * 0.08, bh: windowBottom * 0.75 },
    { x: w * 0.52, bw: w * 0.05, bh: windowBottom * 0.85 },
    { x: w * 0.58, bw: w * 0.06, bh: windowBottom * 0.62 },
    { x: w * 0.65, bw: w * 0.07, bh: windowBottom * 0.70 },
    { x: w * 0.74, bw: w * 0.04, bh: windowBottom * 0.58 },
    { x: w * 0.79, bw: w * 0.06, bh: windowBottom * 0.78 },
    { x: w * 0.86, bw: w * 0.05, bh: windowBottom * 0.65 },
    { x: w * 0.92, bw: w * 0.07, bh: windowBottom * 0.55 },
  ]
  for (const b of buildings) {
    ctx.fillRect(b.x, windowBottom - b.bh, b.bw, b.bh)
  }

  // Lit windows on buildings
  ctx.fillStyle = 'rgba(255, 220, 120, 0.4)'
  for (const b of buildings) {
    const cols = Math.floor(b.bw / (w * 0.012))
    const rows = Math.floor(b.bh / (windowBottom * 0.08))
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.sin(b.x * 7 + r * 3.7 + c * 5.3) > 0.1) {
          const wx = b.x + 3 + c * (b.bw / cols)
          const wy = windowBottom - b.bh + 5 + r * (b.bh / rows)
          ctx.globalAlpha = 0.2 + Math.abs(Math.sin(b.x + r + c)) * 0.4
          ctx.fillRect(wx, wy, w * 0.006, windowBottom * 0.03)
        }
      }
    }
  }
  ctx.globalAlpha = 1

  // Horizon glow
  const horizonGlow = ctx.createLinearGradient(0, windowBottom * 0.7, 0, windowBottom)
  horizonGlow.addColorStop(0, 'rgba(30, 40, 80, 0)')
  horizonGlow.addColorStop(1, 'rgba(40, 55, 100, 0.15)')
  ctx.fillStyle = horizonGlow
  ctx.fillRect(0, windowBottom * 0.7, w, windowBottom * 0.3)
}

function drawBrandingScreen(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const sx = w * 0.3
  const sy = h * 0.06
  const sw = w * 0.4
  const sh = h * 0.18

  // Screen bezel
  ctx.fillStyle = '#0a0a0e'
  ctx.beginPath()
  ctx.roundRect(sx - 4, sy - 4, sw + 8, sh + 8, 4)
  ctx.fill()

  // Gold trim
  ctx.strokeStyle = 'rgba(255, 182, 39, 0.48)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(sx - 4, sy - 4, sw + 8, sh + 8, 4)
  ctx.stroke()

  // Screen background — deep teal gradient
  const screenGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh)
  screenGrad.addColorStop(0, '#0a2a30')
  screenGrad.addColorStop(0.5, '#0e3540')
  screenGrad.addColorStop(1, '#0a2a30')
  ctx.fillStyle = screenGrad
  ctx.fillRect(sx, sy, sw, sh)

  // Animated subtle pattern
  ctx.globalAlpha = 0.05
  for (let i = 0; i < 8; i++) {
    const lineX = sx + (i * sw / 8) + Math.sin(time * 0.5 + i) * 10
    ctx.strokeStyle = 'rgba(74, 175, 184, 0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(lineX, sy)
    ctx.lineTo(lineX + sw * 0.05, sy + sh)
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // "UPFRONT 360°" main title
  ctx.fillStyle = '#FFB627'
  ctx.font = `bold ${Math.min(sw * 0.1, 28)}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UPFRONT 360°', sx + sw / 2, sy + sh * 0.35)

  // "WITH TIFF & RECO" subtitle
  ctx.fillStyle = 'rgba(255, 182, 39, 0.82)'
  ctx.font = `bold ${Math.min(sw * 0.045, 12)}px sans-serif`
  ctx.fillText('WITH TIFF & RECO', sx + sw / 2, sy + sh * 0.55)

  // Tagline
  ctx.fillStyle = 'rgba(200, 210, 220, 0.5)'
  ctx.font = `italic ${Math.min(sw * 0.035, 10)}px sans-serif`
  ctx.fillText('STEADY COURSE. STRONG SYSTEMS.', sx + sw / 2, sy + sh * 0.75)

  // Subtle glow behind screen
  const screenGlow = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, 10, sx + sw / 2, sy + sh / 2, sw * 0.6)
  screenGlow.addColorStop(0, 'rgba(74, 175, 184, 0.06)')
  screenGlow.addColorStop(1, 'rgba(74, 175, 184, 0)')
  ctx.fillStyle = screenGlow
  ctx.fillRect(sx - sw * 0.2, sy - sh * 0.3, sw * 1.4, sh * 1.6)
}

function drawNewsDesk(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const deskY = h * 0.62
  const deskH = h * 0.14
  const curveDepth = h * 0.03

  // Desk shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.beginPath()
  ctx.ellipse(w / 2, deskY + deskH + 5, w * 0.48, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  // Main desk body — dark wood/composite
  const deskGrad = ctx.createLinearGradient(0, deskY, 0, deskY + deskH)
  deskGrad.addColorStop(0, '#1a1820')
  deskGrad.addColorStop(0.3, '#22202a')
  deskGrad.addColorStop(1, '#14121a')
  ctx.fillStyle = deskGrad

  ctx.beginPath()
  ctx.moveTo(w * 0.05, deskY)
  ctx.quadraticCurveTo(w * 0.5, deskY - curveDepth, w * 0.95, deskY)
  ctx.lineTo(w * 0.95, deskY + deskH)
  ctx.quadraticCurveTo(w * 0.5, deskY + deskH + curveDepth * 0.5, w * 0.05, deskY + deskH)
  ctx.closePath()
  ctx.fill()

  // Bold outline on desk
  ctx.strokeStyle = '#0a0a0e'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Teal LED accent strip along desk front edge
  const ledGrad = ctx.createLinearGradient(w * 0.08, 0, w * 0.92, 0)
  ledGrad.addColorStop(0, 'rgba(74, 175, 184, 0.1)')
  ledGrad.addColorStop(0.2, 'rgba(74, 175, 184, 0.7)')
  ledGrad.addColorStop(0.5, 'rgba(90, 200, 210, 0.9)')
  ledGrad.addColorStop(0.8, 'rgba(74, 175, 184, 0.7)')
  ledGrad.addColorStop(1, 'rgba(74, 175, 184, 0.1)')
  ctx.strokeStyle = ledGrad
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(w * 0.08, deskY + deskH - 2)
  ctx.quadraticCurveTo(w * 0.5, deskY + deskH + curveDepth * 0.5 - 2, w * 0.92, deskY + deskH - 2)
  ctx.stroke()

  // LED glow below
  const ledGlow = ctx.createLinearGradient(0, deskY + deskH, 0, deskY + deskH + 20)
  ledGlow.addColorStop(0, 'rgba(74, 175, 184, 0.15)')
  ledGlow.addColorStop(1, 'rgba(74, 175, 184, 0)')
  ctx.fillStyle = ledGlow
  ctx.fillRect(w * 0.1, deskY + deskH, w * 0.8, 20)

  // Gold trim line along desk top
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(w * 0.07, deskY + 1)
  ctx.quadraticCurveTo(w * 0.5, deskY - curveDepth + 1, w * 0.93, deskY + 1)
  ctx.stroke()

  // Desk surface highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)'
  ctx.beginPath()
  ctx.moveTo(w * 0.1, deskY + 2)
  ctx.quadraticCurveTo(w * 0.5, deskY - curveDepth + 2, w * 0.9, deskY + 2)
  ctx.lineTo(w * 0.9, deskY + deskH * 0.3)
  ctx.quadraticCurveTo(w * 0.5, deskY + deskH * 0.3 - curveDepth * 0.3, w * 0.1, deskY + deskH * 0.3)
  ctx.closePath()
  ctx.fill()
}

function drawDeskMicrophones(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const deskY = h * 0.62
  const micPositions = [
    { x: w * 0.28, facingRight: true },
    { x: w * 0.72, facingRight: false },
  ]

  for (const mic of micPositions) {
    ctx.save()
    ctx.translate(mic.x, deskY - 5)
    if (mic.facingRight) ctx.scale(-1, 1)

    const scale = Math.min(w, h) * 0.0012

    // Stand base
    ctx.fillStyle = '#1a1a22'
    ctx.beginPath()
    ctx.ellipse(0, 0, 12 * scale, 4 * scale, 0, 0, Math.PI * 2)
    ctx.fill()

    // Stand arm
    ctx.strokeStyle = '#2a2a35'
    ctx.lineWidth = 2.5 * scale
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-5 * scale, -40 * scale)
    ctx.lineTo(-8 * scale, -55 * scale)
    ctx.stroke()

    // Mic body (condenser style)
    const micGrad = ctx.createLinearGradient(-12 * scale, -70 * scale, 0, -70 * scale)
    micGrad.addColorStop(0, '#3a3a42')
    micGrad.addColorStop(0.4, '#52525e')
    micGrad.addColorStop(1, '#2a2a32')
    ctx.fillStyle = micGrad
    ctx.beginPath()
    ctx.roundRect(-14 * scale, -80 * scale, 12 * scale, 35 * scale, 4 * scale)
    ctx.fill()

    // Grille
    ctx.fillStyle = '#28282e'
    ctx.beginPath()
    ctx.roundRect(-13 * scale, -78 * scale, 10 * scale, 16 * scale, [3 * scale, 3 * scale, 0, 0])
    ctx.fill()

    // Grille dots
    ctx.fillStyle = 'rgba(80, 80, 95, 0.4)'
    for (let gx = 0; gx < 3; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        ctx.beginPath()
        ctx.arc(-10 * scale + gx * 3 * scale, -75 * scale + gy * 3.5 * scale, 0.8 * scale, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.restore()
  }
}

function drawDeskProps(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const deskY = h * 0.62

  // Globe on left side
  const globeX = w * 0.1
  const globeY = deskY - 20
  const globeR = Math.min(w, h) * 0.025

  // Globe stand
  ctx.fillStyle = '#c0a060'
  ctx.fillRect(globeX - 1.5, globeY + globeR - 2, 3, 10)
  ctx.beginPath()
  ctx.ellipse(globeX, globeY + globeR + 8, 6, 2, 0, 0, Math.PI * 2)
  ctx.fill()

  // Globe sphere
  const globeGrad = ctx.createRadialGradient(globeX - 3, globeY - 3, 2, globeX, globeY, globeR)
  globeGrad.addColorStop(0, '#2a5a6a')
  globeGrad.addColorStop(0.6, '#1a3a4a')
  globeGrad.addColorStop(1, '#0a2a3a')
  ctx.fillStyle = globeGrad
  ctx.beginPath()
  ctx.arc(globeX, globeY, globeR, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.4)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Globe meridians
  ctx.strokeStyle = 'rgba(100, 180, 160, 0.3)'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.ellipse(globeX, globeY, globeR * 0.4, globeR, 0.3, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(globeX, globeY, globeR, globeR * 0.4, 0, 0, Math.PI * 2)
  ctx.stroke()

  // Crystal/diamond piece on right side
  const crystalX = w * 0.9
  const crystalY = deskY - 15
  const cs = Math.min(w, h) * 0.015

  ctx.fillStyle = 'rgba(180, 200, 220, 0.3)'
  ctx.beginPath()
  ctx.moveTo(crystalX, crystalY - cs * 2)
  ctx.lineTo(crystalX + cs, crystalY - cs * 0.5)
  ctx.lineTo(crystalX + cs * 0.6, crystalY + cs)
  ctx.lineTo(crystalX - cs * 0.6, crystalY + cs)
  ctx.lineTo(crystalX - cs, crystalY - cs * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(200, 220, 240, 0.4)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Crystal sparkle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.beginPath()
  ctx.arc(crystalX - cs * 0.3, crystalY - cs, 1.5, 0, Math.PI * 2)
  ctx.fill()

  // Gold coffee mugs
  for (const mugX of [w * 0.2, w * 0.8]) {
    const mugY = deskY - 8
    const mugW = 8
    const mugH = 10

    // Mug body
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.roundRect(mugX - mugW / 2, mugY - mugH, mugW, mugH, [0, 0, 2, 2])
    ctx.fill()

    // Mug handle
    ctx.strokeStyle = '#c0a060'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(mugX + mugW / 2 + 2, mugY - mugH * 0.5, 3, -Math.PI / 2, Math.PI / 2)
    ctx.stroke()

    // Crown logo on mug
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(mugX - 3, mugY - mugH * 0.4)
    ctx.lineTo(mugX - 2, mugY - mugH * 0.65)
    ctx.lineTo(mugX, mugY - mugH * 0.5)
    ctx.lineTo(mugX + 2, mugY - mugH * 0.65)
    ctx.lineTo(mugX + 3, mugY - mugH * 0.4)
    ctx.stroke()
  }
}

function drawStudioLighting(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Key lights — warm amber pools from above
  const lights = [
    { x: w * 0.3, intensity: 0.08 },
    { x: w * 0.7, intensity: 0.08 },
    { x: w * 0.5, intensity: 0.04 },
  ]

  for (const light of lights) {
    const gradient = ctx.createRadialGradient(light.x, h * 0.1, 0, light.x, h * 0.1, h * 0.5)
    gradient.addColorStop(0, `rgba(255, 210, 150, ${light.intensity})`)
    gradient.addColorStop(0.5, `rgba(255, 190, 120, ${light.intensity * 0.3})`)
    gradient.addColorStop(1, 'rgba(255, 190, 120, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(light.x - h * 0.5, 0, h, h * 0.6)
  }

  // Ceiling light fixtures
  for (const lx of [w * 0.25, w * 0.75]) {
    ctx.fillStyle = '#1e1e28'
    ctx.fillRect(lx - 10, 0, 20, 6)
    ctx.fillStyle = '#16161e'
    ctx.beginPath()
    ctx.moveTo(lx - 12, 6)
    ctx.lineTo(lx - 6, 14)
    ctx.lineTo(lx + 6, 14)
    ctx.lineTo(lx + 12, 6)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 210, 140, 0.15)'
    ctx.beginPath()
    ctx.arc(lx, 11, 3, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawTallyLight(ctx: CanvasRenderingContext2D, w: number, _h: number, isRecording: boolean, time: number) {
  const tx = w / 2
  const ty = 18

  ctx.fillStyle = '#1a1a22'
  ctx.beginPath()
  ctx.roundRect(tx - 45, ty - 10, 90, 20, 4)
  ctx.fill()
  ctx.strokeStyle = 'rgba(60, 60, 80, 0.3)'
  ctx.lineWidth = 1
  ctx.stroke()

  if (isRecording) {
    const pulse = Math.sin(time * 4) * 0.3 + 0.7
    const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60)
    glow.addColorStop(0, `rgba(255, 50, 50, ${0.15 * pulse})`)
    glow.addColorStop(1, 'rgba(255, 50, 50, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(tx - 60, ty - 30, 120, 60)

    ctx.fillStyle = `rgba(255, 40, 40, ${pulse})`
    ctx.beginPath()
    ctx.arc(tx - 25, ty, 5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = `rgba(255, 60, 60, ${pulse})`
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('ON AIR', tx + 8, ty + 4)
  } else {
    ctx.fillStyle = 'rgba(80, 30, 30, 0.4)'
    ctx.beginPath()
    ctx.arc(tx - 25, ty, 5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(100, 100, 120, 0.3)'
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('STANDBY', tx + 10, ty + 4)
  }
}

function drawGoldTrim(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.15)'
  ctx.lineWidth = 1

  // Ceiling trim
  ctx.beginPath()
  ctx.moveTo(0, h * 0.01)
  ctx.lineTo(w, h * 0.01)
  ctx.stroke()

  // Side trim pillars
  for (const side of [w * 0.02, w * 0.98]) {
    ctx.beginPath()
    ctx.moveTo(side, 0)
    ctx.lineTo(side, h * 0.45)
    ctx.stroke()
  }
}

function drawFloor(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const floorY = h * 0.78
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h)
  floorGrad.addColorStop(0, '#10101a')
  floorGrad.addColorStop(0.5, '#0c0c14')
  floorGrad.addColorStop(1, '#08080e')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, floorY, w, h - floorY)

  // Floor edge
  ctx.strokeStyle = 'rgba(60, 60, 80, 0.1)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, floorY)
  ctx.lineTo(w, floorY)
  ctx.stroke()

  // Subtle floor reflection of teal LED
  const floorGlow = ctx.createRadialGradient(w / 2, floorY + 5, 10, w / 2, floorY + 5, w * 0.4)
  floorGlow.addColorStop(0, 'rgba(74, 175, 184, 0.04)')
  floorGlow.addColorStop(1, 'rgba(74, 175, 184, 0)')
  ctx.fillStyle = floorGlow
  ctx.fillRect(0, floorY, w, h * 0.1)
}

function drawStudioBackground(ctx: CanvasRenderingContext2D, w: number, h: number, isRecording: boolean, time: number, foreground = true) {
  // Base dark studio fill
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#08081a')
  bg.addColorStop(0.3, '#0c0c1e')
  bg.addColorStop(0.6, '#0a0a16')
  bg.addColorStop(1, '#060610')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Floor-to-ceiling windows with city skyline
  drawCitySkylightWindows(ctx, w, h)

  // Studio wall behind desk (below windows)
  const wallGrad = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.78)
  wallGrad.addColorStop(0, '#0e0e1a')
  wallGrad.addColorStop(1, '#12121e')
  ctx.fillStyle = wallGrad
  ctx.fillRect(0, h * 0.44, w, h * 0.34)

  // Gold trim throughout
  drawGoldTrim(ctx, w, h)

  // Branding screen
  drawBrandingScreen(ctx, w, h, time)

  // Studio lighting from above
  drawStudioLighting(ctx, w, h)

  // Floor
  drawFloor(ctx, w, h)

  if (!foreground) return

  // News desk
  drawNewsDesk(ctx, w, h)

  // Desk props (globe, crystal, mugs)
  drawDeskProps(ctx, w, h)

  // Desk microphones
  drawDeskMicrophones(ctx, w, h)

  // Tally light
  drawTallyLight(ctx, w, h, isRecording, time)
}

/**
 * The published asset is one reference sheet, not a cast scene.
 * Paint exactly the two front reference poses, clipped to their silhouettes.
 * All composition occurs on the canvas read by MediaRecorder.
 */
const cachedContours:Partial<Record<PerformanceHost,{key:string;path:Path2D}>>={}
function portraitContour(name:PerformanceHost,left:number,top:number,w:number,h:number){
 const key=[left,top,w,h].join(':')
 const cached=cachedContours[name]
 if(cached?.key===key)return cached.path
 const path=new Path2D()
 APPROVED_HOST_FRAMES[name].contour.forEach(([u,v],i)=>i?path.lineTo(left+u*w,top+v*h):path.moveTo(left+u*w,top+v*h))
 path.closePath()
 cachedContours[name]={key,path}
 return path
}
const portraitLayout=(host:PerformanceHost,h:number,graphicNovel:boolean)=>({
 anchor:host==='tiff'?(graphicNovel?.575:.315):(graphicNovel?.295:.685),
 height:h*(graphicNovel?1.58:1.13),top:h*(graphicNovel?.023:.105),clip:h*(graphicNovel?.695:.634)
})
function drawApprovedCast(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, soloHost?: StageProps['soloHost'], poses?:Record<PerformanceHost,HostPose>,graphicNovel=false) {
  for (const name of ['tiff','reco'] as const) {
    const {anchor,height:cardH,top,clip}=portraitLayout(name,h,graphicNovel)
    if(soloHost && name!==soloHost)continue
    const card = APPROVED_HOST_FRAMES[name]
    const srcX = img.naturalWidth * card.left
    const srcW = img.naturalWidth * (card.right - card.left)
    const cardW = cardH * srcW / img.naturalHeight
    const left = w * anchor - cardW / 2
    ctx.save()
    ctx.beginPath()
    // Stop below the front desk; don't draw a second set of feet beneath it.
    ctx.rect(0, 0, w, clip)
    ctx.clip()
    const pose=poses?.[name]
    if(pose){
      ctx.translate(w*anchor,h*.49)
      ctx.rotate(pose.roll)
      ctx.translate(-w*anchor+pose.x,-h*.49+pose.y)
    }
    const outline=portraitContour(name,left,top,cardW,cardH)
    if(graphicNovel){
      ctx.strokeStyle='#040a11';ctx.lineWidth=4;ctx.stroke(outline)
      ctx.strokeStyle='#e2b27188';ctx.lineWidth=1.7;ctx.stroke(outline)
    }
    ctx.clip(outline)
    ctx.drawImage(img, srcX, 0, srcW, img.naturalHeight, left, top, cardW, cardH)
    if(graphicNovel){
      const color=ctx.createLinearGradient(left,top,left+cardW,top+cardH*.42)
      color.addColorStop(0,'#ffae5b20');color.addColorStop(.49,'#ffb47714');color.addColorStop(1,'#00d4e334')
      ctx.fillStyle=color;ctx.fillRect(left,top,cardW,cardH)
    }
    if(pose){
      if(pose.blink>.08)paintBlink(ctx,img,name,srcX,srcW,left,top,cardW,cardH,pose.blink)
      if(pose.mouth>.04)drawAvatarMouth(ctx,img,{host:name,signal:{weight:pose.mouth,energy:Math.max(.052,pose.energy),viseme:pose.viseme}},w,h,graphicNovel)
    }
    ctx.restore()
  }
}

// Matching patches sampled from the same portrait. A closing eyelid covers
// the iris without introducing a different-color synthetic eye.
function paintBlink(ctx:CanvasRenderingContext2D,img:HTMLImageElement,host:PerformanceHost,srcX:number,srcW:number,
  left:number,top:number,cardW:number,cardH:number,closed:number){
 const eyes=host==='tiff'?[[.533,.110],[.638,.116]]:[[.460,.101],[.566,.101]]
 const uSize=.032,vSize=.0047
 for(const [u,v] of eyes){
  const x=left+u*cardW,y=top+v*cardH
  const rw=cardW*uSize,rh=cardH*vSize
  ctx.save();ctx.beginPath()
  ctx.ellipse(x,y,rw,rh,0,0,Math.PI*2);ctx.clip()
  ctx.globalAlpha=.91*closed
  const sy=(v-.012)*img.naturalHeight
  ctx.drawImage(img,srcX+(u-uSize)*srcW,sy,uSize*2*srcW,.0075*img.naturalHeight,x-rw,y-rh,rw*2,rh*2)
  ctx.globalAlpha=.64*closed
  ctx.strokeStyle=host==='tiff'?'#503329':'#3c2721';ctx.lineWidth=.63
  ctx.beginPath();ctx.moveTo(x-rw,y);ctx.quadraticCurveTo(x,y+rh*.55,x+rw,y);ctx.stroke()
  ctx.restore()
 }
}

// Calibrated over the approved public artwork. This is a lightweight,
 // audio-driven mouth layer, not a neural likeness renderer.
function drawAvatarMouth(ctx:CanvasRenderingContext2D, img:HTMLImageElement, speech:NonNullable<StageProps['avatarSpeech']>, w:number,h:number,graphicNovel=false) {
  const {host,signal}=speech
  if(signal.viseme==='rest'||signal.energy<0.05||signal.weight<0.04)return false
  const card=APPROVED_HOST_FRAMES[host]
  const {height:cardH,anchor,top}=portraitLayout(host,h,graphicNovel)
  const cardW=cardH*img.naturalWidth*(card.right-card.left)/img.naturalHeight
  const x=w*anchor+(host==='tiff'?.569-.5:.521-.5)*cardW
  const y=top+(host==='tiff'?.147:.128)*cardH
  const rounded=signal.viseme==='oh'||signal.viseme==='oo'||signal.viseme==='wq'
  const closed=signal.viseme==='mbp'
  const teeth=signal.viseme==='ee'||signal.viseme==='fv'||signal.viseme==='stk'||signal.viseme==='ch'
  const weight=Math.max(0,Math.min(1,signal.weight))
  const a=(graphicNovel?1.31:1)*(host==='tiff'?10.5:12)*(rounded?.68:signal.viseme==='ee'?1.16:1)
  const opening=closed?.8:signal.viseme==='fv'?1.8:1.2+Math.min(1,weight*1.2)*(rounded?3.2:4.8)
  const upperLip=host==='tiff'?'#9c5555':'#6f3d32'
  ctx.save()
  ctx.globalAlpha=.5+weight*.48
  ctx.beginPath()
  ctx.moveTo(x-a,y)
  ctx.bezierCurveTo(x-a*.68,y-opening,x-a*.28,y-opening*.82,x,y-opening*.74)
  ctx.bezierCurveTo(x+a*.3,y-opening*.86,x+a*.67,y-opening,x+a,y-.1)
  ctx.bezierCurveTo(x+a*.74,y+opening*.92,x+a*.34,y+opening*1.6,x,y+opening*1.45)
  ctx.bezierCurveTo(x-a*.36,y+opening*1.55,x-a*.75,y+opening*.86,x-a,y)
  ctx.closePath()
  ctx.fillStyle=host==='tiff'?'#421f21':'#261310'
  ctx.fill()
  ctx.strokeStyle=upperLip
  ctx.lineWidth=1.1
  ctx.stroke()
  if(teeth&&opening>1.8){
    ctx.beginPath()
    ctx.moveTo(x-a*.55,y-opening*.22)
    ctx.quadraticCurveTo(x,y-opening*.56,x+a*.55,y-opening*.2)
    ctx.lineTo(x+a*.47,y+opening*.28)
    ctx.quadraticCurveTo(x,y+opening*.55,x-a*.47,y+opening*.28)
    ctx.closePath()
    ctx.fillStyle='#f5dbb7'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x-a*.43,y+opening*.31)
    ctx.quadraticCurveTo(x,y+opening*.52,x+a*.43,y+opening*.31)
    ctx.strokeStyle=upperLip
    ctx.lineWidth=.8
    ctx.stroke()
  } else if(rounded&&!closed){
    ctx.beginPath()
    ctx.ellipse(x,y+opening*.13,a*.34,opening*.44,0,0,Math.PI*2)
    ctx.fillStyle='#12090b'
    ctx.fill()
  }
  ctx.restore()
  return true
}

function drawCameraInset(ctx:CanvasRenderingContext2D, video:HTMLVideoElement, x:number, y:number, w:number,h:number,name:string) {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return false
  const sourceRatio = video.videoWidth / video.videoHeight
  const frameRatio = w / h
  const cropW = sourceRatio > frameRatio ? Math.round(video.videoHeight * frameRatio) : video.videoWidth
  const cropH = sourceRatio > frameRatio ? video.videoHeight : Math.round(video.videoWidth / frameRatio)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,10)
  ctx.clip()
  ctx.drawImage(video,(video.videoWidth-cropW)/2,(video.videoHeight-cropH)/2,cropW,cropH,x,y,w,h)
  const shade = ctx.createLinearGradient(0,y+h-64,0,y+h)
  shade.addColorStop(0,'rgba(6,19,27,0)')
  shade.addColorStop(1,'rgba(6,19,27,0.92)')
  ctx.fillStyle=shade
  ctx.fillRect(x,y+h-64,w,64)
  ctx.fillStyle='#a7faf1'
  ctx.font='600 14px system-ui'
  ctx.textAlign='left'
  ctx.textBaseline='middle'
  ctx.fillText(name+' • LIVE CAMERA',x+14,y+h-18)
  ctx.restore()
  ctx.save()
  ctx.strokeStyle='#38c3b6'
  ctx.lineWidth=1.5
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,10)
  ctx.stroke()
  ctx.restore()
  return true
}

function drawBroadcastCaption(ctx:CanvasRenderingContext2D, frame:DirectorFrame|null) {
  if (!frame?.captionText || !frame.captionSpeaker) return
  const speaker = frame.captionSpeaker === 'tiff' ? 'TIFF' : frame.captionSpeaker === 'reco' ? 'RECO' : 'GUEST'
  const text = frame.captionText.replace(/\s+/g,' ').trim()
  if (!text) return
  ctx.save()
  ctx.font='600 20px system-ui'
  const lines:string[]=[]
  let part=''
  for (const word of text.split(' ')) {
    const next = part ? part+' '+word : word
    if (part && ctx.measureText(next).width>720) {lines.push(part);part=word}
    else part=next
  }
  if (part) lines.push(part)
  const shown = lines.slice(0,3)
  if (lines.length>3) shown[2] = shown[2].slice(0,66).trimEnd() + '…'
  const boxH = 50 + shown.length*25
  const y = 522-boxH
  ctx.beginPath()
  ctx.roundRect(88,y,784,boxH,10)
  ctx.fillStyle='rgba(6,14,24,0.94)'
  ctx.fill()
  ctx.fillStyle=frame.captionSpeaker === 'tiff' ? '#efcd84' : '#aaf5ee'
  ctx.font='700 12px system-ui'
  ctx.textAlign='left'
  ctx.textBaseline='middle'
  ctx.fillText(speaker,109,y+19)
  ctx.fillStyle='#fff'
  ctx.font='600 20px system-ui'
  shown.forEach((line,i)=>ctx.fillText(line,109,y+42+i*25,730))
  ctx.restore()
}

export default function Stage({
  graphicNovel=false,skylineReview=false,skylineTime=0,recoCap=true,illustratedPreview,offlinePaintRef,frame,camera,isRecording=false,liveFeeds,broadcast=false,showCaptions=false,suspended=false,avatarSpeech,soloHost,cinematic,naturalPerformance=false,onAssetState,onCapturedFrame,canvasRef:forwardedCanvasRef,
}: StageProps) {
  const width=960
  const height=540
  const internalCanvasRef=useRef<HTMLCanvasElement>(null)
  const canvasRef=forwardedCanvasRef??internalCanvasRef
  const backdropRef=useRef<HTMLImageElement|null>(null)
  const portraitImageRef=useRef<HTMLImageElement|null>(null)
  const approvedDuoRef=useRef<HTMLImageElement|null>(null)
  const [assetState,setAssetState]=useState<'loading'|'ready'|'failed'>('loading')
  const [skylineAsset,setSkylineAsset]=useState<'loading'|'ready'|'failed'>('loading')
  const bridge=useRef<HTMLIFrameElement>(null)
  const renderer=useRef<SkylineRenderer|null>(null)
  const useSkyline=skylineReview&&skylineAsset==='ready'
  // If the private fitted bridge cannot initialize, keep the broadcast canvas usable.
  // The approved cinematic stage remains the free recording fallback.
  const stageAsset=useSkyline?'ready':assetState
  useEffect(()=>{onAssetState?.(stageAsset)},[stageAsset,onAssetState])
  useEffect(()=>{
    if(skylineReview&&skylineAsset!=='failed')return
    let stopped=false
    let timer=0
    const expires=performance.now()+15000
    setSkylineAsset('loading')
    function look(){
      if(stopped)return
      try {
        const w=bridge.current?.contentWindow as (Window&{upfrontSkyline?:SkylineRenderer})|null
        if(w?.location.origin===location.origin&&w.upfrontSkyline?.render){renderer.current=w.upfrontSkyline;setSkylineAsset('ready');return}
      }catch{}
      if(performance.now()>=expires){setSkylineAsset('failed');return}
      timer=window.setTimeout(look,80)
    }
    look()
    return ()=>{stopped=true;window.clearTimeout(timer);renderer.current=null}
  },[skylineReview])
  const current=useRef({frame,camera,isRecording,liveFeeds,broadcast,showCaptions,avatarSpeech,soloHost,cinematic,naturalPerformance,skylineTime,recoCap})

  useEffect(() => { current.current={frame,camera,isRecording,liveFeeds,broadcast,showCaptions,avatarSpeech,soloHost,cinematic,naturalPerformance,skylineTime,recoCap} })
  const artworkForReview=graphicNovel&&!isRecording&&!soloHost&&illustratedPreview
  useEffect(() => {
    if(skylineReview)return
    const image=new Image()
    const src=artworkForReview?URL.createObjectURL(artworkForReview):'/tiff-reco-fullbody.webp'
    let active=true
    setAssetState('loading')
    backdropRef.current=null
    portraitImageRef.current=null
    approvedDuoRef.current=null
    const load=(image:HTMLImageElement,url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{
      image.onload=()=>resolve(image);image.onerror=reject;image.src=url
    })
    const duo=artworkForReview?null:new Image()
    Promise.all([
      load(image,src),
      duo?load(duo,'/approved-duo-stage.png?v=avatars-100').catch(()=>null):Promise.resolve(null),
      artworkForReview?load(new Image(),'/review/after-hours-empty-set.webp').catch(()=>null):Promise.resolve(null),
    ]).then(([host,loadedDuo,background])=>{
      if(!active)return
      portraitImageRef.current=host;backdropRef.current=background;setAssetState('ready')
      approvedDuoRef.current=loadedDuo
    },()=>{if(active)setAssetState('failed')})
    return ()=>{
      active=false
      if(artworkForReview)URL.revokeObjectURL(src)
    }
  },[artworkForReview,skylineReview,skylineAsset])

  useEffect(() => {
    if (suspended || (skylineReview && skylineAsset!=='ready' && skylineAsset!=='failed')) return
    const canvas=canvasRef.current
    const ctx=canvas?.getContext('2d')
    if (!canvas||!ctx) return
    if (canvas.width!==width) canvas.width=width
    if (canvas.height!==height) canvas.height=height
    const set=document.createElement('canvas')
    set.width=width
    set.height=height
    const setContext=set.getContext('2d')
    const foreground=document.createElement('canvas')
    foreground.width=width;foreground.height=height
    const foregroundContext=foreground.getContext('2d')
    if(!setContext||!foregroundContext)return
    let lastPortrait:HTMLImageElement|null|undefined
    let lastSoloHost:StageProps['soloHost']
    let lastNatural=false
    let rigStarted:number|undefined
    const poses:Record<PerformanceHost,HostPose>={tiff:REST_POSE,reco:REST_POSE}
    let frameId=0
    let last:number|undefined
    let lastX=0,lastY=0,lastScale=1
    let lastSkylinePose=''
    const paint=(time:number,input?:OfflineStageFrame)=>{
      const data=input?{...current.current,...input,avatarSpeech:input.avatarSpeech,cinematic:input.cinematic,liveFeeds:undefined,isRecording:false}:current.current
      if(useSkyline){
        const rig=renderer.current
        if(!rig)throw new Error('The 3D stage is not ready.')
        const articulation=(host:PerformanceHost)=>{
          const voice=data.avatarSpeech?.host===host?data.avatarSpeech.signal:undefined
          const pose=data.frame?.[host]
          const shape=voice?.viseme??pose?.viseme
          return {shape,jaw:skylineJaw(shape,voice?.weight??pose?.visemeWeight,!!voice||!!pose?.isSpeaking),delivery:boundedSkylineDelivery(pose?.headNod,pose?.headTilt),performance:{gesture:pose?.isSpeaking?Math.max(0,Math.min(1,pose.gestureProgress)):0,ack:pose?.isSpeaking?0:Math.max(0,Math.min(1,pose?.listenerIntensity??0))}}
        }
        const shot=skylineShot(data.camera),playTime=input?time/1000:data.skylineTime
        const tiff=articulation('tiff'),reco=articulation('reco')
        const tag=JSON.stringify([playTime,shot,tiff,reco,data.recoCap,data.showCaptions,data.frame?.captionText,data.cinematic?.phase])
        if(!input&&tag===lastSkylinePose)return
        lastSkylinePose=tag
        const picture=rig.render({shot,time:playTime,tiff:tiff.jaw,reco:reco.jaw,tiffShape:tiff.shape,recoShape:reco.shape,tiffDelivery:tiff.delivery,recoDelivery:reco.delivery,tiffPerformance:tiff.performance,recoPerformance:reco.performance,recoCap:data.recoCap})
        if(picture.width!==width||picture.height!==height)throw new Error('The 3D stage returned an unexpected picture size.')
        ctx.drawImage(picture,0,0,width,height)
        canvas.dataset.skylineShot=shot
        if(data.cinematic)drawCinematicPackage(ctx,data.cinematic,width,height)
        if(data.showCaptions&&data.cinematic?.phase!=='opening'&&data.cinematic?.phase!=='closing')drawBroadcastCaption(ctx,data.frame)
        last=time
        return
      }
      const dt=last===undefined?33:time-last
      rigStarted??=time
      const factor=data.cinematic?.look.camera==='cut'?1:Math.min(1,1-Math.exp(-dt/120))
      last=time
      const phase=time/1000
      const portrait=portraitImageRef.current
      const approvedDuo=approvedDuoRef.current
      if (lastPortrait!==portrait || lastSoloHost!==data.soloHost || lastNatural!==data.naturalPerformance) {
        lastPortrait=portrait
        lastSoloHost=data.soloHost
        lastNatural=data.naturalPerformance
        setContext.clearRect(0,0,width,height)
        foregroundContext.clearRect(0,0,width,height)
        if(artworkForReview&&backdropRef.current)setContext.drawImage(backdropRef.current,0,0,width,height)
        else if(approvedDuo)setContext.drawImage(approvedDuo,0,0,width,height)
        else if(graphicNovel)drawGraphicNovelRoom(setContext)
        else drawStudioBackground(setContext,width,height,false,0,false)
        if(portrait&&!approvedDuo&&!lastNatural&&!artworkForReview)drawApprovedCast(setContext,portrait,width,height,data.soloHost,undefined,graphicNovel)
        const desk=lastNatural||artworkForReview?foregroundContext:setContext
        if(!approvedDuo){
          if(graphicNovel)drawGraphicNovelDesk(desk,!!artworkForReview)
          else {drawNewsDesk(desk,width,height);drawDeskProps(desk,width,height);drawDeskMicrophones(desk,width,height)}
        }
      }
      const feeds=data.liveFeeds
      const cameras=Boolean(feeds?.shared||feeds?.tiff||feeds?.reco)
      const isTiff=data.broadcast&&data.camera==='closeup-tiff'
      const isReco=data.broadcast&&data.camera==='closeup-reco'
      const close=isTiff||isReco
      const fullInset=feeds?.shared || (isTiff?feeds?.tiff:isReco?feeds?.reco:undefined)
      const pushIn=close&&!fullInset
      const anchor=artworkForReview?ILLUSTRATED_CAST_CAMERA[isTiff?'tiff':'reco']:portraitLayout(isTiff?'tiff':'reco',height,graphicNovel).anchor
      const pan=artworkForReview?Math.max(-width*.057,Math.min(width*.057,width*(.5-anchor))):width*(.5-anchor)
      lastX+=(pushIn?pan-lastX:-lastX)*factor
      lastY+=((pushIn?height*(artworkForReview?.025:graphicNovel?.11:.132):0)-lastY)*factor
      const dolly=data.cinematic?.phase==='program'&&data.cinematic.look.camera==='dolly'&&!cameras
        ?Math.min(1,Math.max(0,(data.cinematic.elapsed-2500)/4200))*(pushIn?.085:.034):0
      lastScale+=((pushIn?(artworkForReview?1.16:graphicNovel?1.54:1.86):1)+dolly-lastScale)*factor
      ctx.setTransform(1,0,0,1,0,0)
      ctx.fillStyle='#080e18'
      ctx.fillRect(0,0,width,height)
      ctx.save()
      ctx.translate(width/2,height/2)
      ctx.scale(lastScale,lastScale)
      ctx.translate(-width/2+lastX,-height/2+lastY)
      ctx.drawImage(set,0,0)
      let animated=false
      if(portrait&&!approvedDuo&&(data.naturalPerformance||artworkForReview)){
        const currentSpeaker=data.avatarSpeech?.host??data.frame?.captionSpeaker
        for(const host of ['tiff','reco'] as const){
          const voice=data.avatarSpeech?.host===host?data.avatarSpeech.signal:undefined
          poses[host]=smoothPerformance(poses[host],performanceTarget(host,time-rigStarted,data.frame?.[host],voice,!!currentSpeaker&&currentSpeaker!==host),dt)
        }
        if(artworkForReview)drawIllustratedCast(ctx,portrait,poses,width,height)
        else drawApprovedCast(ctx,portrait,width,height,data.soloHost,poses,graphicNovel)
        ctx.drawImage(foreground,0,0)
        animated=!!data.avatarSpeech&&poses[data.avatarSpeech.host].mouth>.05
        const blink=data.soloHost?poses[data.soloHost].blink:Math.max(poses.tiff.blink,poses.reco.blink)
        const mode=blink>.52?'blink':'idle'
        if(canvas.dataset.performanceRig!==mode)canvas.dataset.performanceRig=mode
      }else{
        if(canvas.dataset.performanceRig)delete canvas.dataset.performanceRig
        animated=!!(portrait && data.avatarSpeech && drawAvatarMouth(ctx,portrait,data.avatarSpeech,width,height,graphicNovel))
      }
      if(data.avatarSpeech){if(canvas.dataset.avatarMotion!==(animated?'active':'rest'))canvas.dataset.avatarMotion=animated?'active':'rest'}
      else if(canvas.dataset.avatarMotion)delete canvas.dataset.avatarMotion
      ctx.restore()
      if (cameras) {
        if (fullInset) drawCameraInset(ctx,fullInset,224,74,512,326,feeds?.shared?'TIFF & RECO':isTiff?'TIFF':'RECO')
        else if (!close && feeds) {
          if (feeds.tiff) drawCameraInset(ctx,feeds.tiff,graphicNovel?502:68,85,390,275,'TIFF')
          if (feeds.reco) drawCameraInset(ctx,feeds.reco,graphicNovel?68:502,85,390,275,'RECO')
        }
      }
      if(!artworkForReview)drawTallyLight(ctx,width,height,data.isRecording,phase)
      if(data.cinematic){
        if(canvas.dataset.cinematicPhase!==data.cinematic.phase)canvas.dataset.cinematicPhase=data.cinematic.phase
        drawCinematicPackage(ctx,data.cinematic,width,height)
      }else if(canvas.dataset.cinematicPhase)delete canvas.dataset.cinematicPhase
      if(data.showCaptions && data.cinematic?.phase!=='opening' && data.cinematic?.phase!=='closing') drawBroadcastCaption(ctx,data.frame)
      if(data.isRecording)onCapturedFrame?.()
    }
    if(offlinePaintRef){
      offlinePaintRef.current=paint
      return ()=>{if(offlinePaintRef.current===paint)offlinePaintRef.current=null}
    }
    const loop=(time:number)=>{
      frameId=requestAnimationFrame(loop)
      if(last!==undefined&&time-last<31)return
      try{paint(time)}catch(e){
        if(!skylineReview)throw e
        cancelAnimationFrame(frameId);setSkylineAsset('failed')
      }
    }
    frameId=requestAnimationFrame(loop)
    return ()=>cancelAnimationFrame(frameId)
  },[canvasRef,suspended,onCapturedFrame,graphicNovel,artworkForReview,offlinePaintRef,skylineAsset,skylineReview,useSkyline])

  return (
    <div className="relative h-full w-full overflow-hidden">
      {skylineReview&&<iframe ref={bridge} src={SKYLINE_FRAME} title="Upfront 360 fitted 3D stage" aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute h-px w-px opacity-0" />}
      <canvas ref={canvasRef} data-ready={stageAsset==='ready'} data-set={useSkyline?'skyline':graphicNovel?'graphic-novel':'classic'} data-likeness={artworkForReview?'illustrated-review':'approved-duo'} data-review-backdrop={artworkForReview&&backdropRef.current?'after-hours':undefined} data-cast-order={graphicNovel?'reco-tiff':'tiff-reco'} width={width} height={height} className="absolute inset-0 h-full w-full object-contain" aria-label="Upfront 360 broadcast stage" />
      {skylineReview&&skylineAsset==='loading'&&<p role="status" className="absolute inset-x-0 bottom-0 bg-black/85 p-2 text-center text-xs text-amber-200">Loading the fitted 3D broadcast stage…</p>}
      {!useSkyline&&assetState==='failed' && <p role="alert" className="absolute inset-x-0 bottom-0 bg-black/85 p-2 text-center text-xs text-red-300">The approved host artwork could not load. Reload the studio before recording.</p>}
    </div>
  )
}
