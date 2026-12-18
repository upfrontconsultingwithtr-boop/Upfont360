import * as T from './three.module.min.js'
import {edgeIdentityWeight,tiffTextureWeights} from './tiff-likeness.mjs'
import {loadChunkedAsset} from './asset-parts.mjs'
async function texture(url){const m=await new T.TextureLoader().loadAsync(url);m.colorSpace=T.SRGBColorSpace; m.anisotropy=4;return m}
export async function loadLikeness(url=new URL('./',import.meta.url)){
 const data=await fetch(new URL('./face-fit.private.json',url)).then(r=>{if(!r.ok)throw new Error('Private likeness source unavailable');return r.json()})
 const [frontUrl,angleUrl,relaxedUrl,primaryUrl]=await Promise.all([
  loadChunkedAsset(new URL('./approved.private.png',url).href,5),
  loadChunkedAsset(new URL('./angles.private.png',url).href,4),
  loadChunkedAsset(new URL('./tiff-relaxed.private.png',url).href,5),
  loadChunkedAsset(new URL('./tiff-primary-reference.private.png',url).href,6),
 ])
 const [frontMap,angleMap,relaxedMap,primaryFit,primaryMap]=await Promise.all([texture(frontUrl),texture(angleUrl),texture(relaxedUrl),fetch(new URL('./tiff-reference-fit.private.json',url)).then(r=>{if(!r.ok)throw Error('Local fit file missing');return r.json()}),texture(primaryUrl)])
 function make(name){
  const item=data[name];if(!item)throw new Error('Unknown likeness')
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(item.vertices.flat(),3))
  g.setAttribute('uv',new T.Float32BufferAttribute(item.uv.flat(),2))
  g.setAttribute('reviewUv2',new T.Float32BufferAttribute(item.sideUV.flat(),2))
  g.setAttribute('reviewSide',new T.Float32BufferAttribute(item.sideWeight,1))
  g.setAttribute('relaxedUV',new T.Float32BufferAttribute(item.relaxedUV?.flat()??new Float32Array(item.vertices.length*2),2))
  g.setAttribute('relaxedWeight',new T.Float32BufferAttribute(item.relaxedWeight??new Float32Array(item.vertices.length),1))
  g.setIndex(item.faces.flat());g.computeVertexNormals()
  const initialUv=new Float32Array(g.getAttribute('uv').array),initialRest=new Float32Array(g.getAttribute('position').array)
  const refUv=name==='Tiff'?new Float32Array(primaryFit.uv.flat()):initialUv
  const refRest=name==='Tiff'?new Float32Array(primaryFit.vertices.flat()):initialRest
  if(refUv.length!==initialUv.length||refRest.length!==initialRest.length)throw Error('Local reference topology mismatch')
  let latest=false
  const fitMix={value:0}
  const core=item.vertices.map(([x,y],i)=>{
   if(i>=item.basePointCount)return 0
   const ellipse=Math.hypot((x+.002)/.105,(y-.001)/.129)
   const blend=Math.max(0,Math.min(1,(1.02-ellipse)/.39))
   return blend*blend*(3-2*blend)
  })
  g.setAttribute('primaryUv',new T.BufferAttribute(refUv,2))
  g.setAttribute('primaryCore',new T.Float32BufferAttribute(core,1))
  const group=new T.Group()
  const gain={value:0}, oralGain={value:1}, protect={value:0}
  const identitySide=item.sideWeight.map((v,i)=>edgeIdentityWeight(i,item.basePointCount,v))
  const edge=item.vertices.map((_,i)=>Math.max(0,Math.min(1,(i-item.basePointCount-55)/41)))
  g.setAttribute('identitySide',new T.Float32BufferAttribute(identitySide,1))
  g.setAttribute('identityEdge',new T.Float32BufferAttribute(edge,1))
  const mat=new T.MeshBasicMaterial({map:frontMap,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
   shader.uniforms.reviewAngleMap={value:angleMap};shader.uniforms.primaryMap={value:primaryMap};shader.uniforms.primaryMix=fitMix
   shader.uniforms.reviewGain=gain; shader.uniforms.reviewOralGain=oralGain; shader.uniforms.protectIdentity=protect
   shader.uniforms.oralMap={value:relaxedMap}
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
