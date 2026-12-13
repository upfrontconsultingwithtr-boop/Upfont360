import type {CharacterState, Viseme} from './types'
import type {VoiceLipSyncState} from './voice-lip-sync'

export type PerformanceHost='tiff'|'reco'
export type HostPose={ x:number;y:number;roll:number;blink:number;mouth:number;viseme:Viseme;energy:number }
export const REST_POSE:HostPose={x:0,y:0,roll:0,blink:0,mouth:0,viseme:'rest',energy:0}
// Stage direction based on the producers' speaking/listening examples.
// These are small adjustments to the approved animation, not measurements
// of the hosts and not assumptions about their personalities.
const PORTRAIT_DIRECTION={
  tiff:{speakingLift:.95,listenerDip:1.18,jaw:1.00,shoulderBreath:.86},
  reco:{speakingLift:.58,listenerDip:1.72,jaw:.84,shoulderBreath:.69},
} as const
const clip=(value:number,min:number,max:number)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):0
const cycle=(time:number,period:number)=>((time%period)+period)%period
function pulse(time:number,center:number,width:number){
 const distance=Math.abs(time-center)/width
 return distance<1?(1-distance*distance)**2:0
}

/** Bounded screen-space motion: give the painted shoulders weight instead of
 * floating the entire portrait. Blinks run on different, uneven rhythms. */
export function performanceTarget(host:PerformanceHost,elapsed:number,character:CharacterState|undefined,speech:VoiceLipSyncState|undefined,listening:boolean):HostPose{
 const now=Number.isFinite(elapsed)?Math.max(0,elapsed):0
 const tiff=host==='tiff', phase=tiff?0:1.45
 const direction=PORTRAIT_DIRECTION[host]
 const time=now/1000
 const blinkTime=cycle(now+(tiff?0:1980),11800)
 const blink=Math.max(pulse(blinkTime,1660,90),pulse(blinkTime,5080,105),pulse(blinkTime,9520,91),pulse(blinkTime,9800,69)*.78)
 const energy=clip(speech?.energy??0,0,1)
 const actuallySpeaking=!!speech&&energy>.05&&speech.viseme!=='rest'
 const silentBreath=Math.sin(time*1.63+phase)
 const talk=actuallySpeaking?clip((energy-.05)*2.6,0,1):0
 const nod=listening?pulse(cycle(now+(tiff?450:1120),3850),2450,305):0
 const headNod=clip(character?.headNod??0,-1,1)
 const headTilt=clip(character?.headTilt??0,-1,1)
 const authored=character?.isSpeaking&&character.viseme!=='rest'?character.viseme:null
 return {
  x:(tiff?1:-1)*(.48*Math.cos(time*1.17+phase)+(listening?.5:0)),
  y:direction.shoulderBreath*silentBreath+direction.listenerDip*nod+.9*headNod-direction.speakingLift*talk,
  roll:.0066*Math.sin(time*.86+phase)+.0046*headTilt+(tiff?-1:1)*.0035*nod,
  blink,
  mouth:actuallySpeaking?clip(((speech?.weight??0)*.7+talk*.3)*direction.jaw,0,1):0,
  viseme:actuallySpeaking?(authored??speech!.viseme):'rest',
  energy:actuallySpeaking?energy:0,
 }
}

export function smoothPerformance(previous:HostPose,next:HostPose,dtMs:number):HostPose{
 const dt=clip(dtMs,0,100)
 const body=1-Math.exp(-dt/135)
 const jaw=1-Math.exp(-dt/(next.mouth>previous.mouth?42:88))
 const settle=(a:number,b:number,amount:number)=>a+(b-a)*amount
 const mouth=settle(previous.mouth,next.mouth,jaw)
 return {x:settle(previous.x,next.x,body),y:settle(previous.y,next.y,body),roll:settle(previous.roll,next.roll,body),
  blink:next.blink,mouth,viseme:next.viseme==='rest'&&mouth>.07?previous.viseme:next.viseme,
  energy:settle(previous.energy,next.energy,jaw),
 }
}
