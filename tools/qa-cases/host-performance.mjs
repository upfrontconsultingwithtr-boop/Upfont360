import {openChromium,origin} from './browser.mjs'
import assert from 'node:assert/strict'

const browser=await openChromium()
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}})
 const outside=[];p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:'))outside.push(r.url())})
 await p.goto(origin+'/production/live-avatar')
 await p.getByRole('heading',{name:'The Live Avatar Booth'}).waitFor()
 const stage=p.getByLabel('Upfront 360 broadcast stage',{exact:true})
 await p.locator('canvas[data-performance-rig="idle"][data-ready="true"]').waitFor()
 const idle=await stage.evaluate(el=>Array.from(el.getContext('2d').getImageData(465,96,106,92).data))
 const blink=await p.waitForFunction(()=>{
  const el=document.querySelector('canvas[data-performance-rig="blink"]')
  return el?Array.from(el.getContext('2d').getImageData(465,96,106,92).data):false
 }).then(value=>value.jsonValue())
 assert.ok(blink.some((v,i)=>Math.abs(v-idle[i])>12),'a rendered portrait region changed during the blink')
 const control=p.getByRole('checkbox',{name:'Natural host motion'})
 await control.uncheck()
 await p.waitForFunction(()=>!document.querySelector('canvas[data-performance-rig]'))
 await control.check()
 await p.locator('canvas[data-performance-rig]').waitFor()
 assert.deepEqual(outside,[])
 console.log('Host blink appears on the actual canvas, and still mode removes the performance rig.')
}finally{await browser.close()}
