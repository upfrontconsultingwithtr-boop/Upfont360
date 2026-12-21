import {castDisclosure,CINEMATIC_PRESETS,OPEN_MS,CLOSE_MS,type CinematicFrame} from './cinematic-package'
import {speakerIsLive} from './episode-cast'
const FONT='system-ui, sans-serif'
const MONO='ui-monospace, monospace'
const clamped=(value:number)=>Math.max(0,Math.min(1,value))
const ease=(value:number)=>clamped(value)**2*(3-2*clamped(value))

function splitTitle(ctx:CanvasRenderingContext2D,value:string,maxWidth:number){
 const words=value.trim().split(/\s+/)
 const lines:string[]=[]
 let next=''
 for(const word of words){
  const expanded=next?next+' '+word:word
  if(next&&ctx.measureText(expanded).width>maxWidth){lines.push(next);next=word}
  else next=expanded
 }
 if(next)lines.push(next)
 if(lines.length>2)lines[1]=lines[1]+'…'
 return lines.slice(0,2)
}

function drawVignette(ctx:CanvasRenderingContext2D,w:number,h:number,alpha:number){
 const vignette=ctx.createRadialGradient(w*.5,h*.45,Math.min(w,h)*.18,w*.5,h*.45,Math.max(w,h)*.72)
 vignette.addColorStop(0,'rgba(0,0,0,0)')
 vignette.addColorStop(.72,'rgba(0,0,0,0)')
 vignette.addColorStop(1,`rgba(0,0,0,${alpha})`)
 ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h)
}

function drawVerticalSafeFrame(ctx:CanvasRenderingContext2D,w:number,h:number,color:string){
 const safeW=h*9/16
 const left=(w-safeW)/2
 ctx.save()
 ctx.globalAlpha=.16
 const side=ctx.createLinearGradient(0,0,left,0)
 side.addColorStop(0,'rgba(0,0,0,0)');side.addColorStop(1,color)
 ctx.fillStyle=side;ctx.fillRect(0,0,left,h)
 const right=ctx.createLinearGradient(w,0,w-left,0)
 right.addColorStop(0,'rgba(0,0,0,0)');right.addColorStop(1,color)
 ctx.fillStyle=right;ctx.fillRect(w-left,0,left,h)
 ctx.globalAlpha=.42;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash([5,8])
 ctx.strokeRect(left+1,18,safeW-2,h-36)
 ctx.restore()
}

export function drawCinematicPackage(ctx:CanvasRenderingContext2D,frame:CinematicFrame,w:number,h:number){
 const preset=CINEMATIC_PRESETS.find(entry=>entry.id===frame.look.preset)??CINEMATIC_PRESETS[0]
 const drama=frame.look.dramaBeats||frame.look.preset==='drama-cut'
 const vertical=frame.look.format==='vertical'
 const slate=frame.phase==='opening'||frame.phase==='closing'
 ctx.save()
 ctx.textBaseline='middle'
 ctx.fillStyle=preset.ink
 ctx.globalAlpha=drama?.94:.86
 ctx.fillRect(0,0,w,drama?24:17);ctx.fillRect(0,h-(drama?24:17),w,drama?24:17)
 ctx.globalAlpha=1
 ctx.fillStyle=preset.accent
 ctx.fillRect(34,drama?23:16,drama?112:76,1)
 ctx.fillStyle=preset.gold
 ctx.fillRect(w-(drama?148:106),h-(drama?25:18),drama?114:72,1)

 if(vertical)drawVerticalSafeFrame(ctx,w,h,preset.accent)
 if(drama&&!slate)drawVignette(ctx,w,h,.34)

 if(slate){
  const opening=frame.phase==='opening'
  const end=opening?OPEN_MS:CLOSE_MS
  const visible=opening
   ?(.88+.12*ease(frame.elapsed/260))*ease((end-frame.elapsed)/380)
   :ease(frame.elapsed/350)
  ctx.globalAlpha=.94*visible
  const tone=ctx.createLinearGradient(0,0,w,h)
  tone.addColorStop(0,preset.ink);tone.addColorStop(.72,preset.ink);tone.addColorStop(1,'#040910')
  ctx.fillStyle=tone;ctx.fillRect(0,0,w,h)
  ctx.globalAlpha=visible*.24
  ctx.strokeStyle=preset.accent;ctx.lineWidth=1
  ctx.beginPath()
  for(let x=34;x<w;x+=45){ctx.moveTo(x,29);ctx.lineTo(x,h-29)}
  for(let y=29;y<h-20;y+=45){ctx.moveTo(34,y);ctx.lineTo(w-34,y)}
  ctx.stroke()
  ctx.globalAlpha=visible
  ctx.strokeStyle=preset.gold
  ctx.strokeRect(35,30,w-70,h-60)
  ctx.fillStyle=preset.accent
  ctx.fillRect(60,110,drama?128:96,2)
  ctx.font='700 19px '+MONO;ctx.textAlign='left'
  ctx.fillText(opening?(drama?'UPFRONT 360° / ORIGINAL SHORT DRAMA':'UPFRONT 360° / ORIGINAL'):'UPFRONT 360° / END OF PROGRAM',61,134)
  ctx.font='800 '+(drama?'52':'57')+'px '+FONT;ctx.fillStyle='#f8fbfb'
  const headline=opening?frame.programTitle:'Thanks for watching'
  const rows=splitTitle(ctx,headline,800)
  rows.forEach((row,index)=>ctx.fillText(row,60,238+index*60,810))
  ctx.font='600 20px '+FONT;ctx.fillStyle=preset.gold
  if(frame.look.strap)ctx.fillText(frame.look.strap,61,379,790)
  ctx.font='700 14px '+MONO;ctx.fillStyle=preset.accent
  ctx.fillText(drama?'EPISODE 01 · EVERY SECOND MATTERS':castDisclosure(frame.cast),62,447)
 }else{
  const disclosure=castDisclosure(frame.cast)
  ctx.font='700 '+(drama?'11':'12')+'px '+MONO
  const badgeWidth=ctx.measureText(disclosure).width+25
  ctx.globalAlpha=.9;ctx.fillStyle=preset.ink;ctx.fillRect(w-badgeWidth-32,31,badgeWidth,26)
  ctx.globalAlpha=1;ctx.fillStyle=preset.accent;ctx.textAlign='right'
  ctx.fillText(disclosure,w-44,44)
  if(drama){
   ctx.textAlign='left';ctx.globalAlpha=.9;ctx.fillStyle=preset.ink;ctx.fillRect(38,56,148,22)
   ctx.globalAlpha=1;ctx.fillStyle=preset.gold;ctx.font='700 10px '+MONO
   ctx.fillText('STORY BEAT · '+(frame.host?frame.host.toUpperCase():'LISTEN'),50,67)
  }
  if(frame.host){
   const human=frame.host==='tiff'?'TIFF':'RECO'
   const live=speakerIsLive(frame.cast,frame.host)
   const boxH=drama?64:57
   ctx.globalAlpha=.92;ctx.fillStyle=preset.ink;ctx.fillRect(38,drama?292:305,drama?214:185,boxH)
   ctx.globalAlpha=1;ctx.fillStyle=preset.accent;ctx.fillRect(38,drama?292:305,3,boxH)
   ctx.font='800 '+(drama?'25':'24')+'px '+FONT;ctx.textAlign='left';ctx.fillStyle='#fbfafa';ctx.fillText(human,54,drama?315:326)
   ctx.font='700 10px '+MONO;ctx.fillStyle=preset.gold
   ctx.fillText(live?'LIVE HOST':'AI PERFORMANCE',54,drama?338:347)
   if(drama){ctx.fillStyle=preset.accent;ctx.fillText('REACTION CAMERA READY',54,drama?354:362)}
  }
 }
 ctx.restore()
}
