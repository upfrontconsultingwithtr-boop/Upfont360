import {CINEMATIC_DEFAULT,readCinematicPackage} from '../lib/cinematic-package'
import {drawCinematicPackage} from '../lib/cinematic-canvas'

test.each([null,undefined,{},'invalid'])('empty or unusable saved data loads Drama Cut defaults (%p)', value => {
 expect(readCinematicPackage(value)).toEqual(CINEMATIC_DEFAULT)
})
test('keeps explicit saved opt-outs and unrelated choices',()=>{
 const stored={preset:'drama-cut',enabled:false,dramaBeats:false,format:'vertical',camera:'cut'}
 expect(readCinematicPackage(JSON.parse(JSON.stringify(stored)))).toMatchObject(stored)
 expect(readCinematicPackage({preset:'signature'}).dramaBeats).toBe(false)
})
test('the render respects beat-label opt-out even with Drama Cut selected',()=>{
 const events:string[]=[]
 const ctx={save(){},restore(){},fillRect(){},measureText:()=>({width:80}),fillText(s:string){events.push(s)}}
 const render=(dramaBeats:boolean)=>{
  events.length=0
  drawCinematicPackage(ctx as unknown as CanvasRenderingContext2D,{
   look:readCinematicPackage({preset:'drama-cut',dramaBeats}),phase:'program',elapsed:0,programTitle:'Pilot',cast:'ai-duo',host:'tiff',
  },960,540)
  return [...events]
 }
 expect(render(false)).not.toContain('STORY BEAT · TIFF')
 // Provide the real gradient protocol needed when the vignette is active.
 Object.assign(ctx,{createRadialGradient:()=>({addColorStop(){}})})
 expect(render(true)).toContain('STORY BEAT · TIFF')
})
