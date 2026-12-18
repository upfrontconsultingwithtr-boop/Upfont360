import * as T from './three.module.min.js'

// Broadcast-style lighting lives only in the private fitted runtime. The
// public illustrated stage is intentionally untouched.
export function configureCinematicRenderer(renderer){
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.12
 renderer.physicallyCorrectLights=true
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
}

function shadow(light,size=2048){
 light.castShadow=true
 light.shadow.mapSize.set(size,size)
 light.shadow.bias=-0.00035
 light.shadow.normalBias=.018
 light.shadow.radius=3
 return light
}

export function addCinematicLighting(scene){
 scene.fog=new T.FogExp2(0x0b1823,.018)
 scene.add(new T.HemisphereLight(0xdcecff,0x18242a,.70))

 const key=shadow(new T.DirectionalLight(0xffe6cf,3.25))
 key.position.set(-2.8,4.9,4.1);key.target.position.set(-.10,1.4,0)
 key.shadow.camera.left=-3.5;key.shadow.camera.right=3.5
 key.shadow.camera.top=4.8;key.shadow.camera.bottom=-.5
 key.shadow.camera.near=.1;key.shadow.camera.far=12
 scene.add(key,key.target)

 const fill=new T.DirectionalLight(0x6fd0d4,1.45)
 fill.position.set(3.5,3.1,1.6);fill.target.position.set(.15,1.45,0)
 scene.add(fill,fill.target)

 const rim=shadow(new T.SpotLight(0x8dd7ff,7.5,8,Math.PI*.24,.55,1.4),1024)
 rim.position.set(1.8,3.8,-3.8);rim.target.position.set(.05,1.45,0)
 rim.shadow.camera.near=.2;rim.shadow.camera.far=12
 scene.add(rim,rim.target)

 const warmPractical=new T.PointLight(0xffb66e,4.8,4.2,2)
 warmPractical.position.set(.05,1.05,-2.65);scene.add(warmPractical)
 const coolPractical=new T.PointLight(0x26d6cf,2.6,5.5,2)
 coolPractical.position.set(-2.9,1.35,-2.7);scene.add(coolPractical)
 return {key,fill,rim,warmPractical,coolPractical}
}

export function prepareCinematicMaterials(root){
 root.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=true;o.receiveShadow=true
  const materials=Array.isArray(o.material)?o.material:[o.material]
  for(const material of materials){
   if(!material)continue
   material.needsUpdate=true
   if(material.map){material.map.colorSpace=T.SRGBColorSpace;material.map.anisotropy=8}
   if(typeof material.roughness==='number')material.roughness=Math.max(.22,Math.min(.88,material.roughness))
   if(/skin|base geometry/i.test(material.name||'')){
    if('sheen' in material)material.sheen=.08
    if('sheenRoughness' in material)material.sheenRoughness=.72
    material.roughness=Math.max(material.roughness||.7,.64)
   }else if(/coat|shirt|trousers|leather|fabric/i.test(material.name||'')){
    if('clearcoat' in material)material.clearcoat=.08
    if('clearcoatRoughness' in material)material.clearcoatRoughness=.62
   }
  }
 })
}
