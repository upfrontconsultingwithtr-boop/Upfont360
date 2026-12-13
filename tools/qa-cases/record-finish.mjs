import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'
import {resolve} from 'node:path'
import {openChromium,origin,out} from './browser.mjs'
const files=[520,707].map((hz,i)=>{
 const path=resolve(out,'episode-pilot-'+(i+1)+'.wav')
 run('ffmpeg',['-y','-v','error','-f','lavfi','-i',`sine=frequency=${hz}:sample_rate=48000`,'-t','2.5',path])
 return path
})
const b=await openChromium()
try{
 const p=await b.newPage({viewport:{width:1280,height:900},acceptDownloads:true})
 p.setDefaultTimeout(20000)
 const faults=[],outside=[]
 p.on('pageerror',error=>faults.push(error.message))
 p.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('blob:'))outside.push(r.url())})
 await p.addInitScript(()=>{
  const key='upfront360.director.episode.v1'
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,title:'Finish recording fixture',lines:[
   {speaker:'tiff',text:'Welcome to the private capture test.',shot:'wide',emotion:'warm',intent:'open'},
   {speaker:'reco',text:'We are verifying the completed take.',shot:'wide',emotion:'warm',intent:'question'} ]}))
  const proto=MediaRecorder.prototype,access=Object.getOwnPropertyDescriptor(proto,'onstop')
  window.finalTest={request:0,stop:0}
  const realRequest=proto.requestData
  proto.requestData=function(){window.finalTest.request++;return realRequest.call(this)}
  Object.defineProperty(proto,'onstop',{configurable:true,get:access.get,set(fn){
   return access.set.call(this,fn?function(event){window.finalTest.stop++;setTimeout(()=>fn.call(this,event),1700)}:null)
  }})
 })
 await p.goto(origin+'/production/dual-ai')
 await p.locator('canvas[data-ready="true"]').waitFor()
 await p.getByLabel('Record on-screen captions').check()
 await p.getByLabel('Import private local voice pack').setInputFiles(files)
 const pre=p.getByRole('region',{name:'Studio readiness',exact:true})
 await pre.getByText('Ready to record',{exact:true}).waitFor()
 await p.getByRole('button',{name:'Record',exact:true}).click()
 await pre.getByText('Recording now',{exact:true}).waitFor()
 await pre.getByText('Finishing the take',{exact:true}).waitFor()
 assert.ok(await p.getByRole('button',{name:'Stop Recording',exact:true}).isDisabled())
 assert.equal(await p.getByRole('button',{name:'DOWNLOAD',exact:true}).count(),0)
 await p.getByLabel('Recorded take preview').waitFor()
 await pre.getByText('Take ready',{exact:true}).waitFor()
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'DOWNLOAD',exact:true}).click()])
 await p.getByText(/Download sent to this browser/).waitFor()
 const path=resolve(out,'finished-take.video')
 await download.saveAs(path)
 const {streams}=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height','-of','json',path]))
 assert.deepEqual(new Set(streams.map(s=>s.codec_type)),new Set(['video','audio']))
 assert.deepEqual([streams.find(s=>s.codec_type==='video').width,streams.find(s=>s.codec_type==='video').height],[960,540])
 run('ffmpeg',['-v','error','-xerror','-i',path,'-f','null','-'])
 assert.deepEqual(await p.evaluate(()=>window.finalTest),{request:1,stop:1})
 assert.deepEqual(faults,[]);assert.deepEqual(outside,[])
 console.log('Delayed real recorder completion showed Finishing, blocked duplicate actions, then produced a decodable 960×540 local video with audio. No external requests.')
}finally{await b.close()}
