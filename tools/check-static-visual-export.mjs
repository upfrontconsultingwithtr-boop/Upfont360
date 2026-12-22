import {readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const root=process.argv[2]
if(!root) throw Error('Usage: node check-export.mjs out')
const expected=new Map([
 ['approved-duo-stage.png','65e79d09e9d9500d2d5cc7b8717fb56e76201de078127cc46325f5ec4e7c9afa'],
 ['reco-approved.png','609d533880114f725658b0d55d886d6e85d26ddf503e74b86e507b31b80dcac8'],
 ['tiff-approved.png','4cc0b695f1269f52624cf144d93c4a3308c3479c8511c3dc6d7ca8d07709c52e'],
])
const errors=[]
for(const [file,digest] of expected){
 try {assert.equal(createHash('sha256').update(await readFile(join(root,file))).digest('hex'),digest)}
 catch{errors.push(file+': missing or does not match the verified approved asset')}
}
const rig=join(root,'__upfront_private_skyline')
const walk=async function*(dir){
 for(const d of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,d.name)
  if(d.isDirectory())yield* walk(p);else yield p
 }
}
for await(const file of walk(rig))if(/\.m?js$/.test(file)){
 const r=spawnSync(process.execPath,['--check','--input-type=module'],{input:await readFile(file),encoding:'utf8'})
 if(r.status!==0)errors.push(file+': JavaScript syntax check failed')
}
try{const t=JSON.parse(await readFile(join(rig,'tiff-mouth.private.json'),'utf8'));assert(t.opening?.length&&t.indices?.length)}catch{errors.push('Missing or invalid Tiff mouth movement map')}
try{assert.match(await readFile(join(rig,'studio-cast.mjs'),'utf8'),/window\.upfrontSkyline\s*=/)}catch{errors.push('Missing fitted render entry point')}
if(errors.length)throw Error(errors.join('\n'))
console.log('Approved image hashes, fitted modules, and Tiff movement map validated. Browser smoke test still required.')
