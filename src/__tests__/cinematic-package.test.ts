import {makePilotDraft,createEpisodePilotScene} from '../lib/episode-pilot-scene'
import {withLiveCountIn} from '../lib/episode-cast'
import {OPEN_MS,CLOSE_MS,readCinematicPackage,withCinematicHandles,getCinematicFrame,castDisclosure} from '../lib/cinematic-package'
const manifest=createEpisodePilotScene(makePilotDraft())
const enabled=readCinematicPackage({enabled:true})

test('the cinematic slate reserves time before line one and after the last line',()=>{
 const planned=withCinematicHandles(manifest,enabled)
 const lead=OPEN_MS+250-manifest.turns[0].startTime
 expect(planned.turns[0].startTime).toBe(OPEN_MS+250)
 expect(planned.totalDuration).toBe(manifest.totalDuration+lead+CLOSE_MS)
 expect(planned.turns.at(-1)?.duration).toBe(manifest.turns.at(-1)?.duration)
 expect(getCinematicFrame(planned,enabled,'ai-duo',250,true)?.phase).toBe('opening')
 expect(getCinematicFrame(planned,enabled,'ai-duo',OPEN_MS+300,true)?.host).toBe('tiff')
 expect(getCinematicFrame(planned,enabled,'ai-duo',planned.totalDuration-500,true)?.phase).toBe('closing')
})
test('the slate does not shorten the live host count-in or modify recordings when opted out',()=>{
 const live=withLiveCountIn(manifest,'tiff-live')
 expect(withCinematicHandles(live,enabled).turns[0].startTime).toBe(live.turns[0].startTime)
 expect(withCinematicHandles(manifest,readCinematicPackage({enabled:false}))).toBe(manifest)
 expect(withCinematicHandles(manifest,{...enabled,opening:false,closing:false}).totalDuration).toBe(manifest.totalDuration)
})
test('an invalid preset and a loose subtitle are normalized',()=>{
 const look=readCinematicPackage({enabled:true,preset:'oops',strap:'  hello   tiff  '})
 expect(look).toMatchObject({preset:'drama-cut',strap:'hello tiff'})
 expect(castDisclosure('reco-live')).toBe('AI TIFF / LIVE RECO')
 expect(castDisclosure('live-duo')).toBe('LIVE HOSTS')
})
