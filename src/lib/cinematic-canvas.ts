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

export function drawCinematicPackage(ctx:CanvasRenderingContext2D,frame:CinematicFrame,w:number,h:number){
 const preset=CINEMATIC_PRESETS.find(entry=>entry.id===frame.look.preset)??CINEMATIC_PRESETS[0]
 const slate=frame.phase==='opening'||frame.phase==='closing'
 ctx.save()
 ctx.textBaseline='middle'
 ctx.fillStyle=preset.ink
 ctx.globalAlpha=.86
 ctx.fillRect(0,0,w,17);ctx.fillRect(0,h-17,w,17)
 ctx.globalAlpha=1
 ctx.fillStyle=preset.accent
 ctx.fillRect(34,16,76,1)
 ctx.fillStyle=preset.gold
 ctx.fillRect(w-106,h-18,72,1)

 if(slate){
  const opening=frame.phase==='opening'
  const end=opening?OPEN_MS:CLOSE_MS
  const visible=opening
   ?Math.min(ease(frame.elapsed/200),ease((end-frame.elapsed)/380))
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
  ctx.fillRect(60,110,96,2)
  ctx.font='700 19px '+MONO;ctx.textAlign='left'
  ctx.fillText(opening?'UPFRONT 360° / ORIGINAL':'UPFRONT 360° / END OF PROGRAM',61,134)
  ctx.font='800 57px '+FONT;ctx.fillStyle='#f8fbfb'
  const headline=opening?frame.programTitle:'Thanks for watching'
  const rows=splitTitle(ctx,headline,800)
  rows.forEach((row,index)=>ctx.fillText(row,60,238+index*60,810))
  ctx.font='600 20px '+FONT;ctx.fillStyle=preset.gold
  if(frame.look.strap)ctx.fillText(frame.look.strap,61,379,790)
  ctx.font='700 14px '+MONO;ctx.fillStyle=preset.accent
  ctx.fillText(castDisclosure(frame.cast),62,447)
 }else{
  const disclosure=castDisclosure(frame.cast)
  ctx.font='700 12px '+MONO
  const badgeWidth=ctx.measureText(disclosure).width+25
  ctx.globalAlpha=.9;ctx.fillStyle=preset.ink;ctx.fillRect(w-badgeWidth-32,31,badgeWidth,26)
  ctx.globalAlpha=1;ctx.fillStyle=preset.accent;ctx.textAlign='right'
  ctx.fillText(disclosure,w-44,44)
  if(frame.host){
   const human=frame.host==='tiff'?'TIFF':'RECO'
   const live=speakerIsLive(frame.cast,frame.host)
   ctx.globalAlpha=.92;ctx.fillStyle=preset.ink;ctx.fillRect(38,305,185,57)
   ctx.globalAlpha=1;ctx.fillStyle=preset.accent;ctx.fillRect(38,305,3,57)
   ctx.font='800 24px '+FONT;ctx.textAlign='left';ctx.fillStyle='#fbfafa';ctx.fillText(human,54,326)
   ctx.font='700 10px '+MONO;ctx.fillStyle=preset.gold
   ctx.fillText(live?'LIVE HOST':'AI PERFORMANCE',54,347)
  }
 }
 ctx.restore()
}
