import * as T from './three.module.min.js'

/** A small fitted, UV-continuous inlay behind the face and over the
 * top of the coat/shirt boundary. The existing clothing still owns
 * the silhouette. No face materials or identifying landmarks change. */
export function addFrontSeamInlay(scene,asset,actor,texture){
 const tiff=actor.name==='Tiff',center=tiff?-.48:.50
 if(!tiff)addLeatherCollarFoundation(scene,actor,texture)
 else addTiffTailoredInset(scene,actor,texture)
 const xmin=center-(tiff?.117:.17),xmax=center+(tiff?.117:.17)
 const ymin=tiff?1.422:1.290,ymax=tiff?1.552:1.598
 const rows=18,cols=21,n=rows*cols
 const meshInputs=[]
 asset.traverse(o=>{if(o.visible&&o.isSkinnedMesh&&o.material.name.startsWith(actor.name)&&/coat|shirt|base geometry/.test(o.material.name))meshInputs.push(o)})
 const ray=new T.Raycaster(),origin=new T.Vector3(),dir=new T.Vector3(0,0,-1)
 const geometry=new T.BufferGeometry(),position=new Float32Array(n*3),uv=new Float32Array(n*2),field=new Float32Array(n*2),index=[]
 const idx=(i,j)=>j*cols+i
 const depths=new Float32Array(n)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=T.MathUtils.lerp(xmin,xmax,i/(cols-1)),y=T.MathUtils.lerp(ymin,ymax,j/(rows-1))
  ray.set(origin.set(x,y,.45),dir);ray.far=.5
  const hits=ray.intersectObjects(meshInputs,false)
  const fallback=.143-.025*Math.pow((x-center)/((xmax-xmin)*.5),2)
  const surface=hits.find(h=>h.point.z>.035)?.point.z
  depths[idx(i,j)]=Math.max(fallback,Math.min(.195,(surface??fallback)+.008))
 }
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u=i/(cols-1),v=j/(rows-1),k=idx(i,j)
  const x=T.MathUtils.lerp(xmin,xmax,u),y=T.MathUtils.lerp(ymin,ymax,v)
  position.set([x,y,depths[k]],k*3)
  uv.set(tiff?[.332*x+.001*y+.777,-.001*x-.475*y+.913]:[.2795*x-.004*y+.045,.0045*x-.537*y+1.016],k*2)
  field.set([u,v],k*2)
  if(i<cols-1&&j<rows-1)index.push(k,k+1,k+cols,k+1,k+cols+1,k+cols)
 }
 geometry.setAttribute('position',new T.BufferAttribute(position,3))
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 geometry.setAttribute('seamField',new T.BufferAttribute(field,2))
 geometry.setIndex(index)
 const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide})
 material.onBeforeCompile=(s)=>{
  s.uniforms.recoInlay={value:tiff?0:1}
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 seamField; varying vec2 seamFade;').replace('#include <begin_vertex>','#include <begin_vertex>\nseamFade=seamField;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 seamFade; uniform float recoInlay;').replace('#include <map_fragment>',`#include <map_fragment>
   vec3 p=diffuseColor.rgb;
   float atlasBackdrop=smoothstep(.004,.019,p.b-p.r)*smoothstep(.002,.013,p.g-p.r)*(1.0-smoothstep(.055,.135,p.r));
   vec2 e=min(seamFade,1.0-seamFade);
   float keepJaw=1.0-(1.0-smoothstep(.15,.40,abs(seamFade.x-.5)))*smoothstep(.65,.93,seamFade.y);
   float broadSkin=smoothstep(.026,.080,p.r-p.b)*smoothstep(.14,.25,p.r);
   float jawZone=smoothstep(.52,.96,seamFade.y)*(1.0-smoothstep(.32,.48,abs(seamFade.x-.5)));
   diffuseColor.a*=smoothstep(.002,.19,e.x)*smoothstep(.012,.21,e.y)*(1.0-atlasBackdrop)*keepJaw*(1.0-recoInlay*broadSkin*jawZone*.92);
   if(diffuseColor.a<.025)discard;
  `)
 }
 material.customProgramCacheKey=()=>'upfront-front-neck-inlay-v2'
 const mesh=new T.Mesh(geometry,material)
 mesh.name=actor.name+' upper wardrobe continuity'
 mesh.frustumCulled=false
 scene.add(mesh);scene.updateMatrixWorld(true);actor.head.parent.attach(mesh)
 return mesh
}

// Back the projected front lapel with a real curved collar surface. Draw
// only verified leather inside the silhouette, behind the existing skin
// and jacket. The atlas backdrop is never treated as garment material.
function addLeatherCollarFoundation(scene,actor,texture){
 const g=new T.PlaneGeometry(1,1,40,30)
 const ps=g.getAttribute('position'),uv=g.getAttribute('uv')
 for(let i=0;i<ps.count;i++){
  const u=ps.getX(i)+.5,v=ps.getY(i)+.5
  const x=.50+(.145*(2*u-1)),y=1.391+v*.229
  const z=.012-.049*Math.pow(Math.abs(2*u-1),1.7)-.011*v
  ps.setXYZ(i,x,y,z)
  uv.setXY(i,.2795*x-.004*y+.045,.0045*x-.537*y+1.016)
 }
 const material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,depthWrite:false})
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 at=vMapUv*vec2(1672.0,941.0);
   vec3 tex=diffuseColor.rgb;
   float leftEdge=178.0+(207.0-at.y)*1.38;
   float rightEdge=417.0-(207.0-at.y)*1.48;
   float outline=smoothstep(leftEdge+7.0,leftEdge+13.0,at.x)*(1.0-smoothstep(rightEdge-13.0,rightEdge-7.0,at.x));
   float sides=smoothstep(35.0,43.0,abs(at.x-297.0));
   float cool=smoothstep(.001,.016,tex.b-tex.r)*smoothstep(.001,.014,tex.g-tex.r);
   float warmSkin=smoothstep(.070,.130,tex.r-tex.b)*smoothstep(.16,.25,tex.r);
   float fade=smoothstep(149.0,158.0,at.y)*(1.0-smoothstep(195.0,212.0,at.y))*(1.0-smoothstep(55.0,65.0,abs(at.x-297.0)));
   diffuseColor.rgb=mix(tex,vec3(.033,.026,.023),.35);
   diffuseColor.a*=outline*sides*(1.0-cool)*(1.0-warmSkin)*fade;
   if(diffuseColor.a<.035)discard;
  `)
 }
 material.customProgramCacheKey=()=>'upfront-reco-leather-collar-foundation-v1';
 const mesh=new T.Mesh(g,material);mesh.name='Reco curved leather collar foundation';
 mesh.frustumCulled=false;mesh.renderOrder=-1
 scene.add(mesh);scene.updateMatrixWorld(true);actor.head.parent.attach(mesh)
}

// A continuous front drape eliminates the coarse triangular overlap at
// the turquoise placket without replacing the coat silhouette or jewelry.
function addTiffTailoredInset(scene,actor,texture){
 const g=new T.PlaneGeometry(1,1,40,36)
 const ps=g.getAttribute('position'), uv=g.getAttribute('uv')
 for(let i=0;i<ps.count;i++){
  const u=ps.getX(i)+.5,v=ps.getY(i)+.5
  const x=-.485+.153*(2*u-1),y=1.159+.303*v
  const round=Math.max(0,1-Math.pow((x+.485)/.151,2))
  const z=.122+.082*round-.029*v
  ps.setXYZ(i,x,y,z)
  uv.setXY(i,.332*x+.001*y+.777,-.001*x-.475*y+.913)
 }
 const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide})
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 p=vMapUv*vec2(1672.0,941.0);
    vec3 c=diffuseColor.rgb;
    float v=smoothstep(241.0,261.0,p.y)*(1.0-smoothstep(308.0,340.0,p.y));
    float u=smoothstep(969.0,991.0,p.x)*(1.0-smoothstep(1075.0,1096.0,p.x));
    float silk=smoothstep(.018,.076,c.b-c.r)*smoothstep(.025,.093,c.g-c.r);
    diffuseColor.a*=u*v*silk;
    if(diffuseColor.a<.025)discard;
  `)
 }
 material.customProgramCacheKey=()=>'upfront-tiff-fitted-placket-v2'
 const mesh=new T.Mesh(g,material);mesh.name='Tiff continuous turquoise placket';mesh.frustumCulled=false
 scene.add(mesh);scene.updateMatrixWorld(true);actor.head.parent.attach(mesh)
}
