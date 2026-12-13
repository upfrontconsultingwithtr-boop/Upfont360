import { openChromium, origin, out } from './browser.mjs';
import { resolve } from 'node:path';
import {execFileSync as run} from 'node:child_process';
import assert from 'node:assert/strict';
const base=origin+'/?scene=episode-pilot';
const files=[0,1].map(i=>{
 const path=resolve(out,`episode-pilot-0${i+1}.wav`);
 run('ffmpeg',['-y','-v','error','-f','lavfi','-i',`sine=frequency=${410+120*i}:sample_rate=48000`,'-t','1.8',path]);return path;
});
const draft={version:1,title:'Local voice rehearsal test',lines:[
 {speaker:'tiff',text:'First voice test.',shot:'wide',emotion:'warm',intent:'open'},
 {speaker:'reco',text:'Second voice test.',shot:'closeup-reco',emotion:'warm',intent:'close'},
]};
const b=await openChromium();
try {
 const p=await b.newPage({viewport:{width:1230,height:850},acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const requests=[];p.on('request',req=>{if(!req.url().startsWith(origin)&&!req.url().startsWith('blob:'))requests.push(req.url())});
 await p.addInitScript(value=>{
  const key='upfront360.director.episode.v1';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value));
  const track=HTMLMediaElement.prototype.play;
  window.rehearsalOffsets=[];
  HTMLMediaElement.prototype.play=function(...a){
   if(this instanceof HTMLAudioElement && this.src.startsWith('blob:'))window.rehearsalOffsets.push(this.currentTime);
   return track.apply(this,a);
  };
 },draft);
 await p.goto(base);
 await p.getByRole('button',{name:'IMPORT LOCAL',exact:true}).waitFor();
 const input=p.getByLabel('Import private local voice pack',{exact:true});
 await input.evaluate(el=>el.removeAttribute('webkitdirectory'));
 await input.setInputFiles(files);
 await p.getByRole('status').filter({hasText:'exact dialogue'}).waitFor();
 await p.reload();
 await p.getByRole('button',{name:'2/2 LOCAL',exact:true}).waitFor();
 await p.getByRole('button',{name:'Play',exact:true}).click();
 await p.waitForFunction(()=>window.rehearsalOffsets.length>=1);
 await p.waitForTimeout(550);
 await p.getByRole('button',{name:'Pause',exact:true}).click();
 await p.getByRole('button',{name:'Play',exact:true}).click();
 await p.waitForFunction(()=>window.rehearsalOffsets.some(t=>t>0.25));
 await p.getByRole('button',{name:'Pause',exact:true}).click();
 const edit=p.getByRole('button',{name:'Edit episode',exact:true});
 await edit.click();
 await p.getByLabel('Dialogue for line 1',{exact:true}).fill('Changed line.');
 await p.getByRole('button',{name:'Apply to studio',exact:true}).click();
 await p.getByRole('button',{name:'IMPORT LOCAL',exact:true}).waitFor();
 await p.reload();
 await p.getByRole('button',{name:'IMPORT LOCAL',exact:true}).waitFor();
 await edit.click();
 await p.getByLabel('Dialogue for line 1',{exact:true}).fill(draft.lines[0].text);
 await p.getByRole('button',{name:'Apply to studio',exact:true}).click();
 await p.getByRole('button',{name:'2/2 LOCAL',exact:true}).waitFor();
 await p.getByRole('button',{name:'Forget local voices',exact:true}).click();
 await p.getByRole('button',{name:'Confirm forget voices',exact:true}).click();
 await p.getByRole('button',{name:'IMPORT LOCAL',exact:true}).waitFor();
 await p.reload();
 await p.getByRole('button',{name:'IMPORT LOCAL',exact:true}).waitFor();
 assert.equal(await p.getByRole('button',{name:'Forget local voices',exact:true}).count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('Audio restored only for matching dialogue, resumed mid-line, and was removed on request without network uploads.');
}finally{await b.close()}
