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
