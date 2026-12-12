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
}

const PALETTES: Record<'tiff' | 'reco', CharacterPalette> = {
  tiff: {
    skin: '#f0c8a0',
    skinHighlight: '#f8dabb',
    skinShadow: '#d4a87a',
    hair: '#c8a870',
    hairHighlight: '#e0c898',
    eyeWhite: '#f0ece6',
    iris: '#5a8a5a',
    pupil: '#1a2a1a',
    lips: '#8a2040',
    shirt: '#1a1a1a',
    shirtAccent: '#2a2a2a',
    brow: '#8a7050',
    accessory: '#c0a060',
    accessoryAccent: '#d4b878',
    glow: 'rgba(212, 168, 83, 0.15)',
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
    shirt: '#e8e8e8',
    shirtAccent: '#d0d0d0',
    brow: '#0d0d0d',
    accessory: '#8b1a1a',
    accessoryAccent: '#a52828',
    glow: 'rgba(74, 158, 168, 0.15)',
  },
}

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

  // Filtered AI glow aura
  drawGlowAura(ctx, pal, state)

  ctx.save()
  ctx.translate(0, breathOffset)

  drawTorso(ctx, pal, isTiff)
  drawNecklaces(ctx, pal, isTiff)

  // Neck
  ctx.fillStyle = pal.skin
  ctx.beginPath()
  ctx.ellipse(0, -85, 18, 25, 0, 0, Math.PI * 2)
  ctx.fill()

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

  drawSunglasses(ctx, pal, state, isTiff)
  drawBrows(ctx, pal, state)
  drawNose(ctx, pal, isTiff)
  drawMouth(ctx, pal, state, isTiff)

  if (isTiff) {
    drawEyelashes(ctx, state)
  }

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
    // Black v-neck top
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 10, 40, -shoulderW + 10, 100)
    ctx.lineTo(shoulderW - 10, 100)
    ctx.quadraticCurveTo(shoulderW + 10, 40, shoulderW, -50)
    ctx.quadraticCurveTo(0, -70, -shoulderW, -50)
    ctx.fill()

    // V-neckline showing skin
    ctx.fillStyle = pal.skin
    ctx.beginPath()
    ctx.moveTo(-22, -65)
    ctx.lineTo(0, -35)
    ctx.lineTo(22, -65)
    ctx.quadraticCurveTo(0, -55, -22, -65)
    ctx.fill()
  } else {
    // White/light graphic tee
    ctx.fillStyle = pal.shirt
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 10, 40, -shoulderW + 10, 100)
    ctx.lineTo(shoulderW - 10, 100)
    ctx.quadraticCurveTo(shoulderW + 10, 40, shoulderW, -50)
    ctx.quadraticCurveTo(0, -70, -shoulderW, -50)
    ctx.fill()

    // Gray jacket/hoodie layer over shoulders
    ctx.fillStyle = '#8a8a8a'
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    ctx.moveTo(-shoulderW, -50)
    ctx.quadraticCurveTo(-shoulderW - 5, 20, -shoulderW + 15, 80)
    ctx.lineTo(-40, 80)
    ctx.lineTo(-35, -50)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(shoulderW, -50)
    ctx.quadraticCurveTo(shoulderW + 5, 20, shoulderW - 15, 80)
    ctx.lineTo(40, 80)
    ctx.lineTo(35, -50)
    ctx.closePath()
    ctx.fill()
    ctx.globalAlpha = 1

    // Crew neck
    ctx.fillStyle = pal.shirtAccent
    ctx.beginPath()
    ctx.ellipse(0, -60, 25, 10, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawNecklaces(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Pendant necklace - delicate chain
    ctx.strokeStyle = '#c0a060'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-12, -72)
    ctx.quadraticCurveTo(0, -55, 12, -72)
    ctx.stroke()
    // Pendant
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.moveTo(0, -58)
    ctx.lineTo(-3, -52)
    ctx.lineTo(3, -52)
    ctx.closePath()
    ctx.fill()
  } else {
    // Layered chain necklaces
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

    // Chain pendant on longer one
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

  ctx.fillStyle = pal.skinShadow
  ctx.beginPath()
  ctx.ellipse(2, 3, hw, hh, 0, 0, Math.PI * 2)
  ctx.fill()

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

  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.ellipse(-10, -15, hw * 0.5, hh * 0.4, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawHair(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  if (isTiff) {
    // Blonde/honey loose waves - flowing style
    ctx.fillStyle = pal.hair

    // Main hair volume on top
    ctx.beginPath()
    ctx.ellipse(0, -72, 55, 22, 0, 0, Math.PI * 2)
    ctx.fill()

    // Side-swept flowing hair
    ctx.beginPath()
    ctx.moveTo(-55, -50)
    ctx.quadraticCurveTo(-65, -20, -58, 20)
    ctx.quadraticCurveTo(-55, 40, -48, 50)
    ctx.quadraticCurveTo(-50, 10, -50, -20)
    ctx.quadraticCurveTo(-48, -50, -40, -60)
    ctx.closePath()
    ctx.fill()

    // Right side flowing
    ctx.beginPath()
    ctx.moveTo(55, -50)
    ctx.quadraticCurveTo(65, -20, 60, 15)
    ctx.quadraticCurveTo(58, 35, 50, 45)
    ctx.quadraticCurveTo(52, 10, 52, -20)
    ctx.quadraticCurveTo(50, -50, 42, -60)
    ctx.closePath()
    ctx.fill()

    // Top volume sweep
    ctx.beginPath()
    ctx.moveTo(-45, -55)
    ctx.quadraticCurveTo(-55, -70, -30, -78)
    ctx.quadraticCurveTo(5, -88, 35, -75)
    ctx.quadraticCurveTo(55, -65, 50, -48)
    ctx.quadraticCurveTo(30, -60, 0, -68)
    ctx.quadraticCurveTo(-25, -65, -45, -55)
    ctx.fill()

    // Blonde highlights
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.4
    ctx.beginPath()
    ctx.ellipse(-20, -72, 18, 8, -0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(15, -70, 12, 6, 0.3, 0, Math.PI * 2)
    ctx.fill()
    // Light streaks on sides
    ctx.beginPath()
    ctx.moveTo(-56, -10)
    ctx.quadraticCurveTo(-60, 10, -52, 30)
    ctx.quadraticCurveTo(-55, 10, -53, -10)
    ctx.fill()
    ctx.globalAlpha = 1
  } else {
    // Short neat fade - kept under the cap
    ctx.fillStyle = pal.hair
    // Sides visible under cap
    ctx.beginPath()
    ctx.rect(-58, -35, 10, 20)
    ctx.fill()
    ctx.beginPath()
    ctx.rect(48, -35, 10, 20)
    ctx.fill()
    // Fade effect
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.15
    ctx.beginPath()
    ctx.rect(-58, -25, 10, 15)
    ctx.fill()
    ctx.beginPath()
    ctx.rect(48, -25, 10, 15)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

function drawCap(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  // Red backwards baseball cap
  ctx.fillStyle = pal.accessory

  // Cap crown (worn backwards, so brim faces back)
  ctx.beginPath()
  ctx.moveTo(-52, -40)
  ctx.quadraticCurveTo(-55, -65, -30, -75)
  ctx.quadraticCurveTo(0, -82, 30, -75)
  ctx.quadraticCurveTo(55, -65, 52, -40)
  ctx.quadraticCurveTo(45, -38, 0, -38)
  ctx.quadraticCurveTo(-45, -38, -52, -40)
  ctx.fill()

  // Cap band / adjustment strap visible at front (since worn backwards)
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.moveTo(-20, -40)
  ctx.quadraticCurveTo(0, -36, 20, -40)
  ctx.quadraticCurveTo(0, -38, -20, -40)
  ctx.fill()

  // Cap button on top
  ctx.fillStyle = pal.accessoryAccent
  ctx.beginPath()
  ctx.arc(0, -78, 3, 0, Math.PI * 2)
  ctx.fill()

  // Slight brim shadow at the back (barely visible from front)
  ctx.fillStyle = pal.accessory
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  ctx.ellipse(0, -40, 55, 5, 0, Math.PI, 2 * Math.PI)
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawBeard(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  // Fuller, well-groomed beard
  ctx.fillStyle = pal.hair
  ctx.globalAlpha = 0.35

  // Chin beard area
  ctx.beginPath()
  ctx.moveTo(-30, 20)
  ctx.quadraticCurveTo(-35, 35, -25, 50)
  ctx.quadraticCurveTo(0, 58, 25, 50)
  ctx.quadraticCurveTo(35, 35, 30, 20)
  ctx.quadraticCurveTo(0, 25, -30, 20)
  ctx.fill()

  // Mustache area
  ctx.beginPath()
  ctx.moveTo(-18, 18)
  ctx.quadraticCurveTo(0, 22, 18, 18)
  ctx.quadraticCurveTo(0, 26, -18, 18)
  ctx.fill()

  // Stubble texture dots for realism
  for (let bx = -32; bx < 32; bx += 3) {
    for (let by = 18; by < 55; by += 3) {
      const dist = Math.sqrt(bx * bx + (by - 35) * (by - 35))
      if (dist < 30) {
        const dotAlpha = 0.15 + Math.sin(bx * 3.7 + by * 2.3) * 0.05
        ctx.globalAlpha = dotAlpha
        ctx.beginPath()
        ctx.arc(bx, by, 0.9, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.globalAlpha = 1
}

function drawSunglasses(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState, isTiff: boolean) {
  const eyeSpacing = 22
  const eyeY = -10

  if (isTiff) {
    // Large aviator sunglasses
    const lensW = 18
    const lensH = 16
    for (const side of [-1, 1]) {
      const cx = side * eyeSpacing
      // Lens shape - teardrop aviator
      ctx.fillStyle = '#4a3a2a'
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.moveTo(cx - lensW, eyeY - lensH * 0.3)
      ctx.quadraticCurveTo(cx - lensW, eyeY - lensH, cx, eyeY - lensH)
      ctx.quadraticCurveTo(cx + lensW, eyeY - lensH, cx + lensW, eyeY - lensH * 0.3)
      ctx.quadraticCurveTo(cx + lensW, eyeY + lensH * 0.8, cx, eyeY + lensH)
      ctx.quadraticCurveTo(cx - lensW, eyeY + lensH * 0.8, cx - lensW, eyeY - lensH * 0.3)
      ctx.fill()

      // Amber/gold reflection
      const grad = ctx.createLinearGradient(cx - lensW, eyeY - lensH, cx + lensW, eyeY + lensH)
      grad.addColorStop(0, 'rgba(200, 160, 80, 0.4)')
      grad.addColorStop(0.5, 'rgba(180, 140, 60, 0.2)')
      grad.addColorStop(1, 'rgba(220, 180, 100, 0.35)')
      ctx.fillStyle = grad
      ctx.fill()
      ctx.globalAlpha = 1

      // Frame
      ctx.strokeStyle = '#c0a060'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx - lensW, eyeY - lensH * 0.3)
      ctx.quadraticCurveTo(cx - lensW, eyeY - lensH, cx, eyeY - lensH)
      ctx.quadraticCurveTo(cx + lensW, eyeY - lensH, cx + lensW, eyeY - lensH * 0.3)
      ctx.quadraticCurveTo(cx + lensW, eyeY + lensH * 0.8, cx, eyeY + lensH)
      ctx.quadraticCurveTo(cx - lensW, eyeY + lensH * 0.8, cx - lensW, eyeY - lensH * 0.3)
      ctx.stroke()
    }
    // Bridge
    ctx.strokeStyle = '#c0a060'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-eyeSpacing + 16, eyeY - 8)
    ctx.quadraticCurveTo(0, eyeY - 5, eyeSpacing - 16, eyeY - 8)
    ctx.stroke()
  } else {
    // Rectangular/sporty sunglasses with orange reflective lenses
    const lensW = 16
    const lensH = 12
    for (const side of [-1, 1]) {
      const cx = side * eyeSpacing
      // Lens
      ctx.fillStyle = '#2a1a0a'
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      const r = 4
      ctx.moveTo(cx - lensW + r, eyeY - lensH)
      ctx.lineTo(cx + lensW - r, eyeY - lensH)
      ctx.quadraticCurveTo(cx + lensW, eyeY - lensH, cx + lensW, eyeY - lensH + r)
      ctx.lineTo(cx + lensW, eyeY + lensH - r)
      ctx.quadraticCurveTo(cx + lensW, eyeY + lensH, cx + lensW - r, eyeY + lensH)
      ctx.lineTo(cx - lensW + r, eyeY + lensH)
      ctx.quadraticCurveTo(cx - lensW, eyeY + lensH, cx - lensW, eyeY + lensH - r)
      ctx.lineTo(cx - lensW, eyeY - lensH + r)
      ctx.quadraticCurveTo(cx - lensW, eyeY - lensH, cx - lensW + r, eyeY - lensH)
      ctx.fill()

      // Orange/amber reflective gradient
      const grad = ctx.createLinearGradient(cx - lensW, eyeY - lensH, cx + lensW, eyeY + lensH)
      grad.addColorStop(0, 'rgba(230, 140, 40, 0.5)')
      grad.addColorStop(0.3, 'rgba(200, 100, 20, 0.3)')
      grad.addColorStop(0.7, 'rgba(240, 160, 60, 0.4)')
      grad.addColorStop(1, 'rgba(180, 80, 20, 0.35)')
      ctx.fillStyle = grad
      ctx.fill()
      ctx.globalAlpha = 1

      // Frame
      ctx.strokeStyle = '#3a3a3a'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - lensW + r, eyeY - lensH)
      ctx.lineTo(cx + lensW - r, eyeY - lensH)
      ctx.quadraticCurveTo(cx + lensW, eyeY - lensH, cx + lensW, eyeY - lensH + r)
      ctx.lineTo(cx + lensW, eyeY + lensH - r)
      ctx.quadraticCurveTo(cx + lensW, eyeY + lensH, cx + lensW - r, eyeY + lensH)
      ctx.lineTo(cx - lensW + r, eyeY + lensH)
      ctx.quadraticCurveTo(cx - lensW, eyeY + lensH, cx - lensW, eyeY + lensH - r)
      ctx.lineTo(cx - lensW, eyeY - lensH + r)
      ctx.quadraticCurveTo(cx - lensW, eyeY - lensH, cx - lensW + r, eyeY - lensH)
      ctx.stroke()
    }
    // Bridge
    ctx.strokeStyle = '#3a3a3a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-eyeSpacing + 14, eyeY - 4)
    ctx.quadraticCurveTo(0, eyeY - 2, eyeSpacing - 14, eyeY - 4)
    ctx.stroke()
  }
}

function drawEyelashes(ctx: CanvasRenderingContext2D, state: CharacterState) {
  // Visible above the sunglasses
  const eyeSpacing = 22
  const eyeY = -10 - 14 // above the aviator lens top edge

  ctx.strokeStyle = '#5a4030'
  ctx.lineWidth = 1.2
  ctx.lineCap = 'round'

  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const lx = side * eyeSpacing + i * 3
      ctx.beginPath()
      ctx.moveTo(lx, eyeY + 2)
      ctx.lineTo(lx + i * 0.5, eyeY - 2)
      ctx.stroke()
    }
  }
}

function drawBrows(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const browY = -30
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
  ctx.lineWidth = 3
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
  ctx.globalAlpha = isTiff ? 0.25 : 0.35

  if (isTiff) {
    // Smaller, defined nose
    ctx.beginPath()
    ctx.moveTo(-3, 2)
    ctx.quadraticCurveTo(0, 14, 3, 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-4, 10, 2.5, 0, Math.PI * 2)
    ctx.arc(4, 10, 2.5, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Broader nose
    ctx.beginPath()
    ctx.moveTo(-5, 0)
    ctx.quadraticCurveTo(0, 16, 5, 0)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(-6, 11, 3.5, 0, Math.PI * 2)
    ctx.arc(6, 11, 3.5, 0, Math.PI * 2)
    ctx.fill()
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
      // Bold berry lips - signature look
      ctx.beginPath()
      ctx.moveTo(-w, 0)
      ctx.quadraticCurveTo(0, smileCurve + 3, w, 0)
      ctx.quadraticCurveTo(0, smileCurve - 2, -w, 0)
      ctx.fill()
      // Upper lip cupid's bow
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

    // Lower lip
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    ctx.quadraticCurveTo(-w * 0.5, 1, 0, 1)
    ctx.quadraticCurveTo(w * 0.5, 1, w, 0)
    ctx.quadraticCurveTo(w * 0.5, h + shape.lowerLipDrop * 4, 0, h + shape.lowerLipDrop * 5)
    ctx.quadraticCurveTo(-w * 0.5, h + shape.lowerLipDrop * 4, -w, 0)
    ctx.fill()

    // Mouth interior
    ctx.fillStyle = '#2a1010'
    ctx.beginPath()
    ctx.ellipse(0, h * 0.3, w * 0.75, h * 0.5, 0, 0, Math.PI * 2)
    ctx.fill()

    // Teeth — both have great smiles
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
  // Reco's ears hidden by cap, Tiff's partially hidden by hair
  if (isTiff) {
    // Earrings hint on Tiff
    ctx.fillStyle = '#c0a060'
    ctx.beginPath()
    ctx.arc(-52, 5, 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(52, 5, 2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = pal.skin
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(side * 53, -5, 8, 14, side * 0.2, 0, Math.PI * 2)
    ctx.fill()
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
