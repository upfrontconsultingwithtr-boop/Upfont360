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
}

const PALETTES: Record<'tiff' | 'reco', CharacterPalette> = {
  tiff: {
    skin: '#8B6241',
    skinHighlight: '#A07553',
    skinShadow: '#6B4A30',
    hair: '#1a1a1a',
    hairHighlight: '#2d2320',
    eyeWhite: '#f0ece6',
    iris: '#3d2b1a',
    pupil: '#0a0a0a',
    lips: '#a85a4a',
    shirt: '#d4a853',
    shirtAccent: '#c49540',
    brow: '#1a1a1a',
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
    shirt: '#4a9ea8',
    shirtAccent: '#3d8a93',
    brow: '#0d0d0d',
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

  ctx.save()
  ctx.translate(0, breathOffset)

  // Torso
  drawTorso(ctx, pal, isTiff)

  // Neck
  ctx.fillStyle = pal.skin
  ctx.beginPath()
  ctx.ellipse(0, -85, 18, 25, 0, 0, Math.PI * 2)
  ctx.fill()

  // Head group with tilt and nod
  ctx.save()
  ctx.translate(0, -110 + nodOffset)
  ctx.rotate(tiltAngle)

  drawHead(ctx, pal, isTiff)
  drawHair(ctx, pal, isTiff)
  drawEyes(ctx, pal, state)
  drawBrows(ctx, pal, state)
  drawNose(ctx, pal)
  drawMouth(ctx, pal, state)
  drawEars(ctx, pal, isTiff)

  // Reco's beard/stubble
  if (!isTiff) {
    ctx.fillStyle = pal.hair
    ctx.globalAlpha = 0.2
    for (let bx = -35; bx < 35; bx += 4) {
      for (let by = 20; by < 55; by += 4) {
        const dist = Math.sqrt(bx * bx + (by - 30) * (by - 30))
        if (dist < 35 && by > 15) {
          ctx.beginPath()
          ctx.arc(bx, by, 0.8, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.globalAlpha = 1
  }

  ctx.restore() // head group
  ctx.restore() // breath
  ctx.restore() // main transform
}

function drawTorso(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const shoulderW = isTiff ? 70 : 85
  ctx.fillStyle = pal.shirt
  ctx.beginPath()
  ctx.moveTo(-shoulderW, -50)
  ctx.quadraticCurveTo(-shoulderW - 10, 40, -shoulderW + 10, 100)
  ctx.lineTo(shoulderW - 10, 100)
  ctx.quadraticCurveTo(shoulderW + 10, 40, shoulderW, -50)
  ctx.quadraticCurveTo(0, -70, -shoulderW, -50)
  ctx.fill()

  // Collar / neckline
  ctx.fillStyle = pal.shirtAccent
  ctx.beginPath()
  ctx.moveTo(-25, -65)
  ctx.quadraticCurveTo(0, -50, 25, -65)
  ctx.quadraticCurveTo(0, -55, -25, -65)
  ctx.fill()
}

function drawHead(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  const hw = isTiff ? 55 : 58
  const hh = isTiff ? 65 : 62
  const jawW = isTiff ? 42 : 50

  // Face shadow
  ctx.fillStyle = pal.skinShadow
  ctx.beginPath()
  ctx.ellipse(2, 3, hw, hh, 0, 0, Math.PI * 2)
  ctx.fill()

  // Face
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

  // Highlight
  ctx.fillStyle = pal.skinHighlight
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.ellipse(-10, -15, hw * 0.5, hh * 0.4, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawHair(ctx: CanvasRenderingContext2D, pal: CharacterPalette, isTiff: boolean) {
  ctx.fillStyle = pal.hair

  if (isTiff) {
    // Curly voluminous hair
    for (let angle = -2.8; angle < 0.3; angle += 0.15) {
      const r = 68 + Math.sin(angle * 5) * 8
      const cx = Math.cos(angle) * r
      const cy = Math.sin(angle) * r - 10
      const curlSize = 14 + Math.sin(angle * 7.3) * 4
      ctx.beginPath()
      ctx.arc(cx, cy, curlSize, 0, Math.PI * 2)
      ctx.fill()
    }
    // Top volume
    ctx.beginPath()
    ctx.ellipse(0, -72, 50, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    // Side curls
    for (let i = 0; i < 6; i++) {
      const sy = -40 + i * 15
      ctx.beginPath()
      ctx.arc(-58 - Math.sin(i) * 5, sy, 10, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(58 + Math.sin(i + 1) * 5, sy, 10, 0, Math.PI * 2)
      ctx.fill()
    }
    // Highlights
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.3
    ctx.beginPath()
    ctx.ellipse(-15, -70, 20, 8, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  } else {
    // Short neat fade
    ctx.beginPath()
    ctx.ellipse(0, -45, 60, 30, 0, Math.PI, 2 * Math.PI)
    ctx.fill()
    // Top - slightly textured
    ctx.beginPath()
    ctx.moveTo(-55, -30)
    ctx.quadraticCurveTo(-60, -55, -30, -68)
    ctx.quadraticCurveTo(0, -75, 30, -68)
    ctx.quadraticCurveTo(60, -55, 55, -30)
    ctx.fill()
    // Fade sides
    ctx.fillStyle = pal.hairHighlight
    ctx.globalAlpha = 0.15
    ctx.beginPath()
    ctx.rect(-58, -40, 10, 25)
    ctx.fill()
    ctx.beginPath()
    ctx.rect(48, -40, 10, 25)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

function drawEyes(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const eyeSpacing = 22
  const eyeY = -10
  const blinkClose = Math.max(0, state.blinkPhase)

  for (const side of [-1, 1]) {
    const ex = side * eyeSpacing
    ctx.save()
    ctx.translate(ex, eyeY)

    // Eye white
    ctx.fillStyle = pal.eyeWhite
    ctx.beginPath()
    ctx.ellipse(0, 0, 10, 7.5 * (1 - blinkClose), 0, 0, Math.PI * 2)
    ctx.fill()

    if (blinkClose < 0.9) {
      // Iris with gaze
      const gazeOffX = state.gazeX * 3
      const gazeOffY = state.gazeY * 2
      ctx.fillStyle = pal.iris
      ctx.beginPath()
      ctx.arc(gazeOffX, gazeOffY, 4.5, 0, Math.PI * 2)
      ctx.fill()

      // Pupil
      ctx.fillStyle = pal.pupil
      ctx.beginPath()
      ctx.arc(gazeOffX, gazeOffY, 2.2, 0, Math.PI * 2)
      ctx.fill()

      // Specular highlight
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = 0.7
      ctx.beginPath()
      ctx.arc(gazeOffX + 1.5, gazeOffY - 1.5, 1.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // Eyelid
    if (blinkClose > 0.05) {
      ctx.fillStyle = pal.skin
      ctx.beginPath()
      ctx.ellipse(0, -7.5 * (1 - blinkClose), 11, 7.5, 0, 0, Math.PI)
      ctx.fill()
    }

    // Eyelashes for Tiff
    if (state.speaker === 'tiff' && blinkClose < 0.5) {
      ctx.strokeStyle = '#1a1a1a'
      ctx.lineWidth = 1.5
      ctx.lineCap = 'round'
      const lashY = -7
      for (let i = -3; i <= 3; i++) {
        const lx = i * 2.5
        const ly = lashY - Math.abs(i) * 0.3
        ctx.beginPath()
        ctx.moveTo(lx, ly)
        ctx.lineTo(lx + i * 0.4, ly - 3)
        ctx.stroke()
      }
    }

    ctx.restore()
  }
}

function drawBrows(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const browY = -25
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

function drawNose(ctx: CanvasRenderingContext2D, pal: CharacterPalette) {
  ctx.fillStyle = pal.skinShadow
  ctx.globalAlpha = 0.3
  ctx.beginPath()
  ctx.moveTo(-4, 0)
  ctx.quadraticCurveTo(0, 15, 4, 0)
  ctx.fill()

  ctx.beginPath()
  ctx.arc(-5, 10, 3, 0, Math.PI * 2)
  ctx.arc(5, 10, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

function drawMouth(ctx: CanvasRenderingContext2D, pal: CharacterPalette, state: CharacterState) {
  const shape = getCurrentMouthShape(state)
  const mouthY = 28
  const baseWidth = 18

  const jawDrop = shape.jawOpen * 12
  const widthMod = shape.mouthWidth * 8
  const roundness = shape.lipRound

  const w = baseWidth + widthMod - roundness * 6
  const h = 3 + jawDrop

  ctx.save()
  ctx.translate(0, mouthY + jawDrop * 0.3)

  // Lip color
  ctx.fillStyle = pal.lips

  if (shape.jawOpen < 0.05) {
    // Closed mouth - slight smile based on emotion
    let smileCurve = 0
    if (state.emotion === 'amused' || state.emotion === 'warm') smileCurve = 3 * state.emotionIntensity
    ctx.beginPath()
    ctx.moveTo(-w, 0)
    ctx.quadraticCurveTo(0, smileCurve + 2, w, 0)
    ctx.quadraticCurveTo(0, smileCurve - 1, -w, 0)
    ctx.fill()
  } else {
    // Open mouth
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

    // Teeth hint
    if (shape.jawOpen > 0.3) {
      ctx.fillStyle = '#e8e0d8'
      ctx.beginPath()
      ctx.rect(-w * 0.5, -1, w, Math.min(4, h * 0.3))
      ctx.fill()
    }

    // Tongue
    if (shape.tongueOut > 0.2) {
      ctx.fillStyle = '#c06060'
      ctx.beginPath()
      ctx.ellipse(0, h * 0.4, w * 0.3, h * 0.3 * shape.tongueOut, 0, 0, Math.PI)
      ctx.fill()
    }
  }

  ctx.restore()
}

function drawEars(ctx: CanvasRenderingContext2D, pal: CharacterPalette, _isTiff: boolean) {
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
