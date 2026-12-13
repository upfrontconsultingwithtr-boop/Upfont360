import {openChromium,origin} from './browser.mjs'
import assert from 'node:assert/strict'

const rooms=[
  ['AI Episodes','/production/episodes','The AI Episode Vault'],
  ['Dual AI Studio','/production/dual-ai',null],
  ['Co-Host Studio','/production/cohost','The Co-Host Studio'],
  ['Live Avatar','/production/live-avatar','The Live Avatar Booth'],
  ['Guest Green Room','/production/guests','Guest Green Room'],
  ['Director Editor','/production/director','The Director’s Room'],
  ['Digital Twin Lab','/production/digital-twin','Digital Twin Lab'],
  ['Topic Desk','/production/topics','Topic Desk'],
]
const errors=[]
const browser=await openChromium()
try {
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'})
  page.setDefaultTimeout(14000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(origin+'/')
  const nav=page.getByRole('navigation',{name:'Production pages'})
  for(const [label,href,heading] of rooms){
   const link=nav.getByRole('link',{name:label,exact:true})
   assert.equal(await link.getAttribute('href'),href, width+'px '+label+' link')
   await link.click()
   assert.equal(new URL(page.url()).pathname,href, width+'px '+label+' route')
   if(heading) await page.getByRole('heading',{name:heading,exact:true}).waitFor()
   else await page.waitForFunction(()=>document.querySelector('canvas[data-ready="true"]'))
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+'px '+label+' overflow')
   await page.goto(origin+'/')
  }
  if(width===390){
   const cta=page.getByRole('link',{name:/Step into the studio/})
   assert.equal(await cta.getAttribute('href'),'/production/dual-ai')
   await cta.click()
   assert.equal(new URL(page.url()).pathname,'/production/dual-ai')
   await page.waitForFunction(()=>document.querySelector('canvas[data-ready="true"]'))
  }
  await page.close()
 }
 const legacy=await browser.newPage({viewport:{width:768,height:900},reducedMotion:'reduce'})
 legacy.setDefaultTimeout(14000)
 legacy.on('pageerror',error=>errors.push(error.message))
 for(const [id,heading] of [['dual-ai',null],['guests','Guest Green Room'],['digital-twin','Digital Twin Lab'],['topics','Topic Desk']]){
  await legacy.goto(origin+'/?page='+id)
  if(heading) await legacy.getByRole('heading',{name:heading,exact:true}).waitFor()
  else await legacy.waitForFunction(()=>document.querySelector('canvas[data-ready="true"]'))
 }
 assert.deepEqual(errors,[])
 await legacy.close()
 console.log('All eight direct room routes at 390, 768, and 1440px, the landing CTA, and four legacy query routes passed.')
} finally {
 await browser.close()
}
