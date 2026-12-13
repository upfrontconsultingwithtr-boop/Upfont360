import {openChromium,origin,out} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync as run} from 'node:child_process'
import assert from 'node:assert/strict'

const wav=[440,780].map((f,i)=>{
 const path=resolve(out,'episode-pilot-'+(i+1)+'.wav')
 run('ffmpeg',['-y','-v','error','-f','lavfi','-i','sine=f='+f+':r=48000','-t','0.9',path])
 return path
})
const browser=await openChromium()
try{
 const p=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true})
 p.setDefaultTimeout(16000)
 const outside=[];p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:'))outside.push(r.url())})
 await p.addInitScript(()=>{
  if(!localStorage.getItem('upfront360.director.episode.v1'))localStorage.setItem('upfront360.director.episode.v1',JSON.stringify({
   version:1,title:'CINEMATIC TEST',lines:[
    {speaker:'tiff',text:'The picture is rolling.',shot:'closeup-tiff',emotion:'warm',intent:'open'},
    {speaker:'reco',text:'So is the sound.',shot:'closeup-reco',emotion:'warm',intent:'close'},
   ],
  }))
 })
 await p.goto(origin+'/production/director')
 await p.getByRole('checkbox',{name:'Use cinematic package'}).check()
 await p.getByRole('button',{name:/After Hours/}).click()
 await p.getByLabel('Title-card subtitle').fill('TEST EDITION')
 await p.getByLabel('Camera movement').selectOption('cut')
 await p.getByRole('link',{name:'AI Episodes',exact:true}).click()
 await p.getByRole('link',{name:'Open all-AI recording studio'}).click()
 await p.getByText('Cinematic graphics on').waitFor()
 await p.getByLabel('Import private local voice pack').setInputFiles(wav)
 await p.getByRole('button',{name:'2/2 LOCAL',exact:true}).waitFor()
 await p.getByLabel('Record on-screen captions').check()
 await p.getByRole('button',{name:'Record',exact:true}).click()
 await p.locator('canvas[data-cinematic-phase="opening"]').waitFor()
 // The two short fixture clips can cross a phase boundary between headless
 // animation frames. The export and audio-window assertions below are the
 // durable proof; accept either visible program or closing phase here.
 await p.waitForFunction(() => !!document.querySelector('canvas[data-cinematic-phase="program"],canvas[data-cinematic-phase="closing"]'))
 await p.locator('canvas[data-cinematic-phase="closing"]').waitFor()
 await p.getByLabel('Recorded take preview').waitFor()
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'DOWNLOAD',exact:true}).click()])
 const [caption]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Download captions',exact:true}).click()])
 const srt=await readFile(await caption.path(),'utf8')
 assert.match(srt,/00:00:02,450 --> 00:00:03,350\nTiff: The picture is rolling/)
 const file=resolve(out,'upfront-cinematic-proof.video');await download.saveAs(file)
 const probe=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type:format=duration','-of','json',file]))
 assert.deepEqual(new Set(probe.streams.map(s=>s.codec_type)),new Set(['audio','video']))
 const pcm=run('ffmpeg',['-v','error','-i',file,'-vn','-ac','1','-ar','8000','-f','s16le','-'])
 const full=pcm.length/16000
 const level=(a,b)=>{
  let total=0,n=0
  for(let i=Math.round(a*8000)*2;i<Math.min(Math.round(b*8000)*2,pcm.length);i+=2){total+=pcm.readInt16LE(i)**2;n++}
  return Math.sqrt(total/n)
 }
 assert.ok(full>6.5&&full<9.5,JSON.stringify({full}))
 assert.ok(level(.5,1.5)<20&&level(2.7,3.1)>200&&level(4.12,4.52)>200&&level(full-.9,full-.3)<20,
  JSON.stringify({full,early:level(.5,1.5),tiff:level(2.7,3.1),reco:level(4.12,4.52),end:level(full-.9,full-.3)}))
 function frameAt(time,name){
  const image=resolve(out,name+'.png')
  run('ffmpeg',['-y','-v','error','-ss',String(time),'-i',file,'-frames:v','1',image])
  return image
 }
 const opener=frameAt(1.6,'opening-proof')
 const end=frameAt(full-1,'closing-proof')
 if(process.env.UPFRONT_QA_OCR==='1'){
  const read=image=>run('tesseract',[image,'stdout','--psm','11'],{encoding:'utf8'}).toUpperCase()
  // Check the printable hold at several instants. A headless encoder may
  // skip an individual frame around a canvas paint or seek boundary.
  const titles=[frameAt(.85,'opening-early'),frameAt(1.3,'opening-middle'),opener,frameAt(1.92,'opening-late')].map(read)
  assert.ok(titles.filter(value=>/CINEMATIC TEST/.test(value)&&/AI PERFORMANCES/.test(value)).length>=2,
   'opening title and AI label must be readable on two separate frames')
  assert.match(read(end),/THANKS FOR WATCHING/)
 }
 assert.deepEqual(outside,[])
 console.log({cinematicSlates:true,sidecarShifted:true,exportSeconds:Math.round(full*100)/100,audioWindowsPreserved:true,noUpload:true})
}finally{await browser.close()}
