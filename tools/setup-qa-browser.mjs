import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const [major,minor]=process.versions.node.split('.').map(Number)
if(process.platform!=='linux'||process.arch!=='x64'){
 console.error('The packaged QA browser is for Linux x64. Install Playwright Chromium on this computer or set UPFRONT_QA_CHROMIUM to a working browser executable.')
 process.exit(1)
}
if(!((major===22&&minor>=17)||major===24||major>=26)){
 console.error('The packaged Chromium uses Node 22.17+, 24, or 26+. This is for local tests only; the application build does not require this browser.')
 process.exit(1)
}
const packageName='@sparticuz/chromium@158.0.1'
const prefix=resolve('.qa-runtime')
const install=spawnSync('npm',['install','--prefix',prefix,'--cache',resolve(prefix,'.npm-cache'),'--no-save','--no-package-lock','--ignore-scripts','--no-audit','--no-fund',packageName],{stdio:'inherit'})
if(install.error||install.status!==0){
 console.error('Could not provision the QA browser from the npm registry. Set UPFRONT_QA_CHROMIUM to an executable installed on another approved test machine.')
 process.exit(install.status||1)
}
console.log('Packaged QA Chromium installed. Run npm run build, then npm run qa:browser. Nothing was added to application dependencies.')
