import { openChromium, origin, out } from './browser.mjs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {execFileSync as run} from 'node:child_process';
import assert from 'node:assert/strict';
const base=origin;
const original=resolve(out,'color-and-tone-demo.webm');
run('ffmpeg',['-y','-v','error',
 ...['red','green','blue'].flatMap(c=>['-f','lavfi','-i',`color=c=${c}:s=320x180:d=1:r=30`]),
 ...[330,660,990].flatMap(f=>['-f','lavfi','-i',`sine=frequency=${f}:sample_rate=48000:duration=1`]),
 '-filter_complex','[0:v][3:a][1:v][4:a][2:v][5:a]concat=n=3:v=1:a=1[v][a]',
 '-map','[v]','-map','[a]','-c:v','libvpx','-b:v','250k','-c:a','libopus',original]);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const b=await openChromium(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']);
try {
 const p=await b.newPage({viewport:{width:1230,height:850},acceptDownloads:true});
 p.setDefaultTimeout(17500);p.on('console',m=>console.log('browser',m.type(),m.text()));
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const outside=[];p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))outside.push(r.url())});
 await p.goto(base+'/?scene=likeness-test');
 const library=p.getByRole('button',{name:'Take library',exact:true});
 await library.click();
 await p.getByText('No saved takes yet.',{exact:false}).waitFor();
 await p.getByLabel('Import local take file',{exact:true}).setInputFiles(original);
 await p.getByLabel('Saved take preview',{exact:true}).waitFor();
 await p.getByLabel('Take name',{exact:true}).fill('Trim QA comparison');
 await p.getByLabel('Trim start (seconds)',{exact:true}).fill('1.2');
 await p.getByLabel('Trim end (seconds)',{exact:true}).fill('1.75');
 await p.getByRole('button',{name:'Save edit points',exact:true}).click();
 await p.getByRole('status').filter({hasText:'Original video unchanged'}).waitFor();
 await p.getByRole('button',{name:'Back to studio',exact:true}).click();
 await p.reload();
 await library.click();
 assert.equal(await p.getByLabel('Take name',{exact:true}).inputValue(),'Trim QA comparison');
 assert.equal(await p.getByLabel('Trim start (seconds)',{exact:true}).inputValue(),'1.2');
 assert.equal(await p.getByLabel('Trim end (seconds)',{exact:true}).inputValue(),'1.75');
 const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Export trimmed video',exact:true}).click()]).catch(async error=>{console.log('QA fallback',await p.locator('body').innerText());throw error});
 assert.equal(download.suggestedFilename(),'trim-qa-comparison-trim.webm');
 const trimmed=resolve(out,'trim-qa-output.webm');
 await download.saveAs(trimmed);
 const probe=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height','-of','json',trimmed])).streams;
 assert.ok(probe.some(s=>s.codec_type==='audio')&&probe.some(s=>s.codec_type==='video'));
 const raw=run('ffmpeg',['-v','error','-i',trimmed,'-vn','-ac','1','-ar','8000','-f','s16le','-']);
 const bin=f=>{let real=0,imag=0;for(let i=0;i<raw.length/2;i++){const v=raw.readInt16LE(i*2),a=2*Math.PI*f*i/8000;real+=Math.cos(a)*v;imag+=Math.sin(a)*v;}return Math.round(Math.hypot(real,imag)/(raw.length/2));};
 assert.ok(bin(660)>300,JSON.stringify({length:raw.length,bins:[330,660,990].map(bin)}));
 assert.ok(bin(330)<120&&bin(990)<120);
 const seconds=raw.length/16000;
 assert.ok(seconds>=0.45&&seconds<=0.8,JSON.stringify({seconds}));
 const rgb=run('ffmpeg',['-v','error','-ss','0.22','-i',trimmed,'-frames:v','1','-vf','scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-']);
 assert.ok(rgb[1]>rgb[0]*1.5&&rgb[1]>rgb[2]*1.5,JSON.stringify([...rgb]));
 const add=p.getByRole('button',{name:'Add range to rough cut',exact:true});
 await add.click();
 await p.getByLabel('Trim start (seconds)',{exact:true}).fill('2.15');
 await p.getByLabel('Trim end (seconds)',{exact:true}).fill('2.75');
 await add.click();
 await p.getByRole('button',{name:'Move clip 2 up',exact:true}).click();
 await p.getByRole('button',{name:'Back to studio',exact:true}).click();
 await p.reload();
 await library.click();
 await p.getByRole('region',{name:'Rough cut',exact:true}).getByText(/2.15–2.75/).first().waitFor();
 const [assembly]=await Promise.all([
  p.waitForEvent('download',{timeout:25000}),
  p.getByRole('button',{name:'Export rough cut video',exact:true}).click(),
 ]).catch(async error=>{console.log('rough failure',await p.locator('body').innerText());throw error});
 const combined=resolve(out,'assembly-qa.video');await assembly.saveAs(combined);
 const timestamps=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','json',combined])).packets.map(packet=>Number(packet.pts_time));
 assert.ok(timestamps.length>10&&timestamps.every((t,i)=>i===0||t>timestamps[i-1]),'video timestamps strictly increase across cuts');
 run('ffmpeg',['-v','error','-xerror','-i',combined,'-f','null','-']);
 const colorAt=t=>[...run('ffmpeg',['-v','error','-ss',t,'-i',combined,'-frames:v','1','-vf','scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-'])];
 const tonesAt=(t,hz)=>{
  const pcm=run('ffmpeg',['-v','error','-ss',t,'-i',combined,'-vn','-ac','1','-ar','8000','-t','0.23','-f','s16le','-']);
  let a=0,b=0;for(let k=0;k<pcm.length/2;k++){const v=pcm.readInt16LE(k*2),angle=2*Math.PI*hz*k/8000;a+=Math.cos(angle)*v;b+=Math.sin(angle)*v;}
  return Math.round(Math.hypot(a,b)/(pcm.length/2));
 };
 const blue=colorAt('0.18'),green=colorAt('0.82');
 const strengths=[tonesAt('0.15',990),tonesAt('0.8',660)];
 assert.ok(blue[2]>150&&green[1]>80&&green[2]<40&&strengths.every(n=>n>300),JSON.stringify({blue,green,strengths}));
 console.log({roughCutSurvivedReload:true,blueThenGreen:[blue,green],audioAtCuts:strengths});
 const [before]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:'Download original',exact:true}).click()]);
 assert.equal(digest(await readFile(await before.path())),digest(await readFile(original)));
 await p.getByRole('button',{name:'Remove saved take',exact:true}).click();
 await p.getByRole('button',{name:'Cancel',exact:true}).click();
 await p.getByLabel('Saved take preview',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Back to studio',exact:true}).click();
 await p.getByRole('button',{name:'Record',exact:true}).click();
 const stop=p.getByRole('button',{name:'Stop Recording',exact:true});
 await stop.waitFor();
 await p.waitForTimeout(2800);
 await stop.click();
 // Stopping a take moves Controls to REVIEW; the preview surface is
 // intentionally opened by the user's PREVIEW action, not automatically.
 // Wait for the finalized MediaRecorder state before opening that surface.
 const previewButton=p.getByRole('button',{name:'PREVIEW',exact:true});
 await previewButton.waitFor({state:'visible',timeout:12000}).catch(async error=>{
  console.log('recording did not finalize',await p.locator('body').innerText());
  throw error;
 });
 await previewButton.click();
 const recordedPreview=p.getByLabel('Recorded take preview',{exact:true});
 await recordedPreview.waitFor({state:'visible',timeout:12000});
 await p.waitForFunction(()=>{
  const video=document.querySelector('video[aria-label="Recorded take preview"]');
  return !!video && video.src.startsWith('blob:') && video.readyState>=1;
 },{timeout:12000});
 await p.getByRole('button',{name:'KEEP',exact:true}).click();
 await p.getByRole('status').filter({hasText:'Take saved'}).waitFor();
 await p.reload();await library.click();
 await p.getByText('2 saved takes',{exact:true}).waitFor();
 await p.getByRole('button',{name:/Studio take.*Studio/}).click();
 await p.getByLabel('Saved take preview').waitFor();
 await p.getByRole('button',{name:'Remove saved take',exact:true}).click();
 await p.getByRole('button',{name:'Confirm remove',exact:true}).click();
 await p.getByText('1 saved take',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log({originalUnchanged:true,storedAfterReload:true,trimmed:{probe,seconds,frame:[...rgb],bins:[330,660,990].map(bin)},keptAndDeletedStudioTake:true,outside});
 await p.close();
 const phone=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await phone.goto(base+'/?scene=episode-pilot');
 await phone.getByRole('button',{name:'Take library',exact:true}).click();
 await phone.getByLabel('Import local take file').setInputFiles(original);
 await phone.getByLabel('Saved take preview').waitFor();
 assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
 console.log('Phone-size take library and preview fit the viewport.');
}finally{await b.close()}
