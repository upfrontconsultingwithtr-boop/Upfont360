export const GUEST_STORAGE_KEY='upfront360.guest-roster.v1'
export const GUEST_LIMIT=20
export const GUEST_ROLES=['Guest','Panelist','Expert','Correspondent','Caller'] as const
export const GUEST_STATUS={unconfirmed:'Not confirmed',requested:'Requested outside the studio',granted:'Permission to record confirmed',declined:'Do not record'} as const
export type GuestRole=typeof GUEST_ROLES[number]
export type GuestConsent=keyof typeof GUEST_STATUS
export type Guest={id:string;name:string;role:GuestRole;consent:GuestConsent}
export function readGuestRoster(raw:string|null):Guest[]{
 if(raw===null)return []
 const data:unknown=JSON.parse(raw)
 if(!Array.isArray(data))return []
 const seen=new Set<string>()
 return data.flatMap((g):Guest[]=>{
  if(!g||typeof g.id!=='string'||g.id.length>120||seen.has(g.id)||typeof g.name!=='string'||!g.name.trim()||!GUEST_ROLES.includes(g.role)||!Object.prototype.hasOwnProperty.call(GUEST_STATUS,g.consent))return []
  seen.add(g.id)
  return [{id:g.id,name:g.name.trim().slice(0,80),role:g.role,consent:g.consent}]
 }).slice(0,GUEST_LIMIT)
}
export function findLocalGuest(id:string):Guest|undefined{
 try{return readGuestRoster(localStorage.getItem(GUEST_STORAGE_KEY)).find(guest=>guest.id===id)}catch{return undefined}
}
export function canUseGuestClip(clip:{id:string;episodePermission?:true}|undefined):boolean {
 return !clip||(clip.episodePermission===true&&findLocalGuest(clip.id)?.consent==='granted')
}
