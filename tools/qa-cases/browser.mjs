import { chromium } from 'playwright-core'
import { accessSync,constants,existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {createRequire} from 'node:module'

export const out=resolve(process.env.UPFRONT_QA_OUT || '.')
export const origin=process.env.UPFRONT_QA_ORIGIN || 'http://127.0.0.1:3938'
const fallbackArgs=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const localRequire=createRequire(import.meta.url)
function executable(path){
 try{accessSync(path,constants.X_OK);return true}catch{return false}
}

async function selectBrowser(){
 const explicit=process.env.UPFRONT_QA_CHROMIUM
 if(explicit){
  if(!executable(explicit))throw new Error('UPFRONT_QA_CHROMIUM does not point to an executable browser.')
  return {path:explicit,args:[]}
 }
 const chromiumPath=chromium.executablePath()
 if(executable(chromiumPath))return {path:chromiumPath,args:[]}
 const moduleDir=resolve(process.env.UPFRONT_QA_CHROMIUM_PACKAGE_ROOT||'.qa-runtime')
 if(process.platform==='linux'&&process.arch==='x64'){
  let entry
  try {entry=localRequire.resolve('@sparticuz/chromium',{paths:[moduleDir]})}catch{}
  if(entry&&existsSync(entry)){
   const {default:bundle}=await import(pathToFileURL(entry).href)
   const path=await bundle.executablePath()
   if(executable(path))return {path,args:fallbackArgs}
  }
 }
 throw new Error('No QA Chromium executable found. On Linux x64 with a compatible Node version, run npm run qa:setup-browser to use the npm-packaged browser (no Playwright CDN). Otherwise install Playwright Chromium or set UPFRONT_QA_CHROMIUM to a verified executable.')
}

export async function openChromium(args=[]) {
 const selected=await selectBrowser()
 const platformArgs=process.env.UPFRONT_QA_CHROMIUM_ARGS?JSON.parse(process.env.UPFRONT_QA_CHROMIUM_ARGS):[]
 return chromium.launch({headless:true,...(selected.path?{executablePath:selected.path}:{}),args:[...new Set([...selected.args,...platformArgs,...args])]})
}
