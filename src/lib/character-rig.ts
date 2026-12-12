import { CharacterState, Speaker, Viseme } from './types'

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
  skin: string
  skinHighlight: string
  skinShadow: string
  hair: string
  hairHighlight: string
  eyeWhite: string
  iris: string
  pupil: string
  lips: string
  shirt: string
  shirtAccent: string
  brow: string
  accessory: string
  accessoryAccent: string
  glow: string
  outline: string
  eyeshadow?: string
  blazer?: string
}

const PALETTES: Record<'tiff' | 'reco', CharacterPalette> = {
  tiff: {
    skin: '#f0c8a0',
    skinHighlight: '#f8dabb',
    skinShadow: '#d4a87a',
    hair: '#8a6a40',
    hairHighlight: '#c8a870',
    eyeWhite: '#f0ece6',
    iris: '#6a7a50',
    pupil: '#1a2010',
    lips: '#8a2838',
    shirt: '#4aafb8',
    shirtAccent: '#3a9aa3',
    brow: '#7a5a38',
    accessory: '#c0a060',
    accessoryAccent: '#d4b878',
    glow: 'rgba(106, 175, 200, 0.18)',
    outline: '#2a1a0a',
    eyeshadow: '#b06888',
    blazer: '#1a1a22',
  },
  reco: {
    skin: '#7a5536',
    skinHighlight: '#8d6648',
    skinShadow: '#5e3f25',
    hair: '#0d0d0d',
    hairHighlight: '#1a1a1a',
    eyeWhite: '#f0ece6',
    iris: '#2a1f10',
    pupil: '#050505',
    lips: '#7a4a3a',
    shirt: '#0e0e12',
    shirtAccent: '#1a1a22',
    brow: '#0d0d0d',
    accessory: '#8b1a1a',
    accessoryAccent: '#a52828',
    glow: 'rgba(74, 158, 168, 0.15)',
    outline: '#0a0505',
  },
}

const OUTLINE_WIDTH = 2.5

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

function outlinePath(ctx: CanvasRenderingContext2D, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = OUTLINE_WIDTH
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()
}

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

  const breathOffset = Math.sin(state.breathPhase) * 1.5
  const nodOffset = state.headNod * 3
  const tiltAngle = state.headTilt * 0.05

  drawGlowAura(ctx, pal, state)

  ctx.save()
  ctx.translate(0, breathOffset)

  drawTorso(ctx, pal, isTiff)
  drawNecklaces(ctx, pal, isTiff)

  // Neck with outline
  ctx.fillStyle = pal.skin
  ctx.beginPath()
  ctx.ellipse(0, -85, 18, 25, 0, 0, Math.PI * 2)
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Head group
  ctx.save()
  ctx.translate(0, -110 + nodOffset)
  ctx.rotate(tiltAngle)

  drawHead(ctx, pal, isTiff)
  drawEars(ctx, pal, isTiff)
  drawHair(ctx, pal, isTiff)

  if (!isTiff) {
    drawBeard(ctx, pal)
    drawCap(ctx, pal)
  }

  drawEyes(ctx, pal, state, isTiff)
  drawBrows(ctx, pal, state)
  drawNose(ctx, pal, isTiff)
  drawMouth(ctx, pal, state, isTiff)

  ctx.restore()
  ctx.restore()
  ctx.restore()
}

function drawGlowAura(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const intensity = state.isSpeaking ? 0.25 : 0.1
  const pulsePhase = state.breathPhase * 1.5
  const pulse = 1 + Math.sin(pulsePhase) * 0.15

  const grad = ctx.createRadialGradient(0, -40, 20, 0, -40, 160 * pulse)
  grad.addColorStop(0, pal.glow)
  grad.addColorStop(0.5, pal.glow.replace(/[\d.]+\)$/, `${intensity * 0.5})`))
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.fillRect(-200, -250, 400, 400)
}

function drawTorso(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const shoulderW = isTiff ? 70 : 85

  if (isTiff) {
    // Teal/turquoise collared top
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 10, 40, -shoulderW + 10, 100)
    ctx.lineTo(shoulderW - 10, 100)
    ctx.quadraticCurveTo(shoulderW + 10, 40, shoulderW, -50)
    ctx.quadraticCurveTo(0, -70, -shoulderW, -50)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Collar V-neckline showing skin
    ctx.fillStyle = pal.skin
    ctx.beginPath()
    ctx.moveTo(-18, -65)
    ctx.lineTo(0, -42)
    ctx.lineTo(18, -65)
    ctx.quadraticCurveTo(0, -55, -18, -65)
    ctx.fill()

    // Collar fold lines
    ctx.strokeStyle = pal.shirtAccent
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-20, -65)
    ctx.lineTo(-10, -55)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(20, -65)
    ctx.lineTo(10, -55)
    ctx.stroke()

    // Black blazer over the teal top
    const blazerColor = pal.blazer ?? '#1a1a22'
    ctx.fillStyle = blazerColor
    // Left lapel
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 5, 20, -shoulderW + 15, 100)
    ctx.lineTo(-28, 100)
    ctx.lineTo(-22, -48)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)
    // Right lapel
    ctx.beginPath()
    ctx.moveTo(shoulderW, -50)
    ctx.quadraticCurveTo(shoulderW + 5, 20, shoulderW - 15, 100)
    ctx.lineTo(28, 100)
    ctx.lineTo(22, -48)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Cel-shade highlight on blazer
    ctx.fillStyle = 'rgba(255,255,255,0.04)'
    ctx.beginPath()
    ctx.moveTo(-shoulderW + 5, -48)
    ctx.quadraticCurveTo(-shoulderW + 10, 0, -shoulderW + 20, 60)
    ctx.lineTo(-28, 60)
    ctx.lineTo(-25, -48)
    ctx.closePath()
    ctx.fill()
  } else {
    // Black tee base
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 10, 40, -shoulderW + 10, 100)
    ctx.lineTo(shoulderW - 10, 100)
    ctx.quadraticCurveTo(shoulderW + 10, 40, shoulderW, -50)
    ctx.quadraticCurveTo(0, -70, -shoulderW, -50)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Black jacket layer over black tee
    ctx.fillStyle = pal.shirtAccent
    // Left jacket panel
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 5, 20, -shoulderW + 15, 100)
    ctx.lineTo(-30, 100)
    ctx.lineTo(-25, -48)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)
    // Right jacket panel
    ctx.beginPath()
    ctx.moveTo(shoulderW, -50)
    ctx.quadraticCurveTo(shoulderW + 5, 20, shoulderW - 15, 100)
    ctx.lineTo(30, 100)
    ctx.lineTo(25, -48)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Crew neck
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.ellipse(0, -60, 25, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Cel-shade highlight strip on jacket
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    ctx.beginPath()
    ctx.moveTo(-shoulderW + 5, -48)
    ctx.quadraticCurveTo(-shoulderW + 10, 0, -shoulderW + 20, 60)
    ctx.lineTo(-30, 60)
    ctx.lineTo(-28, -48)
    ctx.closePath()
    ctx.fill()
  }
}

function drawNecklaces(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    ctx.strokeStyle = '#c0a060'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-12, -72)
    ctx.quadraticCurveTo(0, -55, 12, -72)
    ctx.stroke()
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.arc(0, -57, 2.5, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.strokeStyle = '#c0a060'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-18, -68)
    ctx.quadraticCurveTo(0, -55, 18, -68)
    ctx.stroke()

    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-15, -68)
    ctx.quadraticCurveTo(0, -48, 15, -68)
    ctx.stroke()

    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.arc(0, -50, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawHead(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const hw = isTiff ? 55 : 58
  const hh = isTiff ? 65 : 62
  const jawW = isTiff ? 42 : 50

  // Shadow layer
  ctx.fillStyle = pal.skinShadow
  ctx.beginPath()
  ctx.ellipse(2, 3, hw, hh, 0, 0, Math.PI * 2)
  ctx.fill()

  // Main head shape
  ctx.fillStyle = pal.skin
  ctx.beginPath()
  if (isTiff) {
    ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2)
  } else {
    ctx.moveTo(-hw, -10)
    ctx.quadraticCurveTo(-hw, -hh, 0, -hh)
    ctx.quadraticCurveTo(hw, -hh, hw, -10)
    ctx.quadraticCurveTo(hw, hh * 0.6, jawW, hh * 0.8)
    ctx.quadraticCurveTo(0, hh, -jawW, hh * 0.8)
    ctx.quadraticCurveTo(-hw, hh * 0.6, -hw, -10)
  }
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Cel-shade highlight
  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.35
  ctx.beginPath()
  ctx.ellipse(-10, -18, hw * 0.45, hh * 0.35, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Cel-shade shadow edge (cheek/jaw)
  ctx.fillStyle = pal.skinShadow
  ctx.globalAlpha = 0.15
  ctx.beginPath()
  if (isTiff) {
    ctx.ellipse(20, 20, hw * 0.4, hh * 0.35, 0.3, 0, Math.PI * 2)
  } else {
    ctx.ellipse(22, 15, hw * 0.35, hh * 0.3, 0.3, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawHair(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Brown hair with blonde/caramel highlights, pulled back
    ctx.fillStyle = pal.hair

    // Main hair volume on top (pulled back style)
    ctx.beginPath()
    ctx.moveTo(-50, -55)
    ctx.quadraticCurveTo(-55, -72, -30, -80)
    ctx.quadraticCurveTo(0, -88, 30, -80)
    ctx.quadraticCurveTo(55, -72, 50, -55)
    ctx.quadraticCurveTo(30, -62, 0, -65)
    ctx.quadraticCurveTo(-30, -62, -50, -55)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Side hair frames face
    ctx.beginPath()
    ctx.moveTo(-55, -48)
    ctx.quadraticCurveTo(-60, -20, -55, 5)
    ctx.quadraticCurveTo(-52, -15, -50, -40)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    ctx.beginPath()
    ctx.moveTo(55, -48)
    ctx.quadraticCurveTo(60, -20, 55, 5)
    ctx.quadraticCurveTo(52, -15, 50, -40)
    ctx.closePath()
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Ponytail flowing back (visible behind head)
    ctx.fillStyle = pal.hair
    ctx.beginPath()
    ctx.moveTo(20, -65)
    ctx.quadraticCurveTo(45, -68, 55, -55)
    ctx.quadraticCurveTo(65, -30, 55, 15)
    ctx.quadraticCurveTo(50, 35, 42, 45)
    ctx.quadraticCurveTo(48, 10, 48, -20)
    ctx.quadraticCurveTo(45, -50, 30, -58)
    ctx.closePath()
    ctx.fill()

    // Blonde/caramel highlights
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    ctx.ellipse(-15, -74, 20, 8, -0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(12, -72, 14, 6, 0.2, 0, Math.PI * 2)
    ctx.fill()
    // Highlight streak on side
    ctx.beginPath()
    ctx.moveTo(-54, -15)
    ctx.quadraticCurveTo(-57, 0, -53, 5)
    ctx.quadraticCurveTo(-55, 0, -52, -15)
    ctx.fill()
    ctx.globalAlpha = 1
  } else {
    // Short dark hair, neat — mostly under cap
    ctx.fillStyle = pal.hair
    ctx.beginPath()
    ctx.rect(-58, -35, 10, 22)
    ctx.fill()
    outlinePath(ctx, pal.outline)
    ctx.beginPath()
    ctx.rect(48, -35, 10, 22)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Curly texture visible at sides
    ctx.fillStyle = pal.hair
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.arc(side * 53 + (Math.sin(i * 2.1) * 3), -32 + i * 5, 3, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}

function drawCap(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  ctx.fillStyle = pal.accessory

  // Cap crown (worn backwards)
  ctx.beginPath()
  ctx.moveTo(-52, -40)
  ctx.quadraticCurveTo(-55, -65, -30, -75)
  ctx.quadraticCurveTo(0, -82, 30, -75)
  ctx.quadraticCurveTo(55, -65, 52, -40)
  ctx.quadraticCurveTo(45, -38, 0, -38)
  ctx.quadraticCurveTo(-45, -38, -52, -40)
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Adjustment strap (visible at front since backwards)
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.moveTo(-20, -40)
  ctx.quadraticCurveTo(0, -36, 20, -40)
  ctx.quadraticCurveTo(0, -38, -20, -40)
  ctx.fill()

  // Button on top
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.arc(0, -78, 3, 0, Math.PI * 2)
  ctx.fill()
  outlinePath(ctx, pal.outline)

  // Brim shadow at back
  ctx.fillStyle = pal.accessory
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.ellipse(0, -40, 55, 5, 0, Math.PI, 2 * Math.PI)
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawBeard(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  // Full, well-groomed goatee/beard
  ctx.fillStyle = pal.hair
  ctx.globalAlpha = 0.45

  // Chin beard — fuller shape
  ctx.beginPath()
  ctx.moveTo(-28, 18)
  ctx.quadraticCurveTo(-33, 32, -22, 48)
  ctx.quadraticCurveTo(0, 56, 22, 48)
  ctx.quadraticCurveTo(33, 32, 28, 18)
  ctx.quadraticCurveTo(0, 22, -28, 18)
  ctx.fill()

  // Mustache
  ctx.beginPath()
  ctx.moveTo(-16, 16)
  ctx.quadraticCurveTo(0, 22, 16, 16)
  ctx.quadraticCurveTo(0, 26, -16, 16)
  ctx.fill()

  // Defined beard edge outline
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = pal.outline
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-28, 18)
  ctx.quadraticCurveTo(-33, 32, -22, 48)
  ctx.quadraticCurveTo(0, 56, 22, 48)
  ctx.quadraticCurveTo(33, 32, 28, 18)
  ctx.stroke()

  // Textured hair strokes instead of dots
  ctx.strokeStyle = pal.hair
  ctx.lineWidth = 0.8
  ctx.globalAlpha = 0.2
  for (let i = 0; i < 20; i++) {
    const bx = -18 + (i % 5) * 8 + Math.sin(i * 1.7) * 3
    const by = 22 + Math.floor(i / 5) * 7
    const dist = Math.sqrt(bx * bx + (by - 35) * (by - 35))
    if (dist < 25) {
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.sin(i) * 2, by + 3)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
}

function drawEyes(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const eyeSpacing = 22
  const eyeY = -10
  const eyeW = isTiff ? 14 : 12
  const eyeH = isTiff ? 10 : 9

  // Blink: 0 = open, 1 = fully closed
  const blinkAmount = state.blinkPhase

  for (const side of [-1, 1]) {
    const cx = side * eyeSpacing

    if (isTiff && pal.eyeshadow) {
      // Pink/berry eyeshadow
      ctx.fillStyle = pal.eyeshadow
      ctx.globalAlpha = 0.25
      ctx.beginPath()
      ctx.ellipse(cx, eyeY - 3, eyeW + 4, eyeH + 2, 0, Math.PI, 2 * Math.PI)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Eye white
    ctx.fillStyle = pal.eyeWhite
    ctx.beginPath()
    ctx.ellipse(cx, eyeY, eyeW, eyeH * (1 - blinkAmount * 0.9), 0, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    if (blinkAmount < 0.7) {
      // Iris
      const gazeOffX = (state.gazeX ?? 0) * 4
      const gazeOffY = (state.gazeY ?? 0) * 2
      const irisR = isTiff ? 6.5 : 5.5

      ctx.fillStyle = pal.iris
      ctx.beginPath()
      ctx.arc(cx + gazeOffX, eyeY + gazeOffY, irisR, 0, Math.PI * 2)
      ctx.fill()

      // Pupil
      ctx.fillStyle = pal.pupil
      ctx.beginPath()
      ctx.arc(cx + gazeOffX, eyeY + gazeOffY, irisR * 0.45, 0, Math.PI * 2)
      ctx.fill()

      // Catchlight (top-left bright spot)
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.7
      ctx.beginPath()
      ctx.arc(cx + gazeOffX - 2, eyeY + gazeOffY - 2, 1.8, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 0.3
      ctx.beginPath()
      ctx.arc(cx + gazeOffX + 1.5, eyeY + gazeOffY + 1.5, 1, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Upper eyelid line (bold)
    ctx.strokeStyle = pal.outline
    ctx.lineWidth = isTiff ? 2.5 : 2
    ctx.beginPath()
    ctx.ellipse(cx, eyeY, eyeW, eyeH * (1 - blinkAmount * 0.9), 0, Math.PI + 0.2, -0.2)
    ctx.stroke()

    // Lashes for Tiff
    if (isTiff) {
      ctx.strokeStyle = pal.outline
      ctx.lineWidth = 1.5
      ctx.lineCap = 'round'
      for (let i = -3; i <= 3; i++) {
        const lx = cx + i * 3.5
        const baseY = eyeY - eyeH * (1 - blinkAmount * 0.9) + Math.abs(i) * 0.5
        const angle = i * 0.2
        ctx.beginPath()
        ctx.moveTo(lx, baseY + 1)
        ctx.lineTo(lx + Math.sin(angle) * 3, baseY - 3 - (3 - Math.abs(i)) * 0.5)
        ctx.stroke()
      }
      // Lower lash line
      ctx.strokeStyle = pal.outline
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.ellipse(cx, eyeY + 1, eyeW * 0.7, eyeH * 0.6 * (1 - blinkAmount * 0.9), 0, 0.3, Math.PI - 0.3)
      ctx.stroke()
    }
  }
}

function drawBrows(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const browY = -28
  let browRaise = 0
  let browFurrow = 0

  switch (state.emotion) {
    case 'surprised': browRaise = 0.5; break
    case 'excited': browRaise = 0.3; break
    case 'concerned': browFurrow = 0.4; break
    case 'skeptical': browRaise = 0.2; browFurrow = 0.2; break
    case 'amused': browRaise = 0.15; break
  }

  browRaise *= state.emotionIntensity
  browFurrow *= state.emotionIntensity

  ctx.strokeStyle = pal.brow
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'

  for (const side of [-1, 1]) {
    ctx.beginPath()
    const x1 = side * 12
    const x2 = side * 32
    const y1 = browY - browRaise * 8 + browFurrow * 3 * (side === -1 ? 1 : 0)
    const y2 = browY - browRaise * 4
    ctx.moveTo(x1, y1)
    ctx.quadraticCurveTo(side * 22, y2 - 5, x2, y2 + 2)
    ctx.stroke()
  }
}

function drawNose(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  ctx.fillStyle = pal.skinShadow
  ctx.globalAlpha = isTiff ? 0.3 : 0.4

  if (isTiff) {
    ctx.beginPath()
    ctx.moveTo(-3, 2)
    ctx.quadraticCurveTo(0, 14, 3, 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-4, 10, 2.5, 0, Math.PI * 2)
    ctx.arc(4, 10, 2.5, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.moveTo(-5, 0)
    ctx.quadraticCurveTo(0, 16, 5, 0)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-6, 11, 3.5, 0, Math.PI * 2)
    ctx.arc(6, 11, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Nose outline hint
  ctx.strokeStyle = pal.outline
  ctx.lineWidth = 1
  ctx.globalAlpha = 0.2
  if (isTiff) {
    ctx.beginPath()
    ctx.moveTo(0, 4)
    ctx.quadraticCurveTo(-2, 10, -4, 12)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 4)
    ctx.quadraticCurveTo(2, 10, 4, 12)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(0, 2)
    ctx.quadraticCurveTo(-3, 10, -6, 13)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, 2)
    ctx.quadraticCurveTo(3, 10, 6, 13)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function drawMouth(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const shape = getCurrentMouthShape(state)
  const mouthY = 28
  const baseWidth = isTiff ? 16 : 20

  const jawDrop = shape.jawOpen * 12
  const widthMod = shape.mouthWidth * 8
  const roundness = shape.lipRound

  const w = baseWidth + widthMod - roundness * 6
  const h = 3 + jawDrop

  ctx.save()
  ctx.translate(0, mouthY + jawDrop * 0.3)

  ctx.fillStyle = pal.lips

  if (shape.jawOpen < 0.05) {
    let smileCurve = 0
    if (state.emotion === 'amused' || state.emotion === 'warm') smileCurve = 3 * state.emotionIntensity

    if (isTiff) {
      // Bold coral/rose lips
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(0, smileCurve + 3, w, 0)
      ctx.quadraticCurveTo(0, smileCurve - 2, -w, 0)
      ctx.fill()
      outlinePath(ctx, pal.outline)
      // Cupid's bow
      ctx.beginPath()
      ctx.moveTo(-w * 0.8, -1)
      ctx.quadraticCurveTo(-w * 0.3, -3, 0, -2)
      ctx.quadraticCurveTo(w * 0.3, -3, w * 0.8, -1)
      ctx.quadraticCurveTo(0, 0, -w * 0.8, -1)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(0, smileCurve + 2, w, 0)
      ctx.quadraticCurveTo(0, smileCurve - 1, -w, 0)
      ctx.fill()
      outlinePath(ctx, pal.outline)
    }
  } else {
    // Upper lip
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    ctx.quadraticCurveTo(-w * 0.5, -3 - shape.upperLipRaise * 3, 0, -2 - shape.upperLipRaise * 4)
    ctx.quadraticCurveTo(w * 0.5, -3 - shape.upperLipRaise * 3, w, 0)
    ctx.quadraticCurveTo(w * 0.5, -1, 0, -1)
    ctx.quadraticCurveTo(-w * 0.5, -1, -w, 0)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Lower lip
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    ctx.quadraticCurveTo(-w * 0.5, 1, 0, 1)
    ctx.quadraticCurveTo(w * 0.5, 1, w, 0)
    ctx.quadraticCurveTo(w * 0.5, h + shape.lowerLipDrop * 4, 0, h + shape.lowerLipDrop * 5)
    ctx.quadraticCurveTo(-w * 0.5, h + shape.lowerLipDrop * 4, -w, 0)
    ctx.fill()
    outlinePath(ctx, pal.outline)

    // Mouth interior
    ctx.fillStyle = '#2a1010'
    ctx.beginPath()
    ctx.ellipse(0, h * 0.3, w * 0.75, h * 0.5, 0, 0, Math.PI * 2)
    ctx.fill()

    // Teeth
    if (shape.jawOpen > 0.25) {
      ctx.fillStyle = '#f0ece6'
      ctx.beginPath()
      ctx.rect(-w * 0.6, -1, w * 1.2, Math.min(5, h * 0.35))
      ctx.fill()
    }

    if (shape.tongueOut > 0.2) {
      ctx.fillStyle = '#c06060'
      ctx.beginPath()
      ctx.ellipse(0, h * 0.4, w * 0.3, h * 0.3 * shape.tongueOut, 0, 0, Math.PI)
      ctx.fill()
    }
  }

  ctx.restore()
}

function drawEars(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Earrings
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.arc(-52, 5, 2.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(52, 5, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = pal.skin
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * 53, -5, 8, 14, side * 0.2, 0, Math.PI * 2)
    ctx.fill()
    outlinePath(ctx, pal.outline)
    ctx.fillStyle = pal.skinShadow
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(side * 53, -3, 4, 8, side * 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = pal.skin
  }
}

function getCurrentMouthShape(state: CharacterState): VisemeShape {
  const target = VISEME_SHAPES[state.viseme]
  const rest = VISEME_SHAPES.rest

  if (!state.isSpeaking && state.viseme === 'rest') {
    return rest
  }

  return lerpShape(rest, target, state.visemeWeight)
}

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
