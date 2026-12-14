import { createServer } from 'node:http'
import { createReadStream, existsSync } from 'node:fs'
import { mkdtemp, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'

const root=resolve('out')
if(!existsSync(resolve(root,'index.html')))throw new Error('Run npm run build before browser QA.')
const mime={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    let file=resolve(root,'.'+(path==='/'?'/index.html':path))
    if(!file.startsWith(root+sep)){res.writeHead(404).end();return}
    if(!extname(file))file+='.html'
    if(!(await stat(file)).isFile()){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'})
    createReadStream(file).pipe(res)
  } catch {res.writeHead(404).end()}
})
const suites=['edit-bay','episode-hybrid','production-stage','voice-storage','production-rooms','production-navigation','studio-preflight','record-finish','guest-booth','cinematic-pipeline','host-performance','digital-twin','voice-audition']
const inputs=process.argv.slice(2)
for(const name of inputs)if(!suites.includes(name))throw new Error('Unknown test: '+name)
const selected=inputs.length?inputs:suites
const out=await mkdtemp(resolve(tmpdir(),'upfront-qa-'))
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
try{
 const origin='http://127.0.0.1:'+server.address().port
 for(const name of selected){
   console.log('Testing',name)
   await new Promise((resolve,reject)=>{
     const child=spawn(process.execPath,[resolvePath(name)],{
       stdio:'inherit',env:{...process.env,UPFRONT_QA_ORIGIN:origin,UPFRONT_QA_OUT:out},
     })
     child.once('error',reject)
     child.once('exit',code=>code===0?resolve():reject(new Error(name+' failed (exit '+code+')')))
   })
 }
 console.log('Synthetic QA artifacts:',out)
}finally{server.close()}
function resolvePath(name){return resolve('tools','qa-cases',name+'.mjs')}
