type StageState='loading'|'ready'|'failed'
export type PreflightAction='import'|'enable'|'none'
export type PreflightResult={
  label:string
  detail:string
  tone:'ready'|'pending'|'attention'|'live'
  action:PreflightAction
  audio:string
}

export function episodePreflight(input:{
  stage:StageState
  capture:boolean|null
  pendingCamera:boolean
  preparing:boolean
  recording:boolean
  takeReady:boolean
  needed:number
  loaded:number
  live:number
  voiceOn:boolean
  microphone:boolean|null
  aiOnlyFallback?:boolean
  finalizing?:boolean
}):PreflightResult{
  const {needed,loaded,live}=input
  const audio=needed?loaded+'/'+needed+' local voice cues':live?'Live mic only':'No scripted cues'
  const state=(label:string,detail:string,tone:PreflightResult['tone'],action:PreflightAction='none'):PreflightResult=>({label,detail,tone,action,audio})
  if(input.finalizing)return state('Finishing the take','The browser is assembling the video and sound. Keep this tab open.','pending')
  if(input.recording)return state('Recording now','This take stays in this browser. Keep the studio open.','live')
  if(input.takeReady)return state('Take ready','Review, download, or keep this take before recording again.','ready')
  if(input.preparing)return state('Preparing the take','Checking the stage and local audio.','pending')
  if(input.stage==='failed')return state('Stage unavailable','The approved host artwork did not load. Reload before recording.','attention')
  if(input.capture===false)return state('Rehearsal only','This browser cannot record the stage. You can still rehearse.','attention')
  if(input.pendingCamera)return state('Camera request open','Finish or close the browser permission request.','pending')
  if(input.capture===null||input.stage==='loading')return state('Checking the stage','The studio is loading the recording canvas.','pending')
  if(live&&input.microphone===false)return state('Microphone unavailable','Choose an all-AI cast or use a browser with microphone support.','attention')
  if(needed&&loaded<needed&&input.aiOnlyFallback)return state('AI-only visual mode','Browser narration plays during rehearsal; import matching voices to include voice audio in the exported take.','ready')
  if(needed&&loaded<needed)return state('Add local voices',`Choose the complete local audio pack; ${needed-loaded} AI ${needed-loaded===1?'line still needs':'lines still need'} matching cues. Rehearsal voices are not exported.`,'attention','import')
  if(needed&&!input.voiceOn)return state('Local voices are off','Turn them on to include the loaded voices in this take.','attention','enable')
  if(live)return state('Ready for mic check','Microphone permission is requested only when you press Record.','ready')
  return state('Ready to record','The stage and local audio are ready. Nothing starts until you press Record.','ready')
}
