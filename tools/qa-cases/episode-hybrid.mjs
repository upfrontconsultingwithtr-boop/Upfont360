import { openChromium, origin, out } from './browser.mjs';
import { resolve } from 'node:path';
import {execFileSync as run} from 'node:child_process';
import assert from 'node:assert/strict';
const ai=resolve(out,'episode-pilot-2.wav'), mic=resolve(out,'qa-live-mic.wav');
run('ffmpeg',['-y','-v','error','-f','lavfi','-i','sine=frequency=880:sample_rate=48000','-t','0.7',ai]);
run('ffmpeg',['-y','-v','error','-f','lavfi','-i','sine=frequency=510:sample_rate=48000','-t','12',mic]);
const b=await openChromium(['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+mic]);
const draft={version:1,title:'Hybrid rehearsal fixture',lines:[
 {speaker:'tiff',text:'Hello!',shot:'wide',emotion:'warm',intent:'open'},
 {speaker:'reco',text:'Hello again.',shot:'closeup-reco',emotion:'warm',intent:'close'},
]};
function scan(raw,hz){let max=0,at=-1;for(let f=0;f+640<raw.length/2;f+=640){let real=0,imag=0;for(let j=0;j<640;j++){const v=raw.readInt16LE((f+j)*2),a=2*Math.PI*hz*j/8000;real+=Math.cos(a)*v;imag+=Math.sin(a)*v;}const n=Math.hypot(real,imag)/640;if(n>130&&at<0)at=f/8000;max=Math.max(max,n);}return {max:Math.round(max),at};}
try {
 for(const mode of ['tiff-live','live-duo']){
 const page=await b.newPage({viewport:{width:1200,height:830},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(draft=>{
  localStorage.setItem('upfront360.director.episode.v1',JSON.stringify(draft));
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.qaTracks=[]; navigator.mediaDevices.getUserMedia=async options=>{
   const stream=await get(options);window.qaTracks.push(...stream.getAudioTracks());return stream;
  };
 },draft);
 await page.goto(origin+'/?scene=episode-pilot');
 await page.getByText(draft.title,{exact:true}).first().waitFor();
 const cast=page.getByLabel('Episode cast',{exact:true});
 await cast.selectOption(mode);
 const record=page.getByRole('button',{name:'Record',exact:true});
 if(mode==='tiff-live'){
  await record.click();
  await page.getByRole('alert').filter({hasText:'Import local audio for every AI line'}).waitFor();
  assert.equal(await page.evaluate(()=>window.qaTracks.length),0);
  const input=page.getByLabel('Import private local voice pack');
  await input.evaluate(x=>x.removeAttribute('webkitdirectory'));
  await input.setInputFiles(ai);
  await page.getByRole('button',{name:'1/2 LOCAL',exact:true}).waitFor();
 }
 await record.click();
 const stop=page.getByRole('button',{name:'Stop Recording',exact:true});
 await stop.waitFor();
 assert.equal(await cast.isDisabled(),true);
 await page.getByLabel('Recorded take preview').waitFor({timeout:12000});
 const [dl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'DOWNLOAD',exact:true}).click()]);
 const output=resolve(out,`hybrid-qa-${mode}.video`);await dl.saveAs(output);
 const raw=run('ffmpeg',['-v','error','-i',output,'-vn','-ac','1','-ar','8000','-f','s16le','-']);
 const live=scan(raw,510), partner=scan(raw,880);
 assert.ok(live.max>150,JSON.stringify({live,partner}));
 if(mode==='tiff-live')assert.ok(partner.max>250&&partner.at>live.at,JSON.stringify({live,partner}));
 else assert.ok(partner.max<100,JSON.stringify({live,partner}));
 assert.deepEqual(await page.evaluate(()=>window.qaTracks.map(t=>t.readyState)),['ended']);
 assert.deepEqual(errors,[]);
 console.log({mode,live,partner,micTracks:'ended after take'});
 await page.close();
 }
}finally{await b.close()}
