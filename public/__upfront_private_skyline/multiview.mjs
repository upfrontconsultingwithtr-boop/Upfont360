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
      attribute vec2 reviewUv2;attribute vec2 primaryUv;attribute float primaryCore;varying vec2 identityUv;varying float faceMask;
      attribute vec2 relaxedUV; attribute float relaxedWeight;
      varying vec2 oralUv; varying float oralWeight;
      attribute float reviewSide; attribute float identitySide; attribute float identityEdge;
      varying vec2 reviewAngleUv;
      varying float reviewBlend; varying float iSide; varying float iEdge;
   `).replace('#include <uv_vertex>',`
      #include <uv_vertex>
      identityUv=primaryUv;faceMask=primaryCore;reviewAngleUv=reviewUv2;
      reviewBlend=reviewSide;iSide=identitySide;iEdge=identityEdge;
      oralUv=relaxedUV;oralWeight=relaxedWeight;
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform sampler2D reviewAngleMap;uniform sampler2D primaryMap;uniform float primaryMix;varying vec2 identityUv;varying float faceMask;
      uniform sampler2D oralMap;
      varying vec2 oralUv; varying float oralWeight;
      uniform float reviewGain; uniform float reviewOralGain;uniform float protectIdentity;
      varying vec2 reviewAngleUv;
      varying float reviewBlend; varying float iSide; varying float iEdge;
    `).replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 newFace=texture2D(primaryMap,identityUv).rgb;
      // The new reference is used only for the face interior. Its city
      // backdrop cannot get baked into hair, ears, or the face outline.
      diffuseColor.rgb=mix(diffuseColor.rgb,newFace*vec3(.90,.96,.99),faceMask*primaryMix);
      vec4 reviewedAngle = texture2D(reviewAngleMap, reviewAngleUv);
      // Preserve the front exactly; only the visible side region can be corrected.
      float sideBlend=mix(reviewBlend,iSide,protectIdentity);
      diffuseColor.rgb = mix(diffuseColor.rgb, reviewedAngle.rgb, clamp(reviewGain*sideBlend,0.0,1.0));
      // Cyan from the source backdrop belongs at the rim, never through the hair.
      float fringe=smoothstep(.018,.14,diffuseColor.b-diffuseColor.r)*smoothstep(.008,.10,diffuseColor.g-diffuseColor.r);
      float shade=dot(diffuseColor.rgb,vec3(.26,.52,.22));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.09,.91,.77)*shade,fringe*iEdge*protectIdentity*.68);
      vec3 lowerFace = texture2D(oralMap,oralUv).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb,lowerFace,smoothstep(0.05,0.94,oralWeight)*reviewOralGain);
    `)
  }
  mat.customProgramCacheKey=()=> 'upfront-tiff-reference-lock-v1'
  group.add(new T.Mesh(g,mat))
  const back=new T.Mesh(new T.SphereGeometry(1,36,22),new T.MeshBasicMaterial({color:name==='Tiff'?0x5a4437:0x201917}))
  back.scale.set(name==='Tiff'?.069:.073,.113,.063);back.position.set(0,.013,-.083);group.add(back)
  const curve=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  return {name,group,geo:g,base:item.basePointCount,gain,oralGain,protect,
   setReference(on){
    latest=name==='Tiff'&&on
    fitMix.value=latest?1:0
    return latest?refRest:initialRest
   },
   setViewAngle(legacy,enabled=true,relative=legacy,opening=0,strong=false){
    const active=name==='Tiff'&&strong
    protect.value=active?1:0
    fitMix.value=latest?(relative>17?.82:1):0
    if(active){const weights=tiffTextureWeights(relative,opening);gain.value=latest?0:weights.side;oralGain.value=latest?(1.0-weights.oral*.52):weights.oral}
    else {gain.value=enabled?curve((legacy-8)/20):0;oralGain.value=1}
   }}
 }
 return {make}
}
