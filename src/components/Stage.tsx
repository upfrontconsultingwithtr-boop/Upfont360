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
}

function drawStudioBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Dark gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0d0d18')
  bg.addColorStop(0.5, '#12121f')
  bg.addColorStop(1, '#0a0a14')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle grid lines for studio floor
  ctx.strokeStyle = 'rgba(100, 100, 150, 0.06)'
  ctx.lineWidth = 1
  for (let i = 0; i < 20; i++) {
    const y = h * 0.6 + i * 15
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }

  // Studio lights (top)
  for (let i = 0; i < 5; i++) {
    const lx = w * (0.1 + i * 0.2)
    const gradient = ctx.createRadialGradient(lx, 0, 0, lx, 0, 120)
    gradient.addColorStop(0, 'rgba(212, 168, 83, 0.08)')
    gradient.addColorStop(1, 'rgba(212, 168, 83, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(lx - 120, 0, 240, 200)
  }

  // Desk / table surface
  ctx.fillStyle = '#1a1a28'
  ctx.beginPath()
  ctx.moveTo(w * 0.1, h * 0.78)
  ctx.lineTo(w * 0.9, h * 0.78)
  ctx.lineTo(w * 0.95, h * 0.85)
  ctx.lineTo(w * 0.05, h * 0.85)
  ctx.closePath()
  ctx.fill()

  // Desk edge highlight
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.15)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(w * 0.1, h * 0.78)
  ctx.lineTo(w * 0.9, h * 0.78)
  ctx.stroke()

  // "UPFRONT 360" logo text on back wall
  ctx.fillStyle = 'rgba(212, 168, 83, 0.12)'
  ctx.font = `bold ${w * 0.03}px sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText('UPFRONT 360°', w / 2, h * 0.12)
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

export default function Stage({ frame, camera, width, height }: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cameraRef = useRef<CameraTransform>({ x: 0, y: 0, scale: 1 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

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

    drawStudioBackground(ctx, width, height)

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
