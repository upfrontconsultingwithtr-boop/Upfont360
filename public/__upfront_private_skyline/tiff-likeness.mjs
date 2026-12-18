const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
/** Project the actual reviewing camera into the face's local coordinate frame. */
export function cameraYaw(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x,z)<1e-5)return 0
 return Math.atan2(x,z)*180/Math.PI
}
/** Keep the front portrait as the identity anchor. The existing side map is
 * for one view only; it is never mirrored across the eyes or cheeks. */
export function tiffTextureWeights(yaw,opening){
 const a=Number.isFinite(yaw)?yaw:0
 const m=Number.isFinite(opening)?clamp((opening-.001)/.011,0,1):0
 return {
  side:smooth((-a-15)/23)*(1-smooth((-a-48)/15))*.4,
  oral:.31+.53*smooth((m-.08)/.61)
 }
}
export function edgeIdentityWeight(index,base,previous){
 if(index<base)return 0
 return Math.min(1,Math.max(0,previous))*smooth((index-base-29)/59)
}
