import {mergeGeometries} from './package/examples/jsm/utils/BufferGeometryUtils.js'
import {buildSignature, signatureDesk} from './signature-look.mjs'
export const recoStart=4.35
export const shotAt = t => t < .625 || (t >= 3.75 && t < recoStart) || t >= 8.50 ? 'wide' : t < 2.875 ? 'tiff-close' : t < recoStart ? 'reco-listens' : 'reco-close'

function batchSet(T,group){
 const families=new Map(), used=new Set()
 for(const o of [...group.children]){
  if(!o.isMesh||o.material.map)continue
  const m=o.material
  const key=[m.type,m.color.getHex(),m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity].join('/')
  if(!families.has(key))families.set(key,[])
  families.get(key).push(o)
 }
 for(const objects of families.values()){
  if(objects.length<2)continue
  const materials=new Set(objects.map(o=>o.material)),keep=objects[0].material
  const geometries=objects.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)})
  const joined=mergeGeometries(geometries)
  geometries.forEach(g=>g.dispose())
  if(!joined)continue
  group.add(new T.Mesh(joined,keep));used.add(keep)
  for(const o of objects){group.remove(o);o.geometry.dispose()}
  for(const m of materials)if(!used.has(m))m.dispose()
 }
}

export function buildSkylineSet(T, scene){
 const room=new T.Group(),desk=new T.Group()
 room.name='Signature Skyline';desk.name='Signature Broadcast Desk'
 scene.background=new T.Color(0x0d2230);scene.add(room,desk)
 const mat=(color,roughness=.69,metalness=.03)=>new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.08,clearcoatRoughness:.62})
 const glass=color=>new T.MeshPhysicalMaterial({color,roughness:.25,metalness:.24,emissive:color,emissiveIntensity:.22,clearcoat:.28,clearcoatRoughness:.22})
 const mesh=(g,geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
 const box=(g,w,h,d,m,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
 const sphere=(g,r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=mesh(g,new T.SphereGeometry(r,20,12),m,x,y,z);o.scale.set(sx,sy,sz);return o}
 const column=(g,r1,r2,h,m,x,y,z)=>mesh(g,new T.CylinderGeometry(r1,r2,h,16),m,x,y,z)
 const args={THREE:T,mesh,mat,glass,box,sphere,column}
 buildSignature({...args,group:room})
 // Bring the rear wall, practicals and sign into the fitted cast's shorter stage.
 for(const o of room.children){
  if(Math.abs(o.position.x-2.04)<1e-6&&Math.abs(o.position.y-1.99)<1e-6){
   o.position.set(.48,2.32+(o.material.map?0:-.54),o.position.z-.08)
   o.scale.set(.68,.68,1)
  }
 }
 room.scale.set(.62,.72,.60);room.position.set(-.26,.38,.55)
 signatureDesk({...args,group:desk})
 for(const o of desk.children){
  const ax=Math.abs(o.position.x), y=o.position.y,z=o.position.z
  if(ax>.65&&ax<.81&&Math.abs(z-1.02)<.02&&y>.97){
   o.position.set(o.position.x*1.23,.98+(y-.98)*.70,z-.10)
   o.scale.multiplyScalar(.72)
  }else if(ax<.01&&y>1.02){
   o.position.y=.96+(y-.96)*.55;o.scale.multiplyScalar(.61)
  }
 }
 // Upholstered seat backs, fixed in studio space with metal edging and
 // warm seams. The chair is a real set prop, not baked into a person's image.
 const chairs=new T.Group(); chairs.name='Host chairs';scene.add(chairs)
 const seat=mat(0x172d37,.78,.02), piping=mat(0x365052,.60,.08), satin=mat(0x444a52,.35,.43)
 for (const [x,y] of [[-.54,1.075],[.53,1.085]]) {
  sphere(chairs,.29,piping,x,y,-.16,1.13,1.38,.28)
  sphere(chairs,.282,seat,x,y+.002,-.127,1.13,1.38,.20)
  for(const k of [-1,1]){
   box(chairs,.034,.18,.042,satin,x+k*.29,.82,.003)
   sphere(chairs,.10,seat,x+k*.29,.91,.04,.49,.26,1.6)
  }
 }
 batchSet(T,chairs)
 desk.scale.set(.73,1,.59);desk.position.set(-.04,.13,.10)
 const floor=new T.Mesh(new T.BoxGeometry(14,.08,18),new T.MeshPhysicalMaterial({color:0x192331,roughness:.36,metalness:.18,clearcoat:.32,clearcoatRoughness:.24}))
 floor.position.set(0,-.03,0);floor.receiveShadow=true;scene.add(floor)
 batchSet(T,room);batchSet(T,desk)
 return {room,desk}
}
export function frameFittedShot(T,camera,shot,tiff,reco){
 const a=tiff.getWorldPosition(new T.Vector3()),b=reco.getWorldPosition(new T.Vector3())
 const mid=a.clone().lerp(b,.5)
 if(shot==='wide'){
  camera.fov=36;camera.position.set(mid.x-.045,mid.y+.035,mid.z+2.27)
  camera.lookAt(mid.x,mid.y-.128,mid.z)
 }else{
  const who=shot==='tiff-close'?a:b
  const other=shot==='tiff-close'?b:a
  const inward=Math.sign(other.x-who.x)||1
  const lateral=shot==='reco-listens'?.16:.12
  camera.fov=34;camera.position.set(who.x+inward*lateral,who.y+.065,who.z+.98)
  camera.lookAt(who.x+inward*.038,who.y-.023,who.z+.018)
 }
 camera.updateProjectionMatrix()
}
