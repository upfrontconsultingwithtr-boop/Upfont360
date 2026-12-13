'use client'
import { useRef, useEffect, useState, type RefObject } from 'react'
import { CameraShot } from '@/lib/types'
import { DirectorFrame } from '@/lib/performance-director'
import { drawCharacter, createDefaultCharacterState } from '@/lib/character-rig'

interface StageProps {
  frame: DirectorFrame | null
  camera: CameraShot
  width: number
  height: number
  isRecording?: boolean
  canvasRef?: RefObject<HTMLCanvasElement>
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

function drawStudioBackground(ctx: CanvasRenderingContext2D, w: number, h: number, isRecording: boolean, time: number) {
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

  // News desk
  drawNewsDesk(ctx, w, h)

  // Desk props (globe, crystal, mugs)
  drawDeskProps(ctx, w, h)

  // Desk microphones
  drawDeskMicrophones(ctx, w, h)

  // Tally light
  drawTallyLight(ctx, w, h, isRecording, time)
}

interface CameraTransform {
  x: number
  y: number
  scale: number
}

function getCameraTransform(shot: CameraShot, w: number, h: number): CameraTransform {
  switch (shot) {
    case 'closeup-tiff':
      return { x: w * 0.2, y: h * 0.02, scale: 1.6 }
    case 'closeup-reco':
      return { x: -w * 0.2, y: h * 0.02, scale: 1.6 }
    case 'over-shoulder-tiff':
      return { x: w * 0.1, y: 0, scale: 1.35 }
    case 'over-shoulder-reco':
      return { x: -w * 0.1, y: 0, scale: 1.35 }
    case 'wide':
    default:
      return { x: 0, y: 0, scale: 1 }
  }
}

export default function Stage({ frame, camera, width: inputWidth, height: inputHeight, isRecording = false, canvasRef: forwardedCanvasRef }: StageProps) {
  // Flexbox can briefly report only the controls row as the stage height.
  // Normalize to a broadcast-safe 16:9 working height before any canvas math.
  const width = Math.max(inputWidth, 960)
  const height = Math.max(inputHeight, width * 0.5625)
  const internalCanvasRef = useRef<HTMLCanvasElement>(null)
  const canvasRef = forwardedCanvasRef ?? internalCanvasRef
  const portraitImageRef = useRef<HTMLImageElement | null>(null)
  const [, setPortraitReady] = useState(false)
  const cameraRef = useRef<CameraTransform>({ x: 0, y: 0, scale: 1 })
  const timeRef = useRef(0)

  useEffect(() => {
    const image = new Image()
    image.src = '/tiff-reco-v5.png'
    image.onload = () => {
      portraitImageRef.current = image
      setPortraitReady(true)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    timeRef.current += 0.016

    // Smooth camera
    const target = getCameraTransform(camera, width, height)
    const lerp = 0.12
    cameraRef.current = {
      x: cameraRef.current.x + (target.x - cameraRef.current.x) * lerp,
      y: cameraRef.current.y + (target.y - cameraRef.current.y) * lerp,
      scale: cameraRef.current.scale + (target.scale - cameraRef.current.scale) * lerp,
    }
    const cam = cameraRef.current

    ctx.clearRect(0, 0, width, height)

    // Likeness review mode uses the approved portrait as the authoritative
    // frame. Render it directly to the recording canvas before any procedural
    // set layers can obscure it.
    const directPortrait = portraitImageRef.current
    if (directPortrait) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(directPortrait, 0, 0, width, height)
      return
    }

    // Apply camera
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(cam.scale, cam.scale)
    ctx.translate(-width / 2 + cam.x, -height / 2 + cam.y)

    // The likeness composition owns the stage background. Keeping the legacy
    // skyline pass here causes it to repaint over the lower half of the
    // reference portrait during the live render loop.
    const portraitForFrame = portraitImageRef.current
    if (!portraitForFrame) {
      drawStudioBackground(ctx, width, height, isRecording, timeRef.current)
    } else {
      const stageGrad = ctx.createLinearGradient(0, 0, 0, height)
      stageGrad.addColorStop(0, '#031c22')
      stageGrad.addColorStop(0.7, '#062a31')
      stageGrad.addColorStop(1, '#080a12')
      ctx.fillStyle = stageGrad
      ctx.fillRect(0, 0, width, height)
    }

    const tiffState = frame?.tiff ?? createDefaultCharacterState('tiff')
    const recoState = frame?.reco ?? createDefaultCharacterState('reco')

    // Use the approved likeness portrait as the visible performer source. The
    // vector rig remains as a safe fallback while the asset is loading.
    const portrait = portraitImageRef.current
    if (portrait) {
      // The source is a wide, two-host portrait. Fit it to the stage first so
      // both faces and upper bodies remain visible on every viewport. It is
      // deliberately drawn after the old procedural set: this prevents the
      // legacy skyline/branding layer from covering the likeness artwork.
      const portraitW = width * 1.02
      const portraitH = portraitW * (portrait.height / portrait.width)
      const portraitX = (width - portraitW) / 2
      ctx.save()
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.drawImage(portrait, portraitX, height * 0.015, portraitW, portraitH)
      ctx.restore()
      // Keep the production desk, props, microphones, and tally light in the
      // foreground so the portrait reads as an actual broadcast set.
      drawNewsDesk(ctx, width, height)
      drawDeskProps(ctx, width, height)
      drawDeskMicrophones(ctx, width, height)
      drawTallyLight(ctx, width, height, isRecording, timeRef.current)
    } else {
      const charScale = Math.min(width, height) * 0.0025
      const charY = height * 0.52
      drawCharacter(ctx, tiffState, width * 0.3, charY, charScale, false)
      drawCharacter(ctx, recoState, width * 0.7, charY, charScale, true)
    }

    ctx.restore()
  })

  return (
    <div className="relative overflow-hidden" style={{ width, height }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="absolute inset-0 w-full h-full"
        style={{ imageRendering: 'auto' }}
      />
      <div className="absolute overflow-hidden pointer-events-none" style={{ left: 0, top: 0, width: '100%', height: 'min(420px, 62vh)', zIndex: 20 }}>
        <img
          src="/tiff-reco-v5.png"
          alt="Tiff and Reco likeness hosts"
          className="block"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
          draggable={false}
        />
      </div>
    </div>
  )
}
