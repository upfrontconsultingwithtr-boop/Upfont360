import { CharacterState, Speaker, Viseme } from './types'
import { PERFORMER_PROFILES } from './performer-profiles'

interface VisemeShape {
  jawOpen: number
  mouthWidth: number
  lipRound: number
  upperLipRaise: number
  lowerLipDrop: number
  tongueOut: number
}

const VISEME_SHAPES: Record<Viseme, VisemeShape> = {
  rest:  { jawOpen: 0,    mouthWidth: 0,    lipRound: 0,   upperLipRaise: 0,   lowerLipDrop: 0,   tongueOut: 0 },
  aa:    { jawOpen: 0.9,  mouthWidth: 0.5,  lipRound: 0,   upperLipRaise: 0.2, lowerLipDrop: 0.8, tongueOut: 0 },
  ee:    { jawOpen: 0.3,  mouthWidth: 0.8,  lipRound: 0,   upperLipRaise: 0.3, lowerLipDrop: 0.2, tongueOut: 0 },
  ih:    { jawOpen: 0.4,  mouthWidth: 0.5,  lipRound: 0,   upperLipRaise: 0.1, lowerLipDrop: 0.3, tongueOut: 0 },
  oh:    { jawOpen: 0.7,  mouthWidth: 0.1,  lipRound: 0.7, upperLipRaise: 0.1, lowerLipDrop: 0.5, tongueOut: 0 },
  oo:    { jawOpen: 0.3,  mouthWidth: -0.2, lipRound: 0.9, upperLipRaise: 0,   lowerLipDrop: 0.2, tongueOut: 0 },
  ch:    { jawOpen: 0.2,  mouthWidth: 0.3,  lipRound: 0.3, upperLipRaise: 0.2, lowerLipDrop: 0.1, tongueOut: 0 },
  fv:    { jawOpen: 0.1,  mouthWidth: 0.3,  lipRound: 0,   upperLipRaise: 0,   lowerLipDrop: 0.1, tongueOut: 0 },
  th:    { jawOpen: 0.15, mouthWidth: 0.3,  lipRound: 0,   upperLipRaise: 0.1, lowerLipDrop: 0.1, tongueOut: 0.5 },
  lr:    { jawOpen: 0.3,  mouthWidth: 0.4,  lipRound: 0.2, upperLipRaise: 0.1, lowerLipDrop: 0.2, tongueOut: 0.2 },
  mbp:   { jawOpen: 0,    mouthWidth: 0.2,  lipRound: 0,   upperLipRaise: 0,   lowerLipDrop: 0,   tongueOut: 0 },
  wq:    { jawOpen: 0.2,  mouthWidth: -0.1, lipRound: 0.8, upperLipRaise: 0,   lowerLipDrop: 0.1, tongueOut: 0 },
  stk:   { jawOpen: 0.15, mouthWidth: 0.4,  lipRound: 0,   upperLipRaise: 0.1, lowerLipDrop: 0.1, tongueOut: 0 },
}

interface CharacterPalette {
  // Skin
  skin: string
  skinHighlight: string
  skinShadow: string
  skinDeep: string

  // Hair
  hair: string
  hairHighlight: string
  hairShadow: string

  // Eyes
  eyeWhite: string
  iris: string
  irisRing: string
  pupil: string

  // Lips
  lips: string
  lipsHighlight: string
  lipsShadow: string

  // Wardrobe
  shirt: string
  shirtAccent: string
  brow: string
  accessory: string
  accessoryAccent: string
  glow: string
  outline: string
  eyeshadow?: string
  blazer?: string
  blazerHighlight?: string

  // Mouth interior
  teethColor: string
  gumColor: string
}

const PALETTES: Record<'tiff' | 'reco', CharacterPalette> = Object.fromEntries(
  Object.entries(PERFORMER_PROFILES).map(([speaker, profile]) => [speaker, profile.palette]),
) as Record<'tiff' | 'reco', CharacterPalette>
const OUTLINE_WIDTH = 2.2

// ─── Utilities ──────────────────────────────────────────────────────
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpShape(a: VisemeShape, b: VisemeShape, t: number): VisemeShape {
  return {
    jawOpen: lerp(a.jawOpen, b.jawOpen, t),
    mouthWidth: lerp(a.mouthWidth, b.mouthWidth, t),
    lipRound: lerp(a.lipRound, b.lipRound, t),
    upperLipRaise: lerp(a.upperLipRaise, b.upperLipRaise, t),
    lowerLipDrop: lerp(a.lowerLipDrop, b.lowerLipDrop, t),
    tongueOut: lerp(a.tongueOut, b.tongueOut, t),
  }
}

function outlinePath(ctx: CanvasRenderingContext2D, color: string, width: number = OUTLINE_WIDTH) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()
}

/** Soft radial shadow under a shape */
function dropShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha: number = 0.12) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

// ─── Main Entry ─────────────────────────────────────────────────────
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  state: CharacterState,
  x: number,
  y: number,
  scale: number,
  mirror: boolean = false
) {
  const who = state.speaker === 'tiff' ? 'tiff' : 'reco'
  const pal = PALETTES[who]
  const isTiff = who === 'tiff'

  ctx.save()
  ctx.translate(x, y)
  if (mirror) ctx.scale(-1, 1)
  ctx.scale(scale, scale)

  const breathOffset = Math.sin(state.breathPhase) * 1.8
  const nodOffset = state.headNod * 3.5
  const tiltAngle = state.headTilt * 0.055

  drawGlowAura(ctx, pal, state)

  ctx.save()
  ctx.translate(0, breathOffset)

  // Shoulders / arms hint (behind torso)
  drawShoulders(ctx, pal, isTiff)
  drawTorso(ctx, pal, isTiff, state)
  drawNecklaces(ctx, pal, isTiff)

  // Neck with muscle/shadow detail
  drawNeck(ctx, pal, isTiff)

  // Head group
  ctx.save()
  ctx.translate(0, -112 + nodOffset)
  ctx.rotate(tiltAngle)

  drawHead(ctx, pal, isTiff)
  drawEars(ctx, pal, isTiff)
  drawHair(ctx, pal, isTiff)

  if (!isTiff) {
    drawBeard(ctx, pal)
    drawCap(ctx, pal)
  }

  drawEyes(ctx, pal, state, isTiff)
  drawBrows(ctx, pal, state, isTiff)
  drawNose(ctx, pal, isTiff)
  drawMouth(ctx, pal, state, isTiff)

  // Dimples for Tiff when smiling
  if (isTiff) {
    drawDimples(ctx, pal, state)
  }

  ctx.restore() // head group
  ctx.restore() // breath
  ctx.restore() // main
}

// ─── Glow ───────────────────────────────────────────────────────────
function drawGlowAura(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const intensity = state.isSpeaking ? 0.28 : 0.1
  const pulsePhase = state.breathPhase * 1.5
  const pulse = 1 + Math.sin(pulsePhase) * 0.12

  const grad = ctx.createRadialGradient(0, -50, 25, 0, -50, 155 * pulse)
  grad.addColorStop(0, pal.glow)
  grad.addColorStop(0.4, pal.glow.replace(/[\d.]+\)$/, `${intensity * 0.4})`))
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.fillRect(-200, -260, 400, 410)
}

// ─── Shoulders ──────────────────────────────────────────────────────
function drawShoulders(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const sw = isTiff ? 78 : 95
  // Upper arm / shoulder curve peeking out
  for (const side of [-1, 1]) {
    ctx.fillStyle = isTiff ? (pal.blazer ?? '#151520') : pal.shirtAccent
    ctx.beginPath()
    ctx.moveTo(side * sw, -40)
    ctx.quadraticCurveTo(side * (sw + 15), 10, side * (sw + 8), 70)
    ctx.lineTo(side * (sw - 5), 70)
    ctx.quadraticCurveTo(side * (sw - 2), 10, side * (sw - 5), -38)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline, 1.8)
  }
}

// ─── Neck ───────────────────────────────────────────────────────────
function drawNeck(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const neckW = isTiff ? 17 : 22
  const neckH = isTiff ? 24 : 26

  // Neck shadow under head
  dropShadow(ctx, 0, -92, neckW + 8, 8, 0.1)

  ctx.fillStyle = pal.skin
  ctx.beginPath()
  ctx.ellipse(0, -86, neckW, neckH, 0, 0, Math.PI * 2)
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Subtle muscle line
  ctx.strokeStyle = pal.skinShadow
  ctx.lineWidth = 0.8
  ctx.globalAlpha = 0.2
  if (!isTiff) {
    // Adam's apple hint
    ctx.beginPath()
    ctx.moveTo(0, -92)
    ctx.quadraticCurveTo(2, -86, 0, -78)
    ctx.stroke()
  }
  // Sternocleidomastoid line
  ctx.beginPath()
  ctx.moveTo(-neckW + 4, -98)
  ctx.quadraticCurveTo(-neckW + 6, -82, -neckW + 10, -68)
  ctx.stroke()
  ctx.globalAlpha = 1
}

// ─── Torso ──────────────────────────────────────────────────────────
function drawTorso(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean, state: CharacterState) {
  const shoulderW = isTiff ? 72 : 88

  if (isTiff) {
    // ── Tiff: Teal collared top + black blazer ──
    // Shirt base
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -52)
    ctx.quadraticCurveTo(-shoulderW - 8, 35, -shoulderW + 12, 100)
    ctx.lineTo(shoulderW - 12, 100)
    ctx.quadraticCurveTo(shoulderW + 8, 35, shoulderW, -52)
    ctx.quadraticCurveTo(0, -68, -shoulderW, -52)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Shirt fabric fold lines
    ctx.strokeStyle = pal.shirtAccent
    ctx.lineWidth = 0.8
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.moveTo(-15, -40)
    ctx.quadraticCurveTo(-12, 10, -8, 60)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(10, -38)
    ctx.quadraticCurveTo(8, 15, 12, 65)
    ctx.stroke()
    ctx.globalAlpha = 1

    // V-neckline showing skin
    ctx.fillStyle = pal.skin
    ctx.beginPath()
    ctx.moveTo(-20, -66)
    ctx.lineTo(0, -40)
    ctx.lineTo(20, -66)
    ctx.quadraticCurveTo(0, -54, -20, -66)
    ctx.fill()

    // Collarbone hint in neckline
    ctx.strokeStyle = pal.skinShadow
    ctx.lineWidth = 0.8
    ctx.globalAlpha = 0.25
    ctx.beginPath()
    ctx.moveTo(-18, -62)
    ctx.quadraticCurveTo(-8, -56, 0, -58)
    ctx.quadraticCurveTo(8, -56, 18, -62)
    ctx.stroke()
    ctx.globalAlpha = 1

    // Collar fold lines
    ctx.strokeStyle = pal.shirtAccent
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-22, -66)
    ctx.lineTo(-12, -55)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(22, -66)
    ctx.lineTo(12, -55)
    ctx.stroke()

    // ── Black blazer ──
    const blazerColor = pal.blazer ?? '#151520'
    ctx.fillStyle = blazerColor

    // Left lapel
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -52)
    ctx.quadraticCurveTo(-shoulderW - 3, 20, -shoulderW + 16, 100)
    ctx.lineTo(-26, 100)
    ctx.lineTo(-20, -50)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Right lapel
    ctx.beginPath()
    ctx.moveTo(shoulderW, -52)
    ctx.quadraticCurveTo(shoulderW + 3, 20, shoulderW - 16, 100)
    ctx.lineTo(26, 100)
    ctx.lineTo(20, -50)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Lapel fold / satin edge
    const hl = pal.blazerHighlight ?? '#2a2a38'
    ctx.strokeStyle = hl
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-22, -48)
    ctx.quadraticCurveTo(-24, 20, -27, 80)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(22, -48)
    ctx.quadraticCurveTo(24, 20, 27, 80)
    ctx.stroke()

    // Cel-shade highlight on left shoulder
    ctx.fillStyle = 'rgba(255,255,255,0.045)'
    ctx.beginPath()
    ctx.moveTo(-shoulderW + 5, -50)
    ctx.quadraticCurveTo(-shoulderW + 10, -10, -shoulderW + 20, 55)
    ctx.lineTo(-28, 55)
    ctx.lineTo(-25, -50)
    ctx.closePath()
    ctx.fill()

  } else {
    // ── Reco: Black tee + open black jacket ──
    // Tee base
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -52)
    ctx.quadraticCurveTo(-shoulderW - 8, 35, -shoulderW + 12, 100)
    ctx.lineTo(shoulderW - 12, 100)
    ctx.quadraticCurveTo(shoulderW + 8, 35, shoulderW, -52)
    ctx.quadraticCurveTo(0, -72, -shoulderW, -52)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Crew neck
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.ellipse(0, -62, 26, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Neckline skin showing
    ctx.fillStyle = pal.skin
    ctx.beginPath()
    ctx.ellipse(0, -64, 22, 7, 0, 0, Math.PI)
    ctx.fill()

    // Jacket over tee
    ctx.fillStyle = pal.shirtAccent
    // Left panel
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -52)
    ctx.quadraticCurveTo(-shoulderW - 3, 20, -shoulderW + 16, 100)
    ctx.lineTo(-28, 100)
    ctx.lineTo(-24, -50)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)
    // Right panel
    ctx.beginPath()
    ctx.moveTo(shoulderW, -52)
    ctx.quadraticCurveTo(shoulderW + 3, 20, shoulderW - 16, 100)
    ctx.lineTo(28, 100)
    ctx.lineTo(24, -50)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Jacket zipper/edge line
    ctx.strokeStyle = '#222228'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-26, -48)
    ctx.lineTo(-28, 90)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(26, -48)
    ctx.lineTo(28, 90)
    ctx.stroke()

    // Jacket highlight strip
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    ctx.beginPath()
    ctx.moveTo(-shoulderW + 5, -50)
    ctx.quadraticCurveTo(-shoulderW + 10, -5, -shoulderW + 20, 55)
    ctx.lineTo(-30, 55)
    ctx.lineTo(-28, -50)
    ctx.closePath()
    ctx.fill()
  }
}

// ─── Necklaces ──────────────────────────────────────────────────────
function drawNecklaces(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Delicate gold chain with small pendant
    ctx.strokeStyle = pal.accessory
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(-14, -72)
    ctx.quadraticCurveTo(-8, -60, 0, -56)
    ctx.quadraticCurveTo(8, -60, 14, -72)
    ctx.stroke()

    // Chain shimmer
    ctx.strokeStyle = pal.accessoryAccent
    ctx.lineWidth = 0.6
    ctx.globalAlpha = 0.4
    ctx.beginPath()
    ctx.moveTo(-12, -70)
    ctx.quadraticCurveTo(-6, -59, 0, -55)
    ctx.stroke()
    ctx.globalAlpha = 1

    // Pendant
    ctx.fillStyle = pal.accessory
    ctx.beginPath()
    ctx.arc(0, -54, 3, 0, Math.PI * 2)
    ctx.fill()
    // Pendant shimmer
    ctx.fillStyle = pal.accessoryAccent
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    ctx.arc(-0.8, -55, 1.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  } else {
    // Double gold chain — heavier style
    ctx.strokeStyle = pal.accessory ?? '#c0a060'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-20, -68)
    ctx.quadraticCurveTo(-10, -56, 0, -52)
    ctx.quadraticCurveTo(10, -56, 20, -68)
    ctx.stroke()

    // Second shorter chain
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-16, -68)
    ctx.quadraticCurveTo(-6, -50, 0, -46)
    ctx.quadraticCurveTo(6, -50, 16, -68)
    ctx.stroke()

    // Pendant on longer chain
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.arc(0, -44, 3.5, 0, Math.PI * 2)
    ctx.fill()
    // Cross or symbol detail
    ctx.strokeStyle = '#d4b878'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(0, -47)
    ctx.lineTo(0, -41)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-2, -45)
    ctx.lineTo(2, -45)
    ctx.stroke()
  }
}

// ─── Head ───────────────────────────────────────────────────────────
function drawHead(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const hw = isTiff ? 54 : 58
  const hh = isTiff ? 66 : 63
  const jawW = isTiff ? 40 : 50

  // Drop shadow
  dropShadow(ctx, 3, 5, hw + 2, hh + 2, 0.08)

  // Main head
  ctx.fillStyle = pal.skin
  ctx.beginPath()
  if (isTiff) {
    // Tiff: softer, rounder face — slight oval with soft chin
    ctx.moveTo(-hw, -8)
    ctx.quadraticCurveTo(-hw, -hh, 0, -hh)
    ctx.quadraticCurveTo(hw, -hh, hw, -8)
    ctx.quadraticCurveTo(hw, hh * 0.55, jawW, hh * 0.75)
    ctx.quadraticCurveTo(jawW * 0.4, hh * 0.95, 0, hh * 0.88)
    ctx.quadraticCurveTo(-jawW * 0.4, hh * 0.95, -jawW, hh * 0.75)
    ctx.quadraticCurveTo(-hw, hh * 0.55, -hw, -8)
  } else {
    // Reco: angular jaw, strong chin, wider face
    ctx.moveTo(-hw, -10)
    ctx.quadraticCurveTo(-hw, -hh, 0, -hh)
    ctx.quadraticCurveTo(hw, -hh, hw, -10)
    ctx.quadraticCurveTo(hw, hh * 0.55, jawW, hh * 0.78)
    ctx.quadraticCurveTo(jawW * 0.6, hh * 0.92, 0, hh * 0.85)
    ctx.quadraticCurveTo(-jawW * 0.6, hh * 0.92, -jawW, hh * 0.78)
    ctx.quadraticCurveTo(-hw, hh * 0.55, -hw, -10)
  }
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // ── Lighting layers ──
  // Key light highlight (upper-left)
  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.35
  ctx.beginPath()
  ctx.ellipse(-12, -20, hw * 0.42, hh * 0.32, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Secondary rim light (right edge)
  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.12
  ctx.beginPath()
  ctx.ellipse(hw * 0.75, -5, hw * 0.15, hh * 0.4, 0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Shadow: jawline / under cheekbone
  ctx.fillStyle = pal.skinShadow
  ctx.globalAlpha = 0.18
  ctx.beginPath()
  if (isTiff) {
    ctx.ellipse(22, 22, hw * 0.35, hh * 0.3, 0.3, 0, Math.PI * 2)
  } else {
    ctx.ellipse(24, 18, hw * 0.32, hh * 0.28, 0.3, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.globalAlpha = 1

  // Deep contour under jaw
  ctx.fillStyle = pal.skinDeep
  ctx.globalAlpha = 0.12
  ctx.beginPath()
  if (isTiff) {
    ctx.ellipse(0, hh * 0.7, jawW * 0.8, 10, 0, 0, Math.PI)
  } else {
    ctx.ellipse(0, hh * 0.68, jawW * 0.85, 12, 0, 0, Math.PI)
  }
  ctx.fill()
  ctx.globalAlpha = 1

  // Cheekbone highlight
  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.15
  ctx.beginPath()
  ctx.ellipse(-28, 5, 12, 6, -0.15, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(28, 5, 12, 6, 0.15, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

// ─── Hair ───────────────────────────────────────────────────────────
function drawHair(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // ── Tiff: Golden blonde, pulled back with volume, sunlit highlights, ponytail ──

    // Ponytail flowing behind (drawn first so it's behind head)
    ctx.fillStyle = pal.hair
    ctx.beginPath()
    ctx.moveTo(22, -66)
    ctx.quadraticCurveTo(48, -70, 60, -55)
    ctx.quadraticCurveTo(72, -25, 62, 20)
    ctx.quadraticCurveTo(55, 45, 44, 55)
    ctx.quadraticCurveTo(50, 25, 50, -10)
    ctx.quadraticCurveTo(48, -45, 32, -58)
    ctx.closePath()
    ctx.fill()

    // Ponytail highlights
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.moveTo(55, -40)
    ctx.quadraticCurveTo(60, -15, 56, 15)
    ctx.quadraticCurveTo(52, -15, 50, -40)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1

    // Main hair volume on top
    ctx.fillStyle = pal.hair
    ctx.beginPath()
    ctx.moveTo(-52, -52)
    ctx.quadraticCurveTo(-56, -74, -32, -82)
    ctx.quadraticCurveTo(0, -90, 32, -82)
    ctx.quadraticCurveTo(56, -74, 52, -52)
    ctx.quadraticCurveTo(32, -60, 0, -64)
    ctx.quadraticCurveTo(-32, -60, -52, -52)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Hair shadow under crown
    ctx.fillStyle = pal.hairShadow
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(0, -60, 40, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Side hair frames face — left side
    ctx.fillStyle = pal.hair
    ctx.beginPath()
    ctx.moveTo(-55, -48)
    ctx.quadraticCurveTo(-62, -18, -56, 8)
    ctx.quadraticCurveTo(-53, -12, -50, -38)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Side hair — right side
    ctx.beginPath()
    ctx.moveTo(55, -48)
    ctx.quadraticCurveTo(62, -18, 56, 8)
    ctx.quadraticCurveTo(53, -12, 50, -38)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // ── Sunlit golden highlights ──
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.5
    // Crown highlight
    ctx.beginPath()
    ctx.ellipse(-14, -76, 22, 7, -0.1, 0, Math.PI * 2)
    ctx.fill()
    // Side highlight
    ctx.beginPath()
    ctx.ellipse(14, -74, 15, 5, 0.15, 0, Math.PI * 2)
    ctx.fill()
    // Left frame streak
    ctx.beginPath()
    ctx.moveTo(-55, -12)
    ctx.quadraticCurveTo(-58, 2, -54, 8)
    ctx.quadraticCurveTo(-56, 2, -53, -12)
    ctx.fill()
    // Warm light streak across top
    ctx.globalAlpha = 0.25
    ctx.beginPath()
    ctx.ellipse(-5, -80, 30, 4, -0.08, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Hair elastic / tie
    ctx.fillStyle = pal.hairShadow
    ctx.beginPath()
    ctx.ellipse(28, -64, 6, 4, 0.5, 0, Math.PI * 2)
    ctx.fill()

  } else {
    // ── Reco: Short dark hair, neat — mostly under cap ──
    ctx.fillStyle = pal.hair

    // Side hair blocks
    ctx.beginPath()
    ctx.moveTo(-58, -38)
    ctx.quadraticCurveTo(-60, -20, -58, -14)
    ctx.lineTo(-48, -14)
    ctx.lineTo(-48, -38)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    ctx.beginPath()
    ctx.moveTo(58, -38)
    ctx.quadraticCurveTo(60, -20, 58, -14)
    ctx.lineTo(48, -14)
    ctx.lineTo(48, -38)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Fade / taper at temples
    ctx.fillStyle = pal.hairShadow
    ctx.globalAlpha = 0.4
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const fadeY = -34 + i * 3.5
        const fadeW = 8 - i * 0.8
        ctx.beginPath()
        ctx.rect(side * 48, fadeY, side * fadeW, 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    // Curly texture at sides
    ctx.fillStyle = pal.hair
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        ctx.arc(side * 53 + Math.sin(i * 2.3) * 2.5, -34 + i * 4.5, 2.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

// ─── Cap (Reco only) ────────────────────────────────────────────────
function drawCap(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  // ── Crown (worn backwards) ──
  ctx.fillStyle = pal.accessory
  ctx.beginPath()
  ctx.moveTo(-53, -40)
  ctx.quadraticCurveTo(-56, -66, -32, -76)
  ctx.quadraticCurveTo(0, -84, 32, -76)
  ctx.quadraticCurveTo(56, -66, 53, -40)
  ctx.quadraticCurveTo(44, -37, 0, -37)
  ctx.quadraticCurveTo(-44, -37, -53, -40)
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Panel seam lines
  ctx.strokeStyle = '#6a1010'
  ctx.lineWidth = 0.6
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.moveTo(0, -82)
  ctx.lineTo(0, -38)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-28, -78)
  ctx.quadraticCurveTo(-30, -60, -28, -39)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(28, -78)
  ctx.quadraticCurveTo(30, -60, 28, -39)
  ctx.stroke()
  ctx.globalAlpha = 1

  // Cap fabric highlight (light hitting crown)
  ctx.fillStyle = pal.accessoryAccent
  ctx.globalAlpha = 0.2
  ctx.beginPath()
  ctx.ellipse(-15, -68, 20, 10, -0.1, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Adjustment strap at front (since backwards)
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.moveTo(-22, -40)
  ctx.quadraticCurveTo(0, -35, 22, -40)
  ctx.quadraticCurveTo(0, -37, -22, -40)
  ctx.fill()

  // Strap detail / hole pattern
  ctx.fillStyle = pal.accessory
  ctx.globalAlpha = 0.4
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath()
    ctx.arc(i * 6, -38, 1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Button on top
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.arc(0, -80, 3.5, 0, Math.PI * 2)
  ctx.fill()
  outlinePath(ctx, pal.outline, 1.5)

  // Brim at back
  ctx.fillStyle = pal.accessory
  ctx.beginPath()
  ctx.ellipse(0, -40, 56, 6, 0, Math.PI, 2 * Math.PI)
  ctx.fill()
  // Brim underside shadow
  ctx.fillStyle = '#3a0808'
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.ellipse(0, -38, 54, 4, 0, 0, Math.PI)
  ctx.fill()
  ctx.globalAlpha = 1
}

// ─── Beard (Reco only) ──────────────────────────────────────────────
function drawBeard(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  // Full, well-groomed goatee — defined shape
  ctx.fillStyle = pal.hair
  ctx.globalAlpha = 0.5

  // Chin beard (fuller, rounder)
  ctx.beginPath()
  ctx.moveTo(-30, 18)
  ctx.quadraticCurveTo(-35, 34, -24, 50)
  ctx.quadraticCurveTo(-12, 58, 0, 58)
  ctx.quadraticCurveTo(12, 58, 24, 50)
  ctx.quadraticCurveTo(35, 34, 30, 18)
  ctx.quadraticCurveTo(0, 24, -30, 18)
  ctx.fill()

  // Mustache — fuller
  ctx.beginPath()
  ctx.moveTo(-18, 16)
  ctx.quadraticCurveTo(-10, 14, 0, 16)
  ctx.quadraticCurveTo(10, 14, 18, 16)
  ctx.quadraticCurveTo(10, 24, 0, 26)
  ctx.quadraticCurveTo(-10, 24, -18, 16)
  ctx.fill()

  // Defined edge
  ctx.globalAlpha = 0.35
  ctx.strokeStyle = pal.outline
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-30, 18)
  ctx.quadraticCurveTo(-35, 34, -24, 50)
  ctx.quadraticCurveTo(-12, 58, 0, 58)
  ctx.quadraticCurveTo(12, 58, 24, 50)
  ctx.quadraticCurveTo(35, 34, 30, 18)
  ctx.stroke()

  // Hair texture strokes
  ctx.strokeStyle = pal.hair
  ctx.lineWidth = 0.7
  ctx.globalAlpha = 0.22
  for (let i = 0; i < 28; i++) {
    const bx = -20 + (i % 6) * 7 + Math.sin(i * 1.9) * 2.5
    const by = 24 + Math.floor(i / 6) * 6.5
    const dist = Math.sqrt(bx * bx + (by - 38) * (by - 38))
    if (dist < 28) {
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.sin(i * 0.8) * 1.5, by + 3.5)
      ctx.stroke()
    }
  }

  // Soul patch / chin detail
  ctx.fillStyle = pal.hair
  ctx.globalAlpha = 0.35
  ctx.beginPath()
  ctx.ellipse(0, 48, 5, 7, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.globalAlpha = 1
}

// ─── Eyes ───────────────────────────────────────────────────────────
function drawEyes(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const eyeSpacing = isTiff ? 23 : 22
  const eyeY = -10
  const eyeW = isTiff ? 15 : 12.5
  const eyeH = isTiff ? 10.5 : 9.5
  const blinkAmount = state.blinkPhase

  for (const side of [-1, 1]) {
    const cx = side * eyeSpacing

    // Eyeshadow for Tiff
    if (isTiff && pal.eyeshadow) {
      ctx.fillStyle = pal.eyeshadow
      ctx.globalAlpha = 0.22
      ctx.beginPath()
      ctx.ellipse(cx, eyeY - 4, eyeW + 5, eyeH + 3, 0, Math.PI, 2 * Math.PI)
      ctx.fill()
      // Gradient fade out
      ctx.globalAlpha = 0.1
      ctx.beginPath()
      ctx.ellipse(cx, eyeY - 6, eyeW + 8, eyeH + 5, 0, Math.PI, 2 * Math.PI)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Upper eyelid crease
    ctx.strokeStyle = pal.skinShadow
    ctx.lineWidth = 0.7
    ctx.globalAlpha = isTiff ? 0.2 : 0.3
    ctx.beginPath()
    ctx.ellipse(cx, eyeY - 4, eyeW + 2, eyeH + 1, 0, Math.PI + 0.3, -0.3)
    ctx.stroke()
    ctx.globalAlpha = 1

    // Eye white
    const openH = eyeH * (1 - blinkAmount * 0.92)
    ctx.fillStyle = pal.eyeWhite
    ctx.beginPath()
    ctx.ellipse(cx, eyeY, eyeW, openH, 0, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    if (blinkAmount < 0.7) {
      const gazeOffX = (state.gazeX ?? 0) * 4.5
      const gazeOffY = (state.gazeY ?? 0) * 2.5
      const irisR = isTiff ? 7 : 6

      // Limbal ring (dark outer iris)
      ctx.fillStyle = pal.irisRing
      ctx.beginPath()
      ctx.arc(cx + gazeOffX, eyeY + gazeOffY, irisR + 0.8, 0, Math.PI * 2)
      ctx.fill()

      // Iris with radial gradient
      const irisGrad = ctx.createRadialGradient(
        cx + gazeOffX - 1, eyeY + gazeOffY - 1, irisR * 0.15,
        cx + gazeOffX, eyeY + gazeOffY, irisR
      )
      irisGrad.addColorStop(0, isTiff ? '#7a9a48' : '#3a2810')
      irisGrad.addColorStop(0.6, pal.iris)
      irisGrad.addColorStop(1, pal.irisRing)
      ctx.fillStyle = irisGrad
      ctx.beginPath()
      ctx.arc(cx + gazeOffX, eyeY + gazeOffY, irisR, 0, Math.PI * 2)
      ctx.fill()

      // Pupil
      ctx.fillStyle = pal.pupil
      ctx.beginPath()
      ctx.arc(cx + gazeOffX, eyeY + gazeOffY, irisR * 0.42, 0, Math.PI * 2)
      ctx.fill()

      // Primary catchlight (top-left, studio key light)
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.8
      ctx.beginPath()
      ctx.arc(cx + gazeOffX - 2.2, eyeY + gazeOffY - 2.2, 2, 0, Math.PI * 2)
      ctx.fill()

      // Secondary catchlight (bottom-right, fill light)
      ctx.globalAlpha = 0.3
      ctx.beginPath()
      ctx.arc(cx + gazeOffX + 1.5, eyeY + gazeOffY + 1.8, 1.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Upper eyelid line (bold)
    ctx.strokeStyle = pal.outline
    ctx.lineWidth = isTiff ? 2.8 : 2.2
    ctx.beginPath()
    ctx.ellipse(cx, eyeY, eyeW, openH, 0, Math.PI + 0.2, -0.2)
    ctx.stroke()

    // ── Lashes (Tiff) ──
    if (isTiff) {
      ctx.strokeStyle = pal.outline
      ctx.lineWidth = 1.4
      ctx.lineCap = 'round'
      // Upper lashes — longer, more defined
      for (let i = -3; i <= 3; i++) {
        const lx = cx + i * 3.8
        const baseY = eyeY - openH + Math.abs(i) * 0.4
        const angle = i * 0.22
        const length = 4 + (3 - Math.abs(i)) * 0.8
        ctx.beginPath()
        ctx.moveTo(lx, baseY + 1)
        ctx.lineTo(lx + Math.sin(angle) * 3.5, baseY - length)
        ctx.stroke()
      }
      // Corner lash fans
      for (const dir of [-1, 1]) {
        const cornerX = cx + dir * eyeW * 0.85
        ctx.beginPath()
        ctx.moveTo(cornerX, eyeY - openH * 0.3)
        ctx.lineTo(cornerX + dir * 3, eyeY - openH * 0.3 - 3)
        ctx.stroke()
      }
      // Lower lash line
      ctx.strokeStyle = pal.outline
      ctx.lineWidth = 0.7
      ctx.beginPath()
      ctx.ellipse(cx, eyeY + 1, eyeW * 0.7, eyeH * 0.55 * (1 - blinkAmount * 0.9), 0, 0.3, Math.PI - 0.3)
      ctx.stroke()
    }

    // Lower eyelid water line hint (both characters)
    ctx.strokeStyle = pal.skinHighlight
    ctx.lineWidth = 0.5
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(cx, eyeY + 0.5, eyeW * 0.75, openH * 0.9, 0, 0.2, Math.PI - 0.2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}

// ─── Brows ──────────────────────────────────────────────────────────
function drawBrows(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const browY = isTiff ? -28 : -26
  let browRaise = 0
  let browFurrow = 0

  switch (state.emotion) {
    case 'surprised': browRaise = 0.5; break
    case 'excited': browRaise = 0.3; break
    case 'concerned': browFurrow = 0.4; break
    case 'skeptical': browRaise = 0.25; browFurrow = 0.25; break
    case 'amused': browRaise = 0.18; break
    case 'thoughtful': browFurrow = 0.15; browRaise = 0.1; break
    case 'warm': browRaise = 0.08; break
  }

  browRaise *= state.emotionIntensity
  browFurrow *= state.emotionIntensity

  ctx.strokeStyle = pal.brow
  ctx.lineWidth = isTiff ? 3.2 : 4.0
  ctx.lineCap = 'round'

  for (const side of [-1, 1]) {
    ctx.beginPath()
    const x1 = side * 12
    const x2 = side * 33
    const y1 = browY - browRaise * 8 + browFurrow * 3 * (side === -1 ? 1 : 0)
    const y2 = browY - browRaise * 4

    if (isTiff) {
      // More arched, thinner at tail
      ctx.lineWidth = 3.2
      ctx.moveTo(x1, y1)
      ctx.quadraticCurveTo(side * 22, y2 - 6, x2, y2 + 1)
      ctx.stroke()
      // Taper at tail
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(side * 30, y2)
      ctx.lineTo(side * 36, y2 + 2.5)
      ctx.stroke()
    } else {
      // Thicker, straighter, bolder
      ctx.lineWidth = 4.0
      ctx.moveTo(x1, y1)
      ctx.quadraticCurveTo(side * 22, y2 - 4, x2, y2 + 2)
      ctx.stroke()
    }
  }
}

// ─── Nose ───────────────────────────────────────────────────────────
function drawNose(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Feminine nose — small, defined tip, narrow bridge
    // Bridge shadow
    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.15
    ctx.beginPath()
    ctx.moveTo(-2, -4)
    ctx.quadraticCurveTo(0, 6, 0, 10)
    ctx.quadraticCurveTo(0, 6, 2, -4)
    ctx.fill()
    ctx.globalAlpha = 1

    // Nose tip
    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.moveTo(-3, 2)
    ctx.quadraticCurveTo(0, 15, 3, 2)
    ctx.fill()

    // Nostrils
    ctx.beginPath()
    ctx.arc(-4.5, 10.5, 2.8, 0, Math.PI * 2)
    ctx.arc(4.5, 10.5, 2.8, 0, Math.PI * 2)
    ctx.fill()

    // Nose highlight (tip)
    ctx.fillStyle = pal.skinHighlight
    ctx.globalAlpha = 0.25
    ctx.beginPath()
    ctx.ellipse(-1, 8, 3, 2.5, -0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Outline
    ctx.strokeStyle = pal.outline
    ctx.lineWidth = 0.8
    ctx.globalAlpha = 0.22
    ctx.beginPath()
    ctx.moveTo(0, 2)
    ctx.quadraticCurveTo(-2.5, 10, -5, 12)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 2)
    ctx.quadraticCurveTo(2.5, 10, 5, 12)
    ctx.stroke()
    ctx.globalAlpha = 1
  } else {
    // Broader nose, wider bridge, defined nostrils
    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.15
    ctx.beginPath()
    ctx.moveTo(-3, -2)
    ctx.quadraticCurveTo(0, 8, 0, 14)
    ctx.quadraticCurveTo(0, 8, 3, -2)
    ctx.fill()
    ctx.globalAlpha = 1

    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.38
    ctx.beginPath()
    ctx.moveTo(-5, 0)
    ctx.quadraticCurveTo(0, 17, 5, 0)
    ctx.fill()

    // Nostrils — wider
    ctx.beginPath()
    ctx.arc(-7, 12, 3.8, 0, Math.PI * 2)
    ctx.arc(7, 12, 3.8, 0, Math.PI * 2)
    ctx.fill()

    // Highlight
    ctx.fillStyle = pal.skinHighlight
    ctx.globalAlpha = 0.2
    ctx.beginPath()
    ctx.ellipse(-1.5, 8, 4, 3, -0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Outline
    ctx.strokeStyle = pal.outline
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.22
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(-4, 10, -7.5, 14)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(4, 10, 7.5, 14)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}

// ─── Mouth ──────────────────────────────────────────────────────────
function drawMouth(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const shape = getCurrentMouthShape(state)
  const mouthY = 28
  const baseWidth = isTiff ? 17 : 21

  const jawDrop = shape.jawOpen * 13
  const widthMod = shape.mouthWidth * 8
  const roundness = shape.lipRound

  const w = baseWidth + widthMod - roundness * 6
  const h = 3 + jawDrop

  ctx.save()
  ctx.translate(0, mouthY + jawDrop * 0.3)

  if (shape.jawOpen < 0.05) {
    // ── Closed mouth ──
    let smileCurve = 0
    if (state.emotion === 'amused' || state.emotion === 'warm') smileCurve = 3.5 * state.emotionIntensity
    if (state.emotion === 'excited') smileCurve = 2.5 * state.emotionIntensity

    if (isTiff) {
      // Bold berry-rose lips with cupid's bow
      ctx.fillStyle = pal.lips
      // Upper lip
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(-w * 0.6, -1, -w * 0.25, -2.5)
      ctx.quadraticCurveTo(0, -1.5, w * 0.25, -2.5)
      ctx.quadraticCurveTo(w * 0.6, -1, w, 0)
      ctx.quadraticCurveTo(0, 1, -w, 0)
      ctx.fill()
      outlinePath(ctx, pal.outline, 1.5)

      // Lower lip (fuller)
      ctx.fillStyle = pal.lips
      ctx.beginPath()
      ctx.moveTo(-w * 0.9, 0.5)
      ctx.quadraticCurveTo(0, smileCurve + 4.5, w * 0.9, 0.5)
      ctx.quadraticCurveTo(0, smileCurve + 1, -w * 0.9, 0.5)
      ctx.fill()
      outlinePath(ctx, pal.outline, 1.5)

      // Lip highlight / gloss
      ctx.fillStyle = pal.lipsHighlight
      ctx.globalAlpha = 0.3
      ctx.beginPath()
      ctx.ellipse(-3, smileCurve + 2, 5, 2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    } else {
      ctx.fillStyle = pal.lips
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(0, smileCurve + 2.5, w, 0)
      ctx.quadraticCurveTo(0, smileCurve - 1, -w, 0)
      ctx.fill()
      outlinePath(ctx, pal.outline)

      // Subtle lower lip fullness
      ctx.fillStyle = pal.lipsHighlight
      ctx.globalAlpha = 0.15
      ctx.beginPath()
      ctx.ellipse(0, smileCurve + 0.5, w * 0.5, 1.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  } else {
    // ── Open mouth ──
    // Upper lip
    ctx.fillStyle = pal.lips
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    if (isTiff) {
      // Cupid's bow shape on open mouth
      ctx.quadraticCurveTo(-w * 0.5, -3 - shape.upperLipRaise * 3.5, -w * 0.2, -2.5 - shape.upperLipRaise * 4)
      ctx.quadraticCurveTo(0, -1.5 - shape.upperLipRaise * 3, w * 0.2, -2.5 - shape.upperLipRaise * 4)
      ctx.quadraticCurveTo(w * 0.5, -3 - shape.upperLipRaise * 3.5, w, 0)
    } else {
      ctx.quadraticCurveTo(-w * 0.5, -3 - shape.upperLipRaise * 3, 0, -2 - shape.upperLipRaise * 4)
      ctx.quadraticCurveTo(w * 0.5, -3 - shape.upperLipRaise * 3, w, 0)
    }
    ctx.quadraticCurveTo(w * 0.5, -1, 0, -1)
    ctx.quadraticCurveTo(-w * 0.5, -1, -w, 0)
    ctx.fill()
    outlinePath(ctx, pal.outline, 1.5)

    // Lower lip
    ctx.fillStyle = pal.lips
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    ctx.quadraticCurveTo(-w * 0.5, 1, 0, 1)
    ctx.quadraticCurveTo(w * 0.5, 1, w, 0)
    ctx.quadraticCurveTo(w * 0.5, h + shape.lowerLipDrop * 4.5, 0, h + shape.lowerLipDrop * 5.5)
    ctx.quadraticCurveTo(-w * 0.5, h + shape.lowerLipDrop * 4.5, -w, 0)
    ctx.fill()
    outlinePath(ctx, pal.outline, 1.5)

    // Lip shadow under lower lip
    ctx.fillStyle = pal.lipsShadow
    ctx.globalAlpha = 0.2
    ctx.beginPath()
    ctx.ellipse(0, h + shape.lowerLipDrop * 3 + 2, w * 0.6, 2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Mouth interior
    ctx.fillStyle = '#1e0808'
    ctx.beginPath()
    ctx.ellipse(0, h * 0.35, w * 0.78, h * 0.52, 0, 0, Math.PI * 2)
    ctx.fill()

    // Gum line
    ctx.fillStyle = pal.gumColor
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(0, h * 0.1, w * 0.65, 2, 0, 0, Math.PI)
    ctx.fill()
    ctx.globalAlpha = 1

    // Teeth (upper row)
    if (shape.jawOpen > 0.2) {
      ctx.fillStyle = pal.teethColor
      ctx.beginPath()
      const teethH = Math.min(6, h * 0.38)
      // Rounded teeth row
      ctx.moveTo(-w * 0.6, -0.5)
      ctx.lineTo(-w * 0.6, -0.5 + teethH)
      ctx.quadraticCurveTo(0, -0.5 + teethH + 1, w * 0.6, -0.5 + teethH)
      ctx.lineTo(w * 0.6, -0.5)
      ctx.closePath()
      ctx.fill()

      // Tooth separators
      ctx.strokeStyle = '#e0dcd6'
      ctx.lineWidth = 0.4
      ctx.globalAlpha = 0.3
      for (let i = -2; i <= 2; i++) {
        if (i === 0) continue
        ctx.beginPath()
        ctx.moveTo(i * (w * 0.2), -0.5)
        ctx.lineTo(i * (w * 0.2), -0.5 + teethH * 0.8)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    // Tongue
    if (shape.tongueOut > 0.2) {
      ctx.fillStyle = '#c06060'
      ctx.beginPath()
      ctx.ellipse(0, h * 0.4, w * 0.32, h * 0.3 * shape.tongueOut, 0, 0, Math.PI)
      ctx.fill()
    }
  }

  ctx.restore()
}

// ─── Dimples (Tiff) ─────────────────────────────────────────────────
function drawDimples(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  if (state.emotion === 'amused' || state.emotion === 'warm' || state.emotion === 'excited') {
    const dimpleIntensity = state.emotionIntensity * 0.2
    if (dimpleIntensity > 0.05) {
      ctx.fillStyle = pal.skinShadow
      ctx.globalAlpha = dimpleIntensity
      // Left dimple
      ctx.beginPath()
      ctx.ellipse(-28, 28, 2.5, 3.5, -0.2, 0, Math.PI * 2)
      ctx.fill()
      // Right dimple
      ctx.beginPath()
      ctx.ellipse(28, 28, 2.5, 3.5, 0.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }
}

// ─── Ears ───────────────────────────────────────────────────────────
function drawEars(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  // Ear shapes
  ctx.fillStyle = pal.skin
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * 54, -5, 8.5, 15, side * 0.2, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Inner ear shadow
    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(side * 54, -3, 4.5, 9, side * 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Inner ear fold
    ctx.strokeStyle = pal.skinShadow
    ctx.lineWidth = 0.6
    ctx.globalAlpha = 0.2
    ctx.beginPath()
    ctx.ellipse(side * 54, -4, 3, 6, side * 0.3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1

    ctx.fillStyle = pal.skin
  }

  if (isTiff) {
    // ── Gold stud earrings with dangle ──
    for (const side of [-1, 1]) {
      // Stud
      ctx.fillStyle = pal.accessory
      ctx.beginPath()
      ctx.arc(side * 53, 2, 2.5, 0, Math.PI * 2)
      ctx.fill()
      // Stud highlight
      ctx.fillStyle = pal.accessoryAccent
      ctx.globalAlpha = 0.5
      ctx.beginPath()
      ctx.arc(side * 52.5, 1.5, 1, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1

      // Small dangle drop
      ctx.strokeStyle = pal.accessory
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(side * 53, 4)
      ctx.lineTo(side * 53, 9)
      ctx.stroke()
      ctx.fillStyle = pal.accessory
      ctx.beginPath()
      ctx.arc(side * 53, 10, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

// ─── Mouth Shape Interpolation ──────────────────────────────────────
function getCurrentMouthShape(state: CharacterState): VisemeShape {
  const target = VISEME_SHAPES[state.viseme]
  const rest = VISEME_SHAPES.rest

  if (!state.isSpeaking && state.viseme === 'rest') {
    return rest
  }

  return lerpShape(rest, target, state.visemeWeight)
}

// ─── Default State Factory ──────────────────────────────────────────
export function createDefaultCharacterState(speaker: Speaker): CharacterState {
  return {
    speaker,
    viseme: 'rest',
    visemeWeight: 0,
    emotion: 'neutral',
    emotionIntensity: 0,
    gaze: 'cohost',
    gazeX: speaker === 'tiff' ? 0.3 : -0.3,
    gazeY: 0,
    blinkPhase: 0,
    headTilt: 0,
    headNod: 0,
    breathPhase: 0,
    isSpeaking: false,
    listenerBehavior: 'neutral',
    listenerIntensity: 0,
    gestureType: null,
    gestureProgress: 0,
  }
}
