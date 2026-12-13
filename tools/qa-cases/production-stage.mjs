import { openChromium, origin, out } from './browser.mjs';
import { resolve } from 'node:path';
import {execFileSync as run} from 'node:child_process';
import assert from 'node:assert/strict';
const camera=resolve(out,'qa-camera.y4m');
run('ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=green:s=320x180:d=8:r=24','-pix_fmt','yuv420p','-f','yuv4mpegpipe',camera]);
const mic=resolve(out,'qa-camera-mic.wav');
run('ffmpeg',['-y','-v','error','-f','lavfi','-i','sine=frequency=587:sample_rate=48000','-t','9',mic]);
const b=await openChromium(['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+camera,'--use-file-for-fake-audio-capture='+mic]);
const draft={version:1,title:'Broadcast test',lines:[
 {speaker:'tiff',text:'Good evening from Upfront.',shot:'closeup-tiff',emotion:'warm',intent:'open'},
 {speaker:'reco',text:'Here is the second camera.',shot:'closeup-reco',emotion:'warm',intent:'close'},
]};
try {
 const page=await b.newPage({viewport:{width:1230,height:850},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const outside=[];page.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('blob:'))outside.push(r.url())});
 await page.addInitScript(draft=>{
  localStorage.setItem('upfront360.director.episode.v1',JSON.stringify(draft));
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  window.qaTracks=[];navigator.mediaDevices.getUserMedia=async options=>{
    const stream=await get(options);
    window.qaTracks.push(...stream.getTracks());
    return stream;
  };
 },draft);
 await page.goto(origin+'/?scene=episode-pilot');
 await page.getByText('Broadcast test',{exact:true}).first().waitFor();
 assert.equal(await page.evaluate(()=>window.qaTracks.length),0);
 const canvas=page.getByLabel('Upfront 360 broadcast stage',{exact:true});
 await canvas.waitFor();
 await page.waitForTimeout(450);
 await canvas.screenshot({path:resolve(out,'stage-before-camera.png')});
 await page.getByLabel('Episode cast',{exact:true}).selectOption('live-duo');
 await page.getByLabel('Record on-screen captions',{exact:true}).check();
 await page.getByRole('button',{name:'Camera setup',exact:true}).click();
 await page.getByRole('button',{name:'Tiff camera',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Camera on stage'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>window.qaTracks.map(t=>t.kind)),['video']);
 await page.getByRole('button',{name:'Record',exact:true}).click();
 await page.getByLabel('Recorded take preview').waitFor({timeout:14000});
 const [dl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'DOWNLOAD',exact:true}).click()]);
 const output=resolve(out,'broadcast-stage-test.video');await dl.saveAs(output);
 const probeFrames=run('ffmpeg',['-v','error','-i',output,'-vf','fps=8,crop=30:30:465:240,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-']);
 const points=Array.from({length:Math.floor(probeFrames.length/3)},(_,i)=>[...probeFrames.subarray(i*3,i*3+3)]);
 const green=rgb=>rgb[1]>80&&rgb[1]>rgb[0]*1.8&&rgb[1]>rgb[2]*1.8;
 const firstGreen=points.findIndex(green);
 const lastGreen=points.findLastIndex(green);
 assert.ok(firstGreen>=19&&lastGreen>firstGreen&&points.length-lastGreen>3,JSON.stringify({firstGreen,lastGreen,count:points.length}));
 const tiffAt=(firstGreen+Math.min(3,lastGreen-firstGreen))/8;
 const recoAt=(lastGreen+3)/8;
 for (const [name,time] of [['tiff',tiffAt],['reco',recoAt]]) {
   run('ffmpeg',['-y','-v','error','-ss',String(time),'-i',output,'-frames:v','1',resolve(out,'broadcast-'+name+'.png')]);
 }
 if(process.env.UPFRONT_QA_OCR==='1'){
   const words=run('tesseract',[resolve(out,'broadcast-tiff.png'),'stdout','--psm','11'],{encoding:'utf8'}).toLowerCase();
   assert.match(words,/good evening from upfront/);
 }
 await page.getByRole('button',{name:'Cameras off',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>window.qaTracks.map(t=>t.readyState)),['ended','ended']);
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log({cameraVisibleInRecordedTiffShot:points[firstGreen],recoShotWithoutCamera:points[lastGreen+3],captionInVideo:process.env.UPFRONT_QA_OCR==='1'?'verified by OCR':'not checked by OCR',tracksReleased:true,outside});
}finally{await b.close()}
