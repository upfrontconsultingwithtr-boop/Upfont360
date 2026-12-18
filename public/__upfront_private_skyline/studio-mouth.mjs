import * as T from './three.module.min.js'
export async function voiceFace(actor, trackURL='./tiff-mouth.private.json'){
 const track=await fetch(trackURL).then(r=>{if(!r.ok)throw Error('Private mouth track unavailable');return r.json()})
 const g=actor.geo,p=g.getAttribute('position');let src=new Float32Array(p.array);
 const strongest=track.opening.reduce((best,v,i)=>v>track.opening[best]?i:best,0)
 const up=track.innerUpper,low=track.innerLower;
 // Add an oral cavity behind the moving inner lip perimeter. A small, subdued
 // upper band represents the gum/teeth reveal only while the jaw is open.
 const bone=actor.group
 function band(color){
  const geom=new T.BufferGeometry(), values=new Float32Array((up.length*2)*3)
  geom.setAttribute('position',new T.BufferAttribute(values,3))
  const index=[]
  for(let j=0;j<up.length-1;j++){index.push(j*2,j*2+1,(j+1)*2+1,j*2,(j+1)*2+1,(j+1)*2)}
  geom.setIndex(index)
  const m=new T.Mesh(geom,new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.frustumCulled=false;bone.add(m)
  return geom.getAttribute('position')
 }
 const cavity=band(0x351b1b), teeth=band(0xb7a394);
 let mood=0;
 function draw(time, enabled=true, controlled,shape){
  const force=Number.isFinite(controlled)?Math.min(1,Math.max(0,controlled)):undefined
  const i=force!==undefined?strongest:Math.max(0,Math.min(track.sampleCount-1,time*track.frameRate))
  const k=Math.floor(i),j=Math.min(track.sampleCount-1,k+1),f=i-k;
  p.array.set(src);
  if(enabled){
   for(let n=0;n<track.indices.length;n++){
    const v=track.indices[n],a=track.deltas[k][n],b=track.deltas[j][n]
    for(let d=0;d<3;d++)p.array[3*v+d]+=((1-f)*a[d]+f*b[d])*(force??1)
   }
  }
  // Neutral listening pose from this performer's own mapped lips.
  // Do not apply it to Reco or to the tracked reference render path.
  if(actor.name==='Tiff'&&force!==undefined){
    const settle=(1-Math.min(1,force*2.2))*.72
    const gx=(n,d)=>p.array[n*3+d]
    for(let n=1;n<up.length-1;n++){
      const feather=Math.sin(Math.PI*n/(up.length-1))**.42, u=up[n],l=low[n]
      for(let d=0;d<3;d++){
        const diff=(gx(u,d)-gx(l,d))*settle*feather
        p.array[u*3+d]-=diff*.22
        p.array[l*3+d]+=diff*.78
      }
    }
  }
  // A small closed-mouth listening reaction, weighted from each person's
  // existing mouth width. It preserves eye shape, cheek shape and jawline.
  if(actor.name==='Reco'&&force!==undefined&&time>=0){
   const listening=(1-T.MathUtils.smoothstep(force,.045,.27))
   const life=.72+.28*Math.sin(time*1.18+.6)
   const left=src[61*3],right=src[291*3],middle=(left+right)*.5
   const width=Math.max(.001,Math.abs(right-left))
   const lipVertices=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
   const confidence=listening*life
   for(const v of new Set([...lipVertices,...up,...low])){
    const x=src[v*3]-middle
    const outside=T.MathUtils.smoothstep(Math.abs(x)/width,.11,.49)
    p.array[v*3]+=x*outside*.045*confidence
    p.array[v*3+1]+=outside*width*.044*confidence
   }
  }
  // Bounded lip contour articulation, separate from overall jaw
  // opening. This keeps rounded and spread vowels visibly distinct.
  if(force!==undefined&&force>.035){
    const spread=shape==='oh'||shape==='oo'||shape==='wq'?-.15:shape==='ee'||shape==='ih'?.10:shape==='fv'?-.05:0
    const outline=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
    const centre=src[13*3], power=Math.min(1,force*2.2)*spread
    if(power)for(const v of new Set([...outline,...up,...low]))p.array[v*3]+=(src[v*3]-centre)*power*(outline.includes(v)?.69:1)
  }
  p.needsUpdate=true
  const x=new T.Vector3(),y=new T.Vector3()
  for(let n=0;n<up.length;n++){
   x.fromBufferAttribute(p,up[n]);y.fromBufferAttribute(p,low[n]);
   cavity.setXYZ(n*2,x.x,x.y,x.z-.0030);
   cavity.setXYZ(n*2+1,y.x,y.y,y.z-.0030);
   teeth.setXYZ(n*2,x.x,x.y,x.z-.0021);
   const reveal=Math.max(0,Math.min(.36,(x.distanceTo(y)-.003)/.019));
   teeth.setXYZ(n*2+1,T.MathUtils.lerp(x.x,y.x,reveal),T.MathUtils.lerp(x.y,y.y,reveal),T.MathUtils.lerp(x.z,y.z,reveal)-.0021);
  }
  cavity.needsUpdate=true;teeth.needsUpdate=true;
  mood=enabled?(track.opening[k]*(1-f)+track.opening[j]*f)*(force??1):0
 }
 return {setRest(rest){src.set(rest)},draw,opening:()=>mood,mouthPoint(i){return new T.Vector3().fromBufferAttribute(p,i).toArray()}}
}
