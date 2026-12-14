import {getVisemeAtTime} from './lip-sync'
import type {Viseme,VisemeTiming} from './types'
import type {VoiceLipSyncState} from './voice-lip-sync'
export type AuditionHost='tiff'|'reco'
type Gesture=[number,number,Viseme]
// Aligned against the existing public audition excerpts. Times use the MP3's
// decoded audio clock, including Reco's 1.80-second lead-in. No audio stored here.
const gestures:Record<AuditionHost,Gesture[]>={
 tiff:[[200,260,"stk"],[260,320,"ee"],[320,400,"stk"],[400,680,"aa"],[680,840,"stk"],[1210,1290,"stk"],[1290,1380,"oh"],[1380,1410,"stk"],[1410,1450,"fv"],[1450,1520,"lr"],[1520,1600,"stk"],[1600,1790,"ih"],[1790,1830,"stk"],[1830,1920,"aa"],[1920,1960,"oo"],[1960,2000,"mbp"],[2000,2050,"lr"],[2050,2080,"ih"],[2080,2130,"stk"],[2130,2170,"aa"],[2170,2200,"oo"],[2200,2230,"lr"],[2230,2270,"mbp"],[2270,2390,"aa"],[2390,2420,"stk"],[2420,2480,"lr"],[2480,2590,"ee"],[2590,2650,"ih"],[2650,2720,"stk"],[2720,2780,"fv"],[2780,2890,"lr"],[2890,2990,"fv"],[2990,3050,"lr"],[3050,3160,"ee"],[3160,3240,"stk"],[3240,3370,"ih"],[3370,3400,"stk"],[3400,3430,"stk"]],
 reco:[[1880,1950,"stk"],[1950,2120,"ee"],[2820,2910,"aa"],[2910,3020,"mbp"],[3020,3060,"mbp"],[3060,3170,"oo"],[3170,3280,"lr"],[3280,3320,"ih"],[3320,3370,"stk"],[3370,3550,"aa"],[3550,3880,"mbp"],[3880,3970,"stk"],[3970,4030,"ih"],[4030,4080,"mbp"],[4080,4210,"aa"],[4210,4240,"stk"],[4240,4300,"stk"],[4300,4430,"aa"],[4430,4460,"stk"],[4460,4510,"aa"],[4510,4550,"lr"],[4550,4590,"stk"],[4590,4620,"stk"]],
}
const cues:Record<AuditionHost,VisemeTiming[]>={
 tiff:gestures.tiff.map(([start,end,viseme])=>({start,end,viseme,weight:.76})),
 reco:gestures.reco.map(([start,end,viseme])=>({start,end,viseme,weight:.76})),
}
const silent:VoiceLipSyncState={viseme:'rest',weight:0,energy:0}
export function auditionSignal(host:AuditionHost,seconds:number,duration:number):VoiceLipSyncState{
 const expected=host==='tiff'?3.48:4.68
 if(!Number.isFinite(duration)||Math.abs(expected-duration)>.12||!Number.isFinite(seconds)||seconds<0||seconds>=duration)return silent
 const signal=getVisemeAtTime(cues[host],seconds*1000)
 return signal.weight===0?silent:{...signal,energy:signal.weight*.64}
}
