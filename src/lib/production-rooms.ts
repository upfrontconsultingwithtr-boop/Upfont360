export const PRODUCTION_ROOMS = [
 {id:'episodes',code:'01',label:'AI Episodes',heading:'The AI Episode Vault',detail:'Review and play finished Tiff & Reco AI episodes before anything goes public.'},
 {id:'live-avatar',code:'02',label:'Live Avatar',heading:'The Live Avatar Booth',detail:'Read your script into the mic and watch your avatar react to your voice on the set.'},
 {id:'cohost',code:'03',label:'Co-Host Studio',heading:'The Co-Host Studio',detail:'Tiff or Reco performs live while the other host’s approved audio plays on cue.'},
 {id:'director',code:'04',label:'Director & Edit',heading:'The Director’s Room',detail:'Create the rundown, shape the debate and direct the scene line by line.'},
] as const
export type ProductionRoomId=(typeof PRODUCTION_ROOMS)[number]['id']
export function isProductionRoom(id:string):id is ProductionRoomId {return PRODUCTION_ROOMS.some(room=>room.id===id)}
