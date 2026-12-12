'use client'
import { useRef, useEffect } from 'react'
import { CameraShot } from '@/lib/types'
import { DirectorFrame } from '@/lib/performance-director'
import { drawCharacter, createDefaultCharacterState } from '@/lib/character-rig'

interface StageProps {
  frame: DirectorFrame | null
  camera: CameraShot
  width: number
  height: number
  isRecording?: boolean
}

function drawAcousticPanels(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const panelW = 40
  const panelH = 50
  const cols = Math.ceil(w / panelW) + 1
  const rows = Math.ceil(h * 0.65 / panelH) + 1

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * panelW
      const py = r * panelH
      const shade = ((c + r) % 2 === 0) ? 0.03 : 0.05
      ctx.fillStyle = `rgba(80, 70, 90, ${shade})`
      ctx.fillRect(px, py, panelW - 1, panelH - 1)

      // Wedge lines inside each panel
      ctx.strokeStyle = `rgba(60, 55, 75, ${shade + 0.02})`
      ctx.lineWidth = 0.5
      for (let i = 0; i < 4; i++) {
        const ly = py + 10 + i * 10
        ctx.beginPath()
        ctx.moveTo(px + 4, ly)
        ctx.lineTo(px + panelW - 5, ly)
        ctx.stroke()
      }
    }
  }
}

function drawStudioMonitors(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  const monitors = [
    { x: w * 0.15, y: h * 0.08, mw: w * 0.12, mh: h * 0.1 },
    { x: w * 0.85, y: h * 0.08, mw: w * 0.12, mh: h * 0.1 },
  ]

  for (const m of monitors) {
    // Monitor bezel
    ctx.fillStyle = '#0a0a0e'
    ctx.strokeStyle = 'rgba(60, 60, 80, 0.4)'
    ctx.lineWidth = 2
    const rx = m.x - m.mw / 2
    const ry = m.y
    ctx.beginPath()
    ctx.roundRect(rx - 3, ry - 3, m.mw + 6, m.mh + 6, 3)
    ctx.fill()
    ctx.stroke()

    // Screen
    ctx.fillStyle = '#080812'
    ctx.fillRect(rx, ry, m.mw, m.mh)

    // Waveform visualization
    ctx.strokeStyle = 'rgba(74, 158, 168, 0.6)'
    ctx.lineWidth = 1
    ctx.beginPath()
    const midY = ry + m.mh / 2
    for (let i = 0; i < m.mw; i += 2) {
      const amp = Math.sin((i + time * 80) * 0.08) * Math.sin((i + time * 30) * 0.03) * m.mh * 0.3
      if (i === 0) ctx.moveTo(rx + i, midY + amp)
      else ctx.lineTo(rx + i, midY + amp)
    }
    ctx.stroke()

    // Level bars
    ctx.fillStyle = 'rgba(74, 158, 168, 0.3)'
    for (let b = 0; b < 6; b++) {
      const bh = (Math.sin(time * 3 + b * 1.2) * 0.5 + 0.5) * m.mh * 0.7
      ctx.fillRect(rx + m.mw - 14 + b * 2, ry + m.mh - bh - 2, 1.5, bh)
    }
  }
}

function drawMicrophone(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, facingRight: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  if (facingRight) ctx.scale(-1, 1)

  // Boom arm (from above)
  ctx.strokeStyle = '#2a2a35'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -180)
  ctx.quadraticCurveTo(15, -120, 10, -40)
  ctx.stroke()

  // Shock mount ring
  ctx.strokeStyle = '#3a3a45'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(10, -40, 16, 8, 0, 0, Math.PI * 2)
  ctx.stroke()

  // Mic body (large diaphragm condenser)
  const gradient = ctx.createLinearGradient(0, -70, 20, -70)
  gradient.addColorStop(0, '#3a3a42')
  gradient.addColorStop(0.3, '#52525e')
  gradient.addColorStop(0.7, '#3a3a42')
  gradient.addColorStop(1, '#2a2a32')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.roundRect(0, -75, 20, 55, 6)
  ctx.fill()

  // Mic grille
  ctx.fillStyle = '#28282e'
  ctx.beginPath()
  ctx.roundRect(2, -73, 16, 25, [5, 5, 0, 0])
  ctx.fill()

  // Grille mesh dots
  ctx.fillStyle = 'rgba(80, 80, 95, 0.4)'
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 6; gy++) {
      ctx.beginPath()
      ctx.arc(5 + gx * 4, -70 + gy * 4, 1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Pop filter (circle of mesh)
  ctx.strokeStyle = 'rgba(100, 100, 120, 0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.ellipse(-15, -55, 22, 22, 0, 0, Math.PI * 2)
  ctx.stroke()
  // Mesh cross-hatching inside pop filter
  ctx.strokeStyle = 'rgba(100, 100, 120, 0.08)'
  for (let i = -18; i < 18; i += 4) {
    ctx.beginPath()
    ctx.moveTo(-15 + i, -55 - 20)
    ctx.lineTo(-15 + i, -55 + 20)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-15 - 20, -55 + i)
    ctx.lineTo(-15 + 20, -55 + i)
    ctx.stroke()
  }

  ctx.restore()
}

function drawScriptStand(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Stand pole
  ctx.strokeStyle = '#2a2a32'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 60)
  ctx.stroke()

  // Base
  ctx.strokeStyle = '#2a2a32'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-15, 60)
  ctx.lineTo(15, 60)
  ctx.stroke()

  // Script holder (angled)
  ctx.fillStyle = 'rgba(30, 30, 40, 0.8)'
  ctx.beginPath()
  ctx.moveTo(-18, -5)
  ctx.lineTo(18, -5)
  ctx.lineTo(16, -30)
  ctx.lineTo(-16, -30)
  ctx.closePath()
  ctx.fill()

  // Paper on the stand
  ctx.fillStyle = 'rgba(220, 215, 200, 0.12)'
  ctx.fillRect(-14, -28, 28, 22)

  // Text lines
  ctx.fillStyle = 'rgba(80, 80, 90, 0.2)'
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(-10, -24 + i * 5, 20, 1.5)
  }

  ctx.restore()
}

function drawCables(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.strokeStyle = 'rgba(25, 25, 35, 0.4)'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'

  // Cable from left mic
  ctx.beginPath()
  ctx.moveTo(w * 0.25, h * 0.75)
  ctx.quadraticCurveTo(w * 0.2, h * 0.85, w * 0.08, h * 0.88)
  ctx.stroke()

  // Cable from right mic
  ctx.beginPath()
  ctx.moveTo(w * 0.75, h * 0.75)
  ctx.quadraticCurveTo(w * 0.8, h * 0.85, w * 0.92, h * 0.88)
  ctx.stroke()

  // Cross cable
  ctx.strokeStyle = 'rgba(25, 25, 35, 0.2)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(w * 0.3, h * 0.9)
  ctx.quadraticCurveTo(w * 0.5, h * 0.92, w * 0.7, h * 0.9)
  ctx.stroke()
}

function drawTallyLight(ctx: CanvasRenderingContext2D, w: number, _h: number, isRecording: boolean, time: number) {
  const tx = w / 2
  const ty = 18

  // Housing
  ctx.fillStyle = '#1a1a22'
  ctx.beginPath()
  ctx.roundRect(tx - 45, ty - 10, 90, 20, 4)
  ctx.fill()
  ctx.strokeStyle = 'rgba(60, 60, 80, 0.3)'
  ctx.lineWidth = 1
  ctx.stroke()

  if (isRecording) {
    const pulse = Math.sin(time * 4) * 0.3 + 0.7
    // Red glow
    const glow = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60)
    glow.addColorStop(0, `rgba(255, 50, 50, ${0.15 * pulse})`)
    glow.addColorStop(1, 'rgba(255, 50, 50, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(tx - 60, ty - 30, 120, 60)

    // Red circle
    ctx.fillStyle = `rgba(255, 40, 40, ${pulse})`
    ctx.beginPath()
    ctx.arc(tx - 25, ty, 5, 0, Math.PI * 2)
    ctx.fill()

    // ON AIR text
    ctx.fillStyle = `rgba(255, 60, 60, ${pulse})`
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('ON AIR', tx + 8, ty + 4)
  } else {
    // Dim standby circle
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

function drawStudioLogo(ctx: CanvasRenderingContext2D, w: number, _h: number) {
  // Backlit acrylic sign
  const lx = w / 2
  const ly = 55

  // Glow behind
  const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 100)
  glow.addColorStop(0, 'rgba(212, 168, 83, 0.06)')
  glow.addColorStop(1, 'rgba(212, 168, 83, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(lx - 100, ly - 20, 200, 40)

  // Sign backing
  ctx.fillStyle = 'rgba(20, 20, 30, 0.6)'
  ctx.beginPath()
  ctx.roundRect(lx - 80, ly - 12, 160, 24, 3)
  ctx.fill()

  // Text
  ctx.fillStyle = 'rgba(212, 168, 83, 0.35)'
  ctx.font = `bold ${Math.min(w * 0.018, 14)}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UPFRONT 360°', lx, ly)

  // Subtle edge light
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.1)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(lx - 80, ly - 12, 160, 24, 3)
  ctx.stroke()
}

function drawStudioLighting(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Key lights from above — warm amber pools
  const lights = [
    { x: w * 0.3, intensity: 0.06 },
    { x: w * 0.7, intensity: 0.06 },
    { x: w * 0.5, intensity: 0.04 },
  ]

  for (const light of lights) {
    const gradient = ctx.createRadialGradient(light.x, 0, 0, light.x, 0, h * 0.6)
    gradient.addColorStop(0, `rgba(255, 220, 160, ${light.intensity})`)
    gradient.addColorStop(0.5, `rgba(255, 200, 130, ${light.intensity * 0.3})`)
    gradient.addColorStop(1, 'rgba(255, 200, 130, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(light.x - h * 0.6, 0, h * 1.2, h * 0.6)
  }

  // Light fixtures (hanging)
  for (const lx of [w * 0.3, w * 0.7]) {
    // Fixture body
    ctx.fillStyle = '#1e1e28'
    ctx.fillRect(lx - 12, 0, 24, 8)
    // Barn doors
    ctx.fillStyle = '#16161e'
    ctx.beginPath()
    ctx.moveTo(lx - 15, 8)
    ctx.lineTo(lx - 8, 18)
    ctx.lineTo(lx + 8, 18)
    ctx.lineTo(lx + 15, 8)
    ctx.closePath()
    ctx.fill()
    // Warm bulb glow
    ctx.fillStyle = 'rgba(255, 210, 140, 0.15)'
    ctx.beginPath()
    ctx.arc(lx, 14, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawBoothWindow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Glass reflection overlay at top — looking through control room glass
  const glassH = h * 0.03
  ctx.fillStyle = 'rgba(140, 160, 200, 0.03)'
  ctx.fillRect(0, 0, w, glassH)

  // Subtle glass edge line
  ctx.strokeStyle = 'rgba(140, 160, 200, 0.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, glassH)
  ctx.lineTo(w, glassH)
  ctx.stroke()

  // Reflection streak
  ctx.save()
  ctx.globalAlpha = 0.02
  const refGrad = ctx.createLinearGradient(0, 0, w, glassH)
  refGrad.addColorStop(0, 'transparent')
  refGrad.addColorStop(0.3, 'rgba(200, 220, 255, 1)')
  refGrad.addColorStop(0.5, 'transparent')
  refGrad.addColorStop(0.7, 'rgba(200, 220, 255, 0.5)')
  refGrad.addColorStop(1, 'transparent')
  ctx.fillStyle = refGrad
  ctx.fillRect(0, 0, w, glassH)
  ctx.restore()
}

function drawStudioBackground(ctx: CanvasRenderingContext2D, w: number, h: number, isRecording: boolean, time: number) {
  // Dark gradient background (sound booth walls)
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0e0e16')
  bg.addColorStop(0.4, '#111119')
  bg.addColorStop(0.7, '#0d0d14')
  bg.addColorStop(1, '#0a0a10')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Acoustic foam panels on walls
  drawAcousticPanels(ctx, w, h)

  // Studio floor (dark carpet/rubber)
  const floorGrad = ctx.createLinearGradient(0, h * 0.78, 0, h)
  floorGrad.addColorStop(0, '#12121a')
  floorGrad.addColorStop(1, '#0a0a10')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, h * 0.78, w, h * 0.22)

  // Floor edge line
  ctx.strokeStyle = 'rgba(80, 80, 100, 0.1)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, h * 0.78)
  ctx.lineTo(w, h * 0.78)
  ctx.stroke()

  // Cables on floor
  drawCables(ctx, w, h)

  // Studio lighting from above
  drawStudioLighting(ctx, w, h)

  // Studio monitors on back wall
  drawStudioMonitors(ctx, w, h, time)

  // Backlit UPFRONT 360° sign
  drawStudioLogo(ctx, w, h)

  // Microphones (in front of character positions)
  const micScale = Math.min(w, h) * 0.003
  drawMicrophone(ctx, w * 0.22, h * 0.42, micScale, false)
  drawMicrophone(ctx, w * 0.78, h * 0.42, micScale, true)

  // Script stands
  const standScale = Math.min(w, h) * 0.0025
  drawScriptStand(ctx, w * 0.18, h * 0.6, standScale)
  drawScriptStand(ctx, w * 0.82, h * 0.6, standScale)

  // Tally light
  drawTallyLight(ctx, w, h, isRecording, time)

  // Booth window glass effect (top overlay)
  drawBoothWindow(ctx, w, h)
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

export default function Stage({ frame, camera, width, height, isRecording = false }: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cameraRef = useRef<CameraTransform>({ x: 0, y: 0, scale: 1 })
  const timeRef = useRef(0)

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

    // Apply camera
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(cam.scale, cam.scale)
    ctx.translate(-width / 2 + cam.x, -height / 2 + cam.y)

    drawStudioBackground(ctx, width, height, isRecording, timeRef.current)

    const tiffState = frame?.tiff ?? createDefaultCharacterState('tiff')
    const recoState = frame?.reco ?? createDefaultCharacterState('reco')

    const charScale = Math.min(width, height) * 0.0025
    const charY = height * 0.52

    // Draw Tiff (left)
    drawCharacter(ctx, tiffState, width * 0.3, charY, charScale, false)

    // Draw Reco (right)
    drawCharacter(ctx, recoState, width * 0.7, charY, charScale, true)

    ctx.restore()
  })

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="w-full h-full"
      style={{ imageRendering: 'auto' }}
    />
  )
}
