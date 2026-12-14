import {getVisemeAtTime} from './lip-sync'
import type {Viseme,VisemeTiming} from './types'
import type {VoiceLipSyncState} from './voice-lip-sync'
export type AuditionHost='tiff'|'reco'
type Gesture=[number,number,Viseme]
// Mouth gestures are aligned to the ten existing public Voice Check excerpts.
const gestures:Record<number,Gesture[]>={
 1:[[460,520,"stk"],[520,580,"ee"],[580,620,"stk"],[620,830,"aa"],[830,920,"stk"]],
 2:[[80,150,"stk"],[150,320,"ee"],[1020,1110,"aa"],[1110,1220,"mbp"],[1220,1260,"mbp"],[1260,1370,"oo"],[1370,1480,"lr"],[1480,1520,"ih"],[1520,1570,"stk"],[1570,1750,"aa"],[1750,2080,"mbp"],[2080,2170,"stk"],[2170,2230,"ih"],[2230,2280,"mbp"],[2280,2410,"aa"],[2410,2440,"stk"],[2440,2500,"stk"],[2500,2630,"aa"],[2630,2660,"stk"],[2660,2710,"aa"],[2710,2750,"lr"],[2750,2790,"stk"],[2790,2820,"stk"]],
 3:[[410,440,"oh"],[440,490,"stk"],[490,530,"ee"],[530,610,"stk"],[610,690,"oh"],[690,770,"wq"],[770,820,"ee"],[820,850,"stk"],[850,910,"oh"],[910,960,"stk"],[960,1010,"ch"],[1010,1060,"ih"],[1060,1110,"stk"],[1110,1140,"stk"],[1140,1170,"stk"],[1170,1220,"aa"],[1220,1260,"fv"],[1260,1310,"mbp"],[1310,1410,"aa"],[1410,1440,"stk"],[1440,1530,"lr"],[1530,1580,"ee"],[1580,1650,"stk"]],
 4:[[20,260,"stk"],[260,520,"ih"],[520,620,"stk"]],
 5:[[200,260,"stk"],[260,320,"ee"],[320,400,"stk"],[400,680,"aa"],[680,840,"stk"],[1210,1290,"stk"],[1290,1380,"oh"],[1380,1410,"stk"],[1410,1450,"fv"],[1450,1520,"lr"],[1520,1600,"stk"],[1600,1790,"ih"],[1790,1830,"stk"],[1830,1920,"aa"],[1920,1960,"oo"],[1960,2000,"mbp"],[2000,2050,"lr"],[2050,2080,"ih"],[2080,2130,"stk"],[2130,2170,"aa"],[2170,2200,"oo"],[2200,2230,"lr"],[2230,2270,"mbp"],[2270,2390,"aa"],[2390,2420,"stk"],[2420,2480,"lr"],[2480,2590,"ee"],[2590,2650,"ih"],[2650,2720,"stk"],[2720,2780,"fv"],[2780,2890,"lr"],[2890,2990,"fv"],[2990,3050,"lr"],[3050,3160,"ee"],[3160,3240,"stk"],[3240,3370,"ih"],[3370,3400,"stk"],[3400,3430,"stk"]],
 6:[[10,1390,"stk"],[1390,1460,"wq"],[1460,1490,"aa"],[1490,1600,"stk"],[1600,1630,"aa"],[1630,1680,"oo"],[1680,1740,"th"],[1740,1790,"ih"],[1790,1840,"stk"],[1840,1900,"stk"],[1900,1960,"aa"],[1960,2060,"mbp"],[2060,2130,"stk"],[2130,2380,"oo"],[2380,2470,"ih"],[2470,4020,"stk"]],
 7:[[160,230,"stk"],[230,280,"aa"],[280,330,"mbp"],[330,360,"aa"],[360,390,"stk"],[390,420,"ih"],[420,450,"stk"],[450,480,"aa"],[480,520,"stk"],[520,550,"stk"],[550,610,"ch"],[610,650,"ih"],[650,690,"stk"],[690,720,"th"],[720,750,"aa"],[750,820,"mbp"],[820,1050,"aa"],[1050,1090,"stk"]],
 8:[[70,200,"wq"],[200,290,"ee"],[290,350,"stk"]],
 9:[[100,190,"stk"],[190,290,"ee"],[290,350,"fv"],[350,400,"stk"],[400,430,"aa"],[430,460,"mbp"],[460,510,"mbp"],[510,570,"aa"],[570,630,"stk"],[630,730,"ee"],[1010,1050,"stk"],[1050,1110,"oh"],[1110,1150,"mbp"],[1150,1180,"stk"],[1180,1210,"ih"],[1210,1260,"stk"],[1260,1310,"ee"],[1310,1360,"aa"],[1360,1400,"oo"]],
 10:[[100,200,"aa"],[200,230,"lr"],[230,260,"mbp"],[260,300,"ee"],[300,350,"mbp"],[350,520,"aa"],[520,580,"stk"]],
}
const expected=[0,1.20,2.86,1.68,.68,3.45,4.49,1.50,.57,1.68,.70]
const tracks=Object.fromEntries(Object.entries(gestures).map(([id,rows])=>[id,rows.map(([start,end,viseme]):VisemeTiming=>({start,end,viseme,weight:.76}))])) as Record<number,VisemeTiming[]>
const silent:VoiceLipSyncState={viseme:'rest',weight:0,energy:0}
export function auditionSignal(id:number,seconds:number,duration:number):VoiceLipSyncState{
 const cues=tracks[id]
 if(!cues||!Number.isFinite(duration)||Math.abs(expected[id]-duration)>.12||!Number.isFinite(seconds)||seconds<0||seconds>=duration)return silent
 const signal=getVisemeAtTime(cues,seconds*1000)
 return signal.weight===0?silent:{...signal,energy:signal.weight*.64}
}
