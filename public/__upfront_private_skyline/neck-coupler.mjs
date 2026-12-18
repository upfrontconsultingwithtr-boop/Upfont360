import * as T from './three.module.min.js'

// A deforming neck surface spanning two independent animated bones.
// Head and torso matrices are sampled only after the animation mixer writes
// this frame's pose. Fractions are axial, angular coordinates stay consistent.
export function makeNeckCoupler(scene, actor, texture) {
 const rows=17, edges=48;
 const geometry=new T.BufferGeometry();
 const positions=new Float32Array(rows*edges*3),colors=new Float32Array(positions.length);
 const pos=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',pos);
 geometry.setAttribute('color',new T.BufferAttribute(colors,3));
 const indices=[];
 for(let row=0;row<rows-1;row++)for(let edge=0;edge<edges;edge++){
  const a=row*edges+edge,b=row*edges+(edge+1)%edges;
  indices.push(a,b,b+edges,a,b+edges,a+edges)
 }
 geometry.setIndex(indices);
 const isTiff=actor.name==='Tiff';
 const middle=new T.Color(isTiff?0xc68b6e:0x956145);
 const light=new T.Color(isTiff?0xe4aa8b:0xb88361);
 const shade=new T.Color(isTiff?0x95664f:0x705041);
 const c=new T.Color();
 const revised=new T.Float32BufferAttribute(new Float32Array(colors.length),3);
 const newMid=new T.Color(0xb77c5d),newHigh=new T.Color(0xe3a080),newShadow=new T.Color(0x765040);
 const legacyAttr=geometry.getAttribute('color');
 const soft=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let r=0;r<rows;r++)for(let n=0;n<edges;n++){
  const a=n*2*Math.PI/edges,t=r/(rows-1);
  const front=Math.max(0,Math.cos(a+.30));
  const underside=soft((t-.37)/.59);
  const muscle=.09*Math.exp(-Math.pow((Math.abs(Math.sin(a))-(.36+t*.29))/.11,2))*front;
  c.copy(shade).lerp(middle,.09+front*(.76-.48*underside))
   .lerp(light,muscle+front*front*(.35-.25*underside)*(1-.25*t));
  c.toArray(colors,(r*edges+n)*3)
  c.copy(newShadow).lerp(newMid,.09+front*(.79-.35*underside))
   .lerp(newHigh,muscle+front*front*(.34-.17*underside)*(1-.25*t))
  c.toArray(revised.array,(r*edges+n)*3)
 }
 const uv=new T.Float32BufferAttribute(new Float32Array(rows*edges*2),2)
 geometry.setAttribute('uv',uv)
 const wrap=new T.Float32BufferAttribute(new Float32Array(rows*edges*2),2)
 geometry.setAttribute('neckWrap',wrap)
 for(let j=0;j<wrap.count;j++)wrap.setXY(j,Math.max(0,Math.cos((j%edges)*2*Math.PI/edges)),Math.floor(j/edges)/(rows-1))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:isTiff?T.DoubleSide:T.FrontSide,transparent:!isTiff,depthWrite:isTiff});
 if(texture){
  mat.onBeforeCompile=(s)=>{
   s.uniforms.localNeckArt={value:texture};s.uniforms.recoRefit={value:isTiff?0:1};
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 neckWrap; varying vec2 wrapShade; varying vec2 neckUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nneckUV=uv; wrapShade=neckWrap;')
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 wrapShade; varying vec2 neckUV; uniform sampler2D localNeckArt; uniform float recoRefit;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=neckUV;
      if(recoRefit>.5){
        p.x=clamp(p.x,.161,.197);
        p.y=clamp(p.y,.165,.198);
      }
      vec3 srcSkin=texture2D(localNeckArt,p).rgb;
      float believableSkin=smoothstep(.009,.036,srcSkin.r-srcSkin.b)*mix(1.0,smoothstep(.09,.22,srcSkin.r),recoRefit);
      diffuseColor.rgb=mix(diffuseColor.rgb,srcSkin,smoothstep(.19,.79,wrapShade.x)*believableSkin*mix(.94,.80,recoRefit));
      float front=smoothstep(.48,.84,wrapShade.x);
      float along=mix(.59,1.,smoothstep(.03,.35,wrapShade.y));
      float softEdge=smoothstep(.17,.83,wrapShade.x);
      diffuseColor.a*=mix(1.,mix(softEdge*along,1.,front),recoRefit);
      if(diffuseColor.a<.025)discard;`)
  }
  mat.customProgramCacheKey=()=>'upfront-local-neck-art-v5'
 }
 const mesh=new T.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.name=actor.name+' joint neck skin';
 scene.add(mesh);
 const headPos=new T.Vector3(),basePos=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),north=new T.Vector3(),south=new T.Vector3(),out=new T.Vector3();
 const headQ=new T.Quaternion(),baseQ=new T.Quaternion(),basis=new T.Quaternion();
 function update(reference=false){
  const preserve=isTiff&&reference;
  geometry.setAttribute('color',preserve?revised:legacyAttr);
  actor.head.getWorldPosition(headPos);actor.head.getWorldQuaternion(headQ);
  actor.head.parent.getWorldPosition(basePos);actor.head.parent.getWorldQuaternion(baseQ);
  // The authored bones' local axes are not geometric world-up; recover
  // performer scene axes from the calibrated rest orientations.
  headQ.multiply(restHeadInv);baseQ.multiply(restBaseInv);
  a.set(isTiff?-.006:0,preserve?-.003:isTiff?-.013:-.008,preserve?-.005:isTiff?.006:-.002).applyQuaternion(headQ).add(headPos);
  b.set(0,isTiff?-.039:-.036,isTiff?.020:.013).applyQuaternion(baseQ).add(basePos);
  for(let r=0;r<rows;r++){
   const t=r/(rows-1),smooth=t*t*(3-2*t);
   north.copy(b).lerp(a,t);
   basis.copy(baseQ).slerp(headQ,smooth);
   const flare=Math.pow(Math.max(0,1-t*2.2),1.55);
   const x=(preserve?T.MathUtils.lerp(.036,.041,smooth):isTiff?.036:(.043+.026*smooth+.007*Math.sin(Math.PI*t)))+flare*(isTiff?.020:.017);
   const z=(preserve?(.039+.017*Math.sin(Math.PI*t)):isTiff?.041:(.047+.019*Math.sin(Math.PI*t)))+flare*.010;
   for(let n=0;n<edges;n++){
    const angle=n*2*Math.PI/edges;
    const front=Math.cos(angle);
    south.set(Math.sin(angle)*x,-(isTiff?.006:.009)*Math.max(0,front)*(1.0-t),front*z).applyQuaternion(basis);
    out.copy(north).add(south);
    const i=r*edges+n
    pos.setXYZ(i,out.x,out.y,out.z)
    const xFit=(isTiff?-.48:.50)+(out.x-headPos.x)
    const yFit=out.y
    uv.setXY(i,isTiff?.332*xFit+.001*yFit+.777:.2795*xFit-.004*yFit+.045,
     isTiff?-.001*xFit-.475*yFit+.913:.0045*xFit-.537*yFit+1.016)
   }
  }
  pos.needsUpdate=true;uv.needsUpdate=true;
  return {span:a.distanceTo(b),top:a.toArray(),base:b.toArray(),vertices:pos.count};
 }
 const restHeadInv=actor.head.getWorldQuaternion(new T.Quaternion()).invert();
 const restBaseInv=actor.head.parent.getWorldQuaternion(new T.Quaternion()).invert();
 return {mesh,update};
}
