import * as T from './three.module.min.js'
const TAU=2*Math.PI
// The fitted face faces +Z. The brim is genuinely on -Z, not a texture.
export function addRecoSignatureCap(actor) {
 if(actor?.name!=='Reco'||!actor.group)return null
 const cap=new T.Group();cap.name='Reco signature red reversed baseball cap'
 actor.group.add(cap)
 const pivot=new T.Group();pivot.position.set(.003,0,0);cap.add(pivot)
 const red=new T.MeshStandardMaterial({color:0xb01528,roughness:.91,metalness:0,side:T.DoubleSide})
 const shade=new T.MeshStandardMaterial({color:0x721324,roughness:.94,side:T.DoubleSide})
 const stitch=new T.MeshStandardMaterial({color:0xa73b42,roughness:.96})
 const hardware=new T.MeshStandardMaterial({color:0x63111d,roughness:.67,metalness:.1})
 const clothRim=new T.MeshStandardMaterial({color:0xa01b2c,roughness:.94})
 // Cotton twill in cap-local space. Filter the small weave in
 // camera distance so that it does not shimmer during motion.
 red.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fabricPos;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nfabricPos=position;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 fabricPos;')
   .replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p = fabricPos;
     float low = .984 + .037*sin(p.x*44.0 - p.y*37.0 + p.z*14.0)
        + .023*sin(p.z*79.0 - p.y*44.0);
     float phase=(p.x+p.z*.34-p.y*.71)*1050.0;
     float warp=sin(phase)*sin((p.y+p.z*.14)*1070.0);
     float weave=1.0-smoothstep(.95,4.0,fwidth(phase));
     diffuseColor.rgb*=max(.83,low + .10*warp*weave);
   `)
 }
 red.customProgramCacheKey=()=>'upfront-reco-cotton-twill-v1'
 function curve(a,t){
  const front=Math.cos(a), opening=Math.abs(Math.atan2(Math.sin(a),front))
  const slit=Math.max(0,1-(opening/.57)**2)**.78
  const y=.064 +(front<0?.004:-.001)+.047*slit
  const s=Math.cos(t*Math.PI*.499),v=Math.sin(t*Math.PI*.50)
  return new T.Vector3(Math.sin(a)*.090*s,y+(.168-y)*v,-.028+front*.106*s)
 }
 const geom=new T.BufferGeometry(), p=[],indices=[],X=80,Y=24
 for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++)p.push(...curve(i*TAU/X,j/Y).toArray())
 for(let j=0;j<Y;j++)for(let i=0;i<X;i++){
  const a=j*(X+1)+i,b=a+1,c=a+X+1,d=c+1
  indices.push(a,c,b,b,c,d)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(indices);geom.computeVertexNormals()
 const norm=geom.getAttribute('normal'),aNorm=new T.Vector3(),bNorm=new T.Vector3()
 for(let j=0;j<=Y;j++){
  const a=j*(X+1),b=a+X
  aNorm.fromBufferAttribute(norm,a).add(bNorm.fromBufferAttribute(norm,b)).normalize()
  norm.setXYZ(a,aNorm.x,aNorm.y,aNorm.z);norm.setXYZ(b,aNorm.x,aNorm.y,aNorm.z)
 }
 const crown=new T.Mesh(geom,red);crown.name='red six-panel crown';pivot.add(crown)
 function cord(points,radius,material,name){
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(20,points.length*3),radius,6,false)
  const x=new T.Mesh(geo,material);x.name=name;pivot.add(x);return x
 }
 for(let panel=0;panel<6;panel++){
  const a=(panel+.5)*TAU/6
  const line=Array.from({length:16},(_,k)=>curve(a,.06+k*.056))
  line.forEach(v=>{v.x*=1.006;v.z=-.028+(v.z+.028)*1.006})
  cord(line,.00085,stitch,'panel seam')
 }
 cord(Array.from({length:82},(_,i)=>curve(i*TAU/81,0)),.0028,clothRim,'curved opening welt')
 const button=new T.Mesh(new T.SphereGeometry(.0067,16,8),stitch)
 button.position.set(0,.167,-.028);button.scale.y=.45;button.name='top fabric button';pivot.add(button)
 const strapPoints=Array.from({length:15},(_,i)=>{
  const u=i/14*2-1;return new T.Vector3(.050*u,.072-.003*u*u,.077-.015*u*u)
 })
 const strap=cord(strapPoints,.0048,clothRim,'forehead adjuster strap');strap.scale.y=1
 const latch=new T.Mesh(new T.BoxGeometry(.020,.010,.004),hardware)
 latch.position.set(.014,.070,.080);latch.name='low-profile adjuster clasp';pivot.add(latch)
 for(let i=0;i<5;i++){
  const dot=new T.Mesh(new T.SphereGeometry(.0012,8,5),shade)
  dot.position.set(-.025+i*.006,.072,.081-(.025-i*.006)**2*5);pivot.add(dot)
 }
 function brimAt(u,v){
  const sin=Math.sqrt(Math.max(0,1-u*u))
  const x=u*(.074+.025*v*sin),z=-.112+.026*u*u-v*(.098*sin+.010)
  return new T.Vector3(x,.060-.021*v-.009*u*u,z)
 }
 const brimGeom=new T.BufferGeometry(),bp=[],bi=[],U=34,V=13
 for(let layer of [0,1])for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  const q=brimAt(i*2/U-1,j/V);q.y-=layer*.0036;bp.push(...q.toArray())
 }
 const N=(U+1)*(V+1)
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){
  const a=j*(U+1)+i,b=a+1,c=a+U+1,d=c+1
  bi.push(a,b,c,b,d,c,a+N,c+N,b+N,b+N,c+N,d+N)
 }
 const loop=[]
 for(let i=0;i<=U;i++)loop.push(i)
 for(let j=1;j<=V;j++)loop.push(j*(U+1)+U)
 for(let i=U-1;i>=0;i--)loop.push(V*(U+1)+i)
 for(let j=V-1;j>=0;j--)loop.push(j*(U+1))
 for(let i=0;i<loop.length-1;i++){const a=loop[i],b=loop[i+1];bi.push(a,a+N,b,b,a+N,b+N)}
 brimGeom.setAttribute('position',new T.Float32BufferAttribute(bp,3));brimGeom.setIndex(bi);brimGeom.computeVertexNormals()
 const brim=new T.Mesh(brimGeom,shade);brim.name='rear-facing curved brim';pivot.add(brim)
 cord(Array.from({length:35},(_,i)=>brimAt(i/17-1,1)),.0022,clothRim,'rear brim stitched edge')
 const anchor=new T.Vector3(0,.057,-.177)
 const sight=new T.Vector3(0,.029,.040)
 return {cap,brim,crown,stats(camera){
  const position=pivot.localToWorld(anchor.clone()),local=actor.group.worldToLocal(position.clone())
  return {parent:cap.parent===actor.group,bone:actor.group.parent===actor.head,visible:cap.visible,
   world:position.toArray(),local:local.toArray(),behind:local.z<-.14,aboveEyes:.060>sight.y,
   brimScreen:position.clone().project(camera).toArray(),eyeScreen:actor.group.localToWorld(sight.clone()).project(camera).toArray()}
 }}
}
