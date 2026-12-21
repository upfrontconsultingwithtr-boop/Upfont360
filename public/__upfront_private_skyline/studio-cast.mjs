import {addFrontSeamInlay} from './front-seam-inlay.mjs'
import {buildSkylineSet, frameFittedShot} from './fitted-skyline.mjs'
import {addRecoSignatureCap} from './reco-cap.mjs'
import * as T from 'three'
import {cameraYaw} from './tiff-likeness.mjs'
import {makeNeckCoupler} from './neck-coupler.mjs'
import {GLTFLoader} from './package/examples/jsm/loaders/GLTFLoader.js'
import {loadLikeness} from './multiview.mjs'
import {voiceFace} from './studio-mouth.mjs'
import {applyFrontWardrobe} from './projected.mjs'
import {addCinematicLighting,configureCinematicRenderer,prepareCinematicMaterials} from './cinematic-lighting.mjs'
import {loadChunkedAsset} from './asset-parts.mjs'

// The broadcast host model is delivered as ordered binary parts so the live
// repository can transfer the full GLB without truncating the asset.
async function loadWardrobeAsset(){
 const parts=await Promise.all([1,2,3,4,5].map(async n=>{
  const response=await fetch(`./wardrobe-fit.private.glb.part-${String(n).padStart(3,'0')}`)
  if(!response.ok)throw new Error(`Model part ${n} failed to load (${response.status})`)
  return new Uint8Array(await response.arrayBuffer())
 }))
 const bytes=new Uint8Array(parts.reduce((total,part)=>total+part.byteLength,0))
 let offset=0
 for(const part of parts){bytes.set(part,offset);offset+=part.byteLength}
 return new Promise((resolve,reject)=>new GLTFLoader().parse(bytes.buffer,'./',resolve,reject))
}
const [asset,looks]=await Promise.all([loadWardrobeAsset(),loadLikeness()])
const surfaceTexture=await new T.TextureLoader().loadAsync(await loadChunkedAsset(new URL('./angles.private.png',import.meta.url).href,4))
surfaceTexture.colorSpace=T.SRGBColorSpace;surfaceTexture.flipY=false;surfaceTexture.anisotropy=4
await applyFrontWardrobe(asset.scene,surfaceTexture)
prepareCinematicMaterials(asset.scene)
const scene=new T.Scene()
buildSkylineSet(T,scene)
scene.add(asset.scene)
asset.scene.traverse(o=>{
 if(!o.isSkinnedMesh)return;
 const name=o.material?.name??'';
 if(/ · collar|warmed brass/.test(name))o.visible=false;  // details now ride in the fabric art
 if(/Continuous_test_mesh/.test(o.parent.name)&&!/base geometry/.test(name))o.visible=false;
})

const mixer=new T.AnimationMixer(asset.scene)
asset.animations.forEach(a=>mixer.clipAction(a).play())
const camera=new T.PerspectiveCamera(33,16/9,.07,20)
camera.position.set(-.13,1.64,2.10);camera.lookAt(-.09,1.43,0)
const r=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance',alpha:false})
r.setSize(960,540,false)
configureCinematicRenderer(r)
addCinematicLighting(scene)
const q=new T.Quaternion()
const groups=[]
const boneAssets={}
asset.scene.traverse(o=>{
 if(o.isSkinnedMesh && o.material.name.includes('base geometry for fit only')){
  const role=o.material.name.startsWith('Reco')?'Reco':'Tiff'
  boneAssets[role]=o
  const headIds=new Set(o.skeleton.bones.map((b,k)=>/^Head(_\d+)?$/.test(b.name)?k:null).filter(k=>k!==null))
  const g=o.geometry
  const weights=g.getAttribute('skinWeight'),indices=g.getAttribute('skinIndex'),p=g.getAttribute('position')
  // Interpolate the cut within triangles instead of removing entire
  // triangles around the neck. This preserves the neck-base silhouette.
  const cut=new Float32Array(p.count)
  const ceiling=1.58+(role==='Reco'?.030:0)
  for(let i=0;i<p.count;i++){
   let headWeight=0
   for(let j=0;j<4;j++)if(headIds.has(indices.getComponent(i,j)))headWeight+=weights.getComponent(i,j)
   const dx=Math.abs(p.getX(i)-.50)
   cut[i]=role==='Reco'?Math.max(headWeight-.42,(p.getY(i)-(1.594+.016*T.MathUtils.smoothstep(dx,.036,.075)))*11,(.044-dx)*16):Math.max(headWeight-.39,(p.getY(i)-ceiling)*11)
  }
  const smoothG=g.clone()
  smoothG.setAttribute('neckCut',new T.BufferAttribute(cut,1))
  const projectedUV=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   projectedUV[i*2]=role==='Tiff'?.332*x+.001*y+.777:.2795*x-.004*y+.045
   projectedUV[i*2+1]=role==='Tiff'?-.001*x-.475*y+.913:.0045*x-.537*y+1.016
  }
  smoothG.setAttribute('uv',new T.BufferAttribute(projectedUV,2))
  o.geometry=smoothG
  const material=o.material,original=material.onBeforeCompile,cacheKey=material.customProgramCacheKey.bind(material)
  material.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer)
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float neckCut; varying float neckBoundary;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nneckBoundary=neckCut;')
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float neckBoundary;')
     .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(neckBoundary>0.0)discard;')
  }
  material.customProgramCacheKey=()=>cacheKey()+'-smooth-neck-opening-v1'

 }
})
const gestureRigs={}
for(const role of ['Tiff','Reco']){
 const body=boneAssets[role]
 const side=role==='Tiff'?'l':'r'
 const find=(kind)=>body.skeleton.bones.find(b=>new RegExp('^'+kind+'_'+side+'(_\\d+)?$','i').test(b.name))
 gestureRigs[role]={upper:find('upperarm'),lower:find('lowerarm'),hand:find('hand')}
}
// Attach the new shape to each actual head bone before applying motion.
asset.scene.updateMatrixWorld(true)
for(const role of ['Tiff','Reco']){
 const body=boneAssets[role]
 if(!body)throw new Error('Missing fitted rig '+role)
 const head=body.skeleton.bones.find(b=>/^Head(_\d+)?$/.test(b.name))
 let arm=head
 while(arm.parent&&!String(arm.name).includes('Connected_rig'))arm=arm.parent
 // Orientation is inherited from the existing head bone after calibration.
 const front=arm.getWorldQuaternion(q.clone())
 const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),role==='Tiff'?.08:-.08)
 const x=looks.make(role)
 x.group.position.copy(head.getWorldPosition(new T.Vector3())).add(new T.Vector3(role==='Tiff'?-.002:0,.054,.037).applyQuaternion(front))
 x.group.quaternion.copy(front).multiply(rot)
 x.group.scale.setScalar(role==='Tiff'?.94:.97)
 scene.add(x.group);scene.updateMatrixWorld(true);head.attach(x.group)
 groups.push({...x,head})
}
const tiff=groups.find(x=>x.name==='Tiff'), reco=groups.find(x=>x.name==='Reco');
const signatureCap=addRecoSignatureCap(reco);
const [speech,recoSpeech]=await Promise.all([voiceFace(tiff),voiceFace(reco,'./reco-mouth.private.json')])
speech.setRest(tiff.setReference(true))
mixer.setTime(0);scene.updateMatrixWorld(true)
const subdued=new Map([[tiff.head,tiff.head.quaternion.clone()]])
for(const bone of boneAssets.Tiff.skeleton.bones){
 if(/^(upperarm_l|lowerarm_l|hand_l)(_|$)/.test(bone.name))subdued.set(bone,bone.quaternion.clone())
}
const recoRest=reco.head.quaternion.clone()
for(const actor of groups)addFrontSeamInlay(scene,asset.scene,actor,surfaceTexture)
// The fitted neck is in front; only keep the old shell as a side
// fill behind it, not as a second flat skin layer under the beard.

const necks=groups.map(a=>makeNeckCoupler(scene,a,surfaceTexture))
const qWorld=new T.Quaternion(),forward=new T.Vector3(),view=new T.Vector3(),eye=new T.Vector3()
// Apply bounded, authored nod/tilt in performer axes rather than raw
// skinned-bone axes. The cap and neck are attached after the pose writes.
const poseBasis=new T.Quaternion(),poseInverse=new T.Quaternion(),nodQuat=new T.Quaternion(),tiltQuat=new T.Quaternion()
const axisX=new T.Vector3(),axisZ=new T.Vector3()
const gestureQ=new T.Quaternion(),gestureE=new T.Euler()
function applyPerformance(actor,performance,time){
 const rig=gestureRigs[actor.name]
 if(!rig||!performance)return
 const gesture=T.MathUtils.clamp(Number(performance.gesture)||0,0,1)
 const acknowledge=T.MathUtils.clamp(Number(performance.ack)||0,0,1)
 // Each frame starts from mixer.setTime(), so these offsets never accumulate
 // during scrubbing or repeated playback.
 const pulse=gesture*(.68+.32*Math.sin(time*5.2+ (actor.name==='Tiff'?0:.8)))
 if(rig.upper)rig.upper.quaternion.premultiply(gestureQ.setFromEuler(gestureE.set(-.11*pulse,.05*pulse,actor.name==='Tiff'?.20*pulse:.16*pulse)))
 if(rig.lower)rig.lower.quaternion.premultiply(gestureQ.setFromEuler(gestureE.set(.18*pulse,0,actor.name==='Tiff'?.28*pulse:.23*pulse)))
 if(rig.hand)rig.hand.quaternion.premultiply(gestureQ.setFromEuler(gestureE.set(.05*pulse,.10*pulse,.12*pulse)))
 if(acknowledge){
  actor.head.quaternion.premultiply(gestureQ.setFromEuler(gestureE.set(-.028*acknowledge,.018*acknowledge,0)))
 }
}
function applyDelivery(actor,pose){
 if(!pose)return
 const scale=actor.name==='Tiff'?.75:1
 const nod=Number.isFinite(pose.nod)?T.MathUtils.clamp(pose.nod,-1,1)*.050*scale:0
 const tilt=Number.isFinite(pose.tilt)?T.MathUtils.clamp(pose.tilt,-1,1)*.033*scale:0
 if(!nod&&!tilt)return
 actor.head.parent.getWorldQuaternion(poseInverse).invert()
 actor.group.getWorldQuaternion(poseBasis)
 axisX.set(1,0,0).applyQuaternion(poseBasis).applyQuaternion(poseInverse)
 axisZ.set(0,0,1).applyQuaternion(poseBasis).applyQuaternion(poseInverse)
 actor.head.quaternion.premultiply(nodQuat.setFromAxisAngle(axisX,nod)).premultiply(tiltQuat.setFromAxisAngle(axisZ,tilt))
}

window.upfrontSkyline=Object.freeze({render(input){
 if(r.getContext().isContextLost())throw new Error('Private Skyline graphics context was lost.')
 const t=.14+.50*(.5+.5*Math.sin(input.time*.75))
 mixer.setTime(Math.max(0,Math.min(asset.animations[0].duration-.002,t)))
 // Studio supplies camera, wardrobe, and the two bounded jaw signals.
 signatureCap.cap.visible=input.recoCap===true
 for(const [bone,rest] of subdued)bone.quaternion.slerp(rest,bone===tiff.head?.73:.62)
 reco.head.quaternion.slerp(recoRest,.70)
 applyPerformance(tiff,input.tiffPerformance,input.time)
 applyPerformance(reco,input.recoPerformance,input.time)
 applyDelivery(tiff,input.tiffDelivery)
 applyDelivery(reco,input.recoDelivery)
 const tiffLife=Math.sin(input.time*1.35)*.0032
 const recoLife=Math.sin(input.time*1.17+1.4)*.0026
 tiff.group.position.y+=tiffLife
 reco.group.position.y+=recoLife
 speech.draw(0,true,input.tiff,input.tiffShape)
 recoSpeech.draw(input.time,true,input.reco,input.recoShape)
 scene.updateMatrixWorld(true)
 frameFittedShot(T,camera,input.shot,tiff.head,reco.head)
 for(const actor of groups){
  actor.group.getWorldQuaternion(qWorld)
  forward.set(0,0,1).applyQuaternion(qWorld)
  actor.group.getWorldPosition(eye)
  view.copy(camera.position).sub(eye).applyQuaternion(qWorld.invert())
  const yaw=cameraYaw(view.x,view.z)
  actor.setViewAngle(Math.atan2(forward.x,forward.z)*180/Math.PI,true,yaw,actor.name==='Tiff'?speech.opening():recoSpeech.opening(),true)
 }
 for(const n of necks)n.update(true)
 r.render(scene,camera)
 tiff.group.position.y-=tiffLife
 reco.group.position.y-=recoLife
 return r.domElement
}})
