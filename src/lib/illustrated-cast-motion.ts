import type {HostPose,PerformanceHost} from './host-performance'

type Feature=readonly [x:number,y:number,angle:number,halfWidth:number,halfHeight:number]
type Layer={base:HTMLCanvasElement;mask:HTMLCanvasElement;result:HTMLCanvasElement;draw:CanvasRenderingContext2D;point:Feature}
const posesByHost={
 reco:{mouth:[535,342,.59,76,36],eyes:[[550,208,.37,31,16],[653,273,.45,28,15]]},
 tiff:{mouth:[834,439,.39,61,31],eyes:[[828,311,.31,36,16],[926,361,.43,34,17]]},
} as const
const cache=new WeakMap<HTMLImageElement,Record<PerformanceHost,{mouth:Layer;eyes:Layer[]}>>()
const makeCanvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function makeLayer(image:HTMLImageElement,point:Feature):Layer{
 const [x,y,angle,w,h]=point
 const result=makeCanvas(2*w,2*h),base=makeCanvas(2*w,2*h),mask=makeCanvas(2*w,2*h)
 const ctx=base.getContext('2d')!,f=mask.getContext('2d')!
 ctx.translate(w,h);ctx.rotate(-angle);ctx.drawImage(image,-x,-y)
 f.translate(w,h);f.scale(w,h)
 const falloff=f.createRadialGradient(0,0,.52,0,0,1)
 falloff.addColorStop(0,'#000');falloff.addColorStop(.74,'#000b');falloff.addColorStop(1,'#0000')
 f.fillStyle=falloff;f.fillRect(-1,-1,2,2)
 return {base,mask,result,draw:result.getContext('2d')!,point}
}
function getLayers(image:HTMLImageElement){
 let layers=cache.get(image)
 if(!layers){
  const host=(h:PerformanceHost)=>({mouth:makeLayer(image,posesByHost[h].mouth),eyes:posesByHost[h].eyes.map(p=>makeLayer(image,p))})
  layers={reco:host('reco'),tiff:host('tiff')};cache.set(image,layers)
 }
 return layers
}
function deform(ctx:CanvasRenderingContext2D,layer:Layer,amount:number,rounded=false){
 const [x,y,angle,w,h]=layer.point
 const {draw,base,mask,result}=layer
 draw.clearRect(0,0,2*w,2*h)
 // Resample the original painting, not a fake mouth painted over it.
 // At rest and on patch boundaries the exact artwork is unchanged.
 for(let dy=0;dy<2*h;dy+=2){
  const local=(dy+.5-h)/h
  const falloff=(Math.max(0,1-local*local))**2
  const sy=Math.max(0,Math.min(2*h-2,dy-amount*local*falloff*22))
  const dw=rounded?-3*falloff:0
  draw.drawImage(base,0,sy,2*w,2,dw,dy,2*w-2*dw,2)
 }
 draw.globalCompositeOperation='destination-in';draw.drawImage(mask,0,0)
 draw.globalCompositeOperation='source-over'
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(result,-w,-h);ctx.restore()
}
export const ILLUSTRATED_CAST_CAMERA={reco:.408,tiff:.601}
export function drawIllustratedCast(ctx:CanvasRenderingContext2D,image:HTMLImageElement,poses:Record<PerformanceHost,HostPose>,w:number,h:number){
 const scale=h*.63/540
 const x=w*.069,y=h*.052
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 ctx.drawImage(image,0,0)
 const layers=getLayers(image)
 for(const host of ['reco','tiff'] as const){
   const pose=poses[host]
   if(pose.mouth>.055){
    const strength=pose.viseme==='mbp'?-.46:pose.viseme==='fv'?-.22:(host==='tiff'?.72:.83)
    deform(ctx,layers[host].mouth,pose.mouth*strength,pose.viseme==='oh'||pose.viseme==='oo'||pose.viseme==='wq')
   }
   if(pose.blink>.20){
    for(const eye of layers[host].eyes)deform(ctx,eye,-pose.blink*.78)
   }
 }
 ctx.restore()
}
