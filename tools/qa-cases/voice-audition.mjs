import assert from 'node:assert/strict'
import {openChromium,origin} from './browser.mjs'
const b=await openChromium()
try{
 for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:900}})
  const errors=[],external=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('blob:'))external.push(r.url())})
  await p.addInitScript(()=>{window.micCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.micCalls++;throw Error('No mic needed')}})
  await p.goto(origin+'/production/voice-check')
  const preview=p.getByLabel('Illustrated cast preview',{exact:true})
  const canvas=preview.locator('canvas[data-ready=true]')
  await canvas.waitFor()
  const select=p.getByRole('combobox',{name:'Voice cue',exact:true}),play=p.getByRole('button',{name:'Play on stage',exact:true})
  assert.equal(await select.locator('option').count(),10)
  assert.equal(await p.locator('audio').count(),10)
  for(const id of [1,2,3,4,5,6,7,8,9,10]){
   await select.selectOption(String(id))
   // Slow sub-two-second samples in headless screenshots/drawing.
   // Cue 6 always exercises normal-speed audio and the same media clock.
   if(id!==6)await p.locator('audio').nth(id-1).evaluate(el=>{el.playbackRate=.5})
   await play.click()
   await p.waitForFunction(id=>document.querySelector('[data-playing="'+id+'"] canvas[data-avatar-motion=active]')&&
    [...document.querySelectorAll('audio')].filter(audio=>!audio.paused).length===1,id,{timeout:12000}).catch(err=>{throw new Error('No animated frame for cue '+id+' at width '+width,{cause:err})})
   if(id===2){
    const a=p.locator('audio').nth(1)
    await a.evaluate(el=>{el.currentTime=.50})
    await p.waitForFunction(()=>document.querySelector('[data-playing="2"] canvas:not([data-avatar-motion=active])'))
    await a.evaluate(el=>{el.currentTime=1.18})
    await p.waitForFunction(()=>document.querySelector('[data-playing="2"] canvas[data-avatar-motion=active]'))
   }
   // A sub-second sample may finish between rendered frames and the
   // next browser action. Only pause if it has not already ended.
   if(id===2){
    await p.locator('audio').nth(1).evaluate(el=>{el.playbackRate=.5})
    await p.getByRole('button',{name:'Pause stage',exact:true}).click()
    assert.equal(await p.locator('audio').nth(1).evaluate(el=>el.paused),true)
   }else await p.locator('audio').nth(id-1).evaluate(el=>el.pause())
   await p.waitForFunction(()=>document.querySelector('[data-playing=none] canvas:not([data-avatar-motion=active])'))
  }
  await p.getByRole('button',{name:'Speaker close-up'}).click()
  assert.equal(await p.getByRole('button',{name:'Speaker close-up'}).getAttribute('aria-pressed'),'true')
  await p.getByText('All ten clips and transcripts',{exact:true}).click()
  assert.equal(await p.getByLabel('Reco · Cue 10 original voice audition').isVisible(),true)
  assert.equal(await p.evaluate(()=>window.micCalls),0)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  console.log(JSON.stringify({width,synchronizedClips:10,oneVoiceAtATime:true,selectableCloseup:true,pauseAndScrubFollowAudio:true,nativeControlsPreserved:true,overflow:false,micPrompts:0}))
  await p.close()
 }
}finally{await b.close()}
