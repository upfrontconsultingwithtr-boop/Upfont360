import * as T from './three.module.min.js'
export async function applyFrontWardrobe(group,tex){
 if(!tex){tex=await new T.TextureLoader().loadAsync('./angles.private.png');tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4}
 const valid=[]; const legacy=new URLSearchParams(location.search).has('legacySleeve');
 group.traverse(o=>{
  if(!o.isSkinnedMesh||!o.geometry.getAttribute('uv')||!/coat|shirt|trousers|matte leather|base geometry/i.test(o.material?.name??''))return;
  const master=o.material.name, isSkin=master.includes('base geometry'), isTiff=master.startsWith('Tiff');
  const prev=o.material
  const fallback=/coat|shirt/.test(master)&&!isSkin?new T.Color(isTiff?0x18212a:0x241b16):prev.color.clone().multiplyScalar(isSkin?1:.65)
  const isCoat=master.includes('tailored coat')
  const useCloth=isCoat&&!legacy
  const copy=(isSkin||useCloth)?new T.MeshPhysicalMaterial({color:fallback,roughness:useCloth?.83:.70,metalness:0,clearcoat:useCloth?.10:.015,clearcoatRoughness:useCloth?.62:.78,sheen:isSkin?.06:.12,sheenRoughness:.72}):new T.MeshBasicMaterial({color:fallback})
  const pos=o.geometry.getAttribute('position');
  const packed=new Float32Array(pos.count*3);
  if(useCloth){
   const label=o.skeleton.bones.map((bone,i)=>[bone.name,i]);
   const indices=o.geometry.getAttribute('skinIndex');
   const weights=o.geometry.getAttribute('skinWeight');
   const mask=new Set(label.filter(([n])=>/^(upperarm|lowerarm)_[lr](_\d+)?$/.test(n)).map(([,i])=>i));
   for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)), wrist=isTiff?.64:.707, shoulder=isTiff?.15:.21;
    let blend=0;for(let j=0;j<4;j++)if(mask.has(indices.getComponent(i,j)))blend+=weights.getComponent(i,j);
    const axial=(x-shoulder)/(wrist-shoulder);
    const swing=Math.atan2(pos.getY(i)-(isTiff?1.418:1.456),pos.getZ(i)+(isTiff?.054:.065))/(2*Math.PI)+.5;
    packed.set([blend,axial,swing],3*i);
   }
  }
  o.geometry.setAttribute('wardrobeSleeve',new T.BufferAttribute(packed,3));
  copy.name=master
  // Mesh normals and UV remain tied to its skinned vertices. Front projection
  // is deliberately damped at grazing angles and at atlas-background pixels.
  copy.onBeforeCompile=shader=>{
   shader.uniforms.wardrobeArt={value:tex}
   shader.uniforms.fabricColor={value:new T.Color(isTiff?0x24272b:0x35281e)}
   shader.uniforms.wardrobeStrength={value:isSkin?.96:master.includes('matte leather')?.86:.99}
   shader.uniforms.neckOnly={value:isSkin?1:0}
   shader.uniforms.neckCenterU={value:isTiff?.62:.178}
   shader.uniforms.wardrobeTint={value:isSkin?new T.Vector3(isTiff?1.02:.96,1.0,1.0):new T.Vector3(1,1,1)}
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`
    #include <common>
    varying vec2 clothUV; varying float clothFacing;
    varying vec3 sleeve; attribute vec3 wardrobeSleeve;
   `).replace('#include <uv_vertex>',`
    #include <uv_vertex>
    clothUV=uv;
    clothFacing=normal.z;
    sleeve=wardrobeSleeve;
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
    #include <common>
    uniform sampler2D wardrobeArt;
    uniform vec3 fabricColor; varying vec3 sleeve;
    uniform float wardrobeStrength; uniform float neckOnly; uniform float neckCenterU;
    uniform vec3 wardrobeTint;
    varying vec2 clothUV; varying float clothFacing;
   `).replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 thread = texture2D(wardrobeArt,clothUV).rgb * wardrobeTint;
    float possibleBackground = smoothstep(0.004,0.017,thread.b-thread.r) * smoothstep(0.002,0.012,thread.g-thread.r) * (1.0-smoothstep(0.08,0.13,thread.r)) * (1.0-smoothstep(0.056,0.145,max(thread.b,thread.g)));
    float withinNeck=1.0-smoothstep(.030,.057,abs(clothUV.x-neckCenterU));
    float onFront=mix(smoothstep(-.33,.27,clothFacing),smoothstep(-.40,.40,clothFacing)*withinNeck,neckOnly);
    float reference=onFront*wardrobeStrength*(1.0-possibleBackground*.96);
    vec3 baseCloth=diffuseColor.rgb;
    float sleeveMask=smoothstep(0.22,0.83,sleeve.x);
    float inside=1.0-smoothstep(-0.18,0.26,clothFacing);
    float line=1.0-smoothstep(0.012,0.031,abs(sleeve.z-.73));
    float cuff=smoothstep(.89,.917,sleeve.y)*(1.0-smoothstep(.954,.981,sleeve.y));
    float k=0.97 + .095*cos(6.283*(sleeve.z-.18)) + .045*cos(39.0*sleeve.y+sleeve.z*4.0);
    float weave=sin(6.283*sleeve.y*56.0)*sin(6.283*sleeve.z*40.0);
    vec3 cloth=fabricColor*max(.72,k+weave*.016+line*.09+cuff*.18);
    baseCloth=mix(baseCloth,cloth,sleeveMask);
    float keep=reference*(1.0-inside*sleeveMask*.65);
    diffuseColor.rgb=mix(baseCloth,thread,keep);
   `)
  }
  copy.customProgramCacheKey=()=> 'upfront-wardrobe-neck-v5-'+(isSkin?'skin':useCloth?'sleeve':'cloth')
  o.material=copy
  valid.push(o.name)
 })
 return valid;
}
