import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'
import {resolve} from 'node:path'
import {openChromium,origin,out} from './browser.mjs'

const files=[501,625].map((hz,i)=>{
  const path=resolve(out,'episode-pilot-'+String(i+1).padStart(2,'0')+'.wav')
  run('ffmpeg',['-y','-v','error','-f','lavfi','-i',`sine=frequency=${hz}:sample_rate=48000`,'-t','1.2',path])
  return path
})
const browser=await openChromium()
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(18000)
  const errors=[],outside=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{if(!request.url().startsWith(origin+'/')&&!request.url().startsWith('blob:'))outside.push(request.url())})
  await page.addInitScript(()=>{
    localStorage.setItem('upfront360.director.episode.v1',JSON.stringify({version:1,title:'Preflight fixture',lines:[
      {speaker:'reco',text:'Welcome to the studio.',shot:'wide',emotion:'warm',intent:'open'},
      {speaker:'tiff',text:'Here is tonight’s first question.',shot:'wide',emotion:'warm',intent:'question'},
    ]}))
    window.__preflightDeviceCalls=0
    const media=navigator.mediaDevices
    if(media?.getUserMedia){
      const original=media.getUserMedia.bind(media)
      media.getUserMedia=(...args)=>{window.__preflightDeviceCalls++;return original(...args)}
    }
  })
  await page.goto(origin+'/production/dual-ai')
  const preflight=page.getByRole('region',{name:'Studio readiness',exact:true})
  await preflight.getByText('Add local voices',{exact:true}).waitFor()
  await preflight.getByText('0/2 local voice cues',{exact:true}).waitFor()
  const [chooser]=await Promise.all([
    page.waitForEvent('filechooser'),
    preflight.getByRole('button',{name:'Import full voice pack'}).click(),
  ])
  await chooser.setFiles(files)
  await preflight.getByText('Ready to record',{exact:true}).waitFor()
  await preflight.getByText('2/2 local voice cues',{exact:true}).waitFor()
  await page.getByRole('button',{name:'PRIVATE VOICE ON',exact:true}).click()
  await preflight.getByText('Local voices are off',{exact:true}).waitFor()
  await preflight.getByRole('button',{name:'Enable local voices'}).click()
  await preflight.getByText('Ready to record',{exact:true}).waitFor()
  await page.getByLabel('Episode cast',{exact:true}).selectOption('live-duo')
  await preflight.getByText('Ready for mic check',{exact:true}).waitFor()
  assert.equal(await page.evaluate(()=>window.__preflightDeviceCalls),0)
  for(const width of [320,390,820,1440]){
    await page.setViewportSize({width,height:880})
    await preflight.getByText('Ready for mic check',{exact:true}).waitFor()
    assert.ok(await preflight.evaluate(element=>element.getBoundingClientRect().width<=innerWidth+1),width+'px preflight width')
    await page.getByRole('button',{name:'Record',exact:true}).click({trial:true})
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
  console.log('Studio readiness loaded local voice cues, restored the voice action, kept mic permission user initiated, and fit 320/390/820/1440px without external requests.')
  await page.close()
}finally{await browser.close()}
