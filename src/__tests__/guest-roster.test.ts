import {canUseGuestClip,findLocalGuest,GUEST_STORAGE_KEY,readGuestRoster} from '../lib/guest-roster'

const record={id:'one',name:' Guest ',role:'Expert',consent:'granted'}
afterEach(()=>{Reflect.deleteProperty(globalThis,'localStorage')})
test('roster normalizes allowed details and ignores malformed consent',()=>{
 expect(readGuestRoster(JSON.stringify([record,record,{...record,id:'two',consent:'unknown'}]))).toEqual([{...record,name:'Guest'}])
})
test('guest clips require both clip-specific approval and active roster consent',()=>{
 const clip={id:'one',episodePermission:true as const}
 let raw=JSON.stringify([record])
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>key===GUEST_STORAGE_KEY?raw:null}})
 expect(findLocalGuest('one')?.name).toBe('Guest')
 expect(canUseGuestClip(clip)).toBe(true)
 expect(canUseGuestClip({id:'one'})).toBe(false)
 raw=JSON.stringify([{...record,consent:'declined'}])
 expect(canUseGuestClip(clip)).toBe(false)
 raw='not JSON'
 expect(canUseGuestClip(clip)).toBe(false)
 expect(canUseGuestClip(undefined)).toBe(true)
})
