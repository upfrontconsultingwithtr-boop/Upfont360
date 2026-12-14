'use client'
import { useEffect, useState } from 'react'
import { DIRECTOR_STORAGE_KEY, readDirectorDraft } from '@/lib/episode-pilot-scene'
import dynamic from 'next/dynamic'
import GuestRoster from './GuestRoster'
const Studio=dynamic(()=>import('./Studio'))
const ProductionRoom=dynamic(()=>import('./ProductionRoom'))
import { HUB_PAGES, productionHref, TOPIC_LANES, type HubPageId } from '@/lib/production-hub'
import { EDITORIAL_PRINCIPLES, SCENE_BEATS, getSegmentBlueprint } from '@/lib/editorial-show-bible'
import DigitalTwinLab from './DigitalTwinLab'

const pageHref = productionHref

function HubNav({ active }: { active: HubPageId }) {
  return (
    <header className="hub-nav">
      <a className="hub-brand" href="/">
        <span className="hub-brand-mark">◉</span>
        <span>UPFRONT 360°</span>
        <small>WITH TIFF &amp; RECO</small>
      </a>
      <nav aria-label="Production pages" className="hub-links">
        {HUB_PAGES.slice(1).map(page => (
          <a key={page.id} className={active === page.id ? 'active' : ''} href={pageHref(page.id)}>{page.label}</a>
        ))}
      </nav>
      <a className="hub-guest-pill" href={pageHref('guests')}>+ GUEST</a>
    </header>
  )
}

function HubTelemetry() {
  return <div className="hub-telemetry" aria-label="Production status"><span className="telemetry-live"><i /> PRIVATE MODE</span><span className="telemetry-review"><i /> LIVE BUILD · SHARED REVIEW</span><span><strong>12</strong> TOPIC LANES</span><span><strong>06</strong> SCENE BEATS</span><span><strong>LOCAL</strong> MEDIA VAULT</span><span className="telemetry-sync">CLOUD SYNC <b>OFF</b></span></div>
}

function PageFrame({ active, children, title, intro }: { active: HubPageId; children: React.ReactNode; title: string; intro: string }) {
  return <main className="hub-page"><HubNav active={active} /><HubTelemetry /><section className="hub-page-heading"><p className="hub-kicker">{HUB_PAGES.find(page => page.id === active)?.eyebrow} · PRIVATE PRODUCTION HUB</p><h1>{title}</h1><p>{intro}</p></section>{children}</main>
}

function VoiceCheckPage() {
  const cues = [
    { speaker: 'TIFF', file: '/voice-check/cue-01.mp3', text: "Hey guys, it’s Tiffany.", note: 'Original voice audition · cue 01' },
    { speaker: 'RECO', file: '/voice-check/cue-02.mp3', text: "Hey, I’m pulling up to McDonald’s.", note: 'Original voice audition · cue 02' },
    { speaker: 'TIFF', file: '/voice-check/cue-03.mp3', text: "Okay, so we don’t just have batteries.", note: 'Original voice audition · cue 03' },
    { speaker: 'RECO', file: '/voice-check/cue-04.mp3', text: "Get up.", note: 'Original voice audition · cue 04' },
    { speaker: 'TIFF', file: '/voice-check/cue-05.mp3', text: "Hey guys, don’t forget you bring your battery in for free test.", note: 'Original voice audition · cue 05' },
    { speaker: 'RECO', file: '/voice-check/cue-06.mp3', text: "What you think I’m doing, man?", note: 'Original voice audition · cue 06' },
    { speaker: 'TIFF', file: '/voice-check/cue-07.mp3', text: "Come on in and check them out.", note: 'Original voice audition · cue 07' },
    { speaker: 'RECO', file: '/voice-check/cue-08.mp3', text: "Wake up.", note: 'Original voice audition · cue 08' },
    { speaker: 'TIFF', file: '/voice-check/cue-09.mp3', text: "Save some money. Hope to see you soon.", note: 'Original voice audition · cue 09' },
    { speaker: 'RECO', file: '/voice-check/cue-10.mp3', text: "I’ll be back.", note: 'Original voice audition · cue 10' },
  ]
  return <PageFrame active="voice-check" title="Voice Check" intro="Listen to the supplied original-voice audition clips before assigning a matched voice pack to a full episode.">
    <section className="voice-check-page" aria-label="Original voice audition">
      <div className="voice-check-callout">
        <span className="voice-check-pulse" aria-hidden="true"><i /></span>
        <div><strong>ORIGINAL VOICE AUDITION</strong><p>All ten supplied reference clips are live for listening—five from Tiff and five from Reco. This page keeps the source honest: these are audition excerpts, not a fabricated conversation or a mismatched pilot render.</p></div>
      </div>
      <div className="voice-check-grid">
        {cues.map(cue => <article className="voice-check-card" key={cue.speaker}>
          <div className="voice-check-card-head"><span className="voice-check-speaker">{cue.speaker}</span><small>{cue.note}</small></div>
          <p className="voice-check-transcript">“{cue.text}”</p>
          <audio controls preload="metadata" src={cue.file} aria-label={cue.speaker + ' original voice audition'} />
        </article>)}
      </div>
      <p className="voice-check-footnote">This is the complete 10/10 reference pack: five Tiff cues and five Reco cues. Next step is matching reviewed clips to a rehearsal dialogue, not pretending these excerpts are one conversation. Nothing here claims the voices are synthetic or that these clips are one recorded exchange.</p>
    </section>
  </PageFrame>
}

type Lane = 'all' | 'prepare' | 'record' | 'review'
const homeRooms = {
  'dual-ai': { lane:'record', label:'Soundstage', copy:'Stage a two-host show from your script and assigned voices.', words:'rehearse camera' },
  'host-record': { lane:'record', label:'Co-host booth', copy:'Record on set while your co-host’s AI counterpart responds.', words:'cohost solo partner mic' },
  'live-avatar': { lane:'record', label:'Performance', copy:'Read to the mic and preview your host portrait’s response.', words:'voice microphone' },
  'director': { lane:'prepare', label:'Rundown', copy:'Write dialogue and set the shots, pacing, and reactions.', words:'script camera scenes captions' },
  'guests': { lane:'prepare', label:'Backstage', copy:'Plan guest appearances, record clips, and track permission.', words:'green room consent' },
  'topics': { lane:'prepare', label:'Editorial', copy:'Save source notes and bring your next story into Director.', words:'reporting news research' },
  'episodes': { lane:'review', label:'Episode vault', copy:'Open your saved takes, trim a cut, and export it.', words:'edit bay rough cut video download' },
  'digital-twin': { lane:'review', label:'Cast lab', copy:'Review cast profiles and manage private reference media.', words:'host likeness assets voice' },
  'voice-check': { lane:'review', label:'Voice check', copy:'Listen to approved original-voice audition clips before matching a full episode.', words:'audio voice listen cues' },
} as const
const phaseLabels: Record<Lane, string> = { all:'All rooms', prepare:'Plan', record:'Record', review:'Review' }
function RoomFinder(){
  const [phase,setPhase]=useState<Lane>('all')
  const [query,setQuery]=useState('')
  const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const pages=HUB_PAGES.filter((p):p is typeof p & { id:keyof typeof homeRooms }=>p.id!=='home')
  const shown=pages.filter(page=>{
    const room=homeRooms[page.id]
    const text=[page.label,room.label,room.copy,room.words].join(' ').toLowerCase()
    return (phase==='all'||phase===room.lane)&&tokens.every(t=>text.includes(t))
  })
  return <section className="hub-section hub-roomfinder" id="production-rooms" aria-labelledby="roomfinder-title">
    <div className="hub-roomfinder-head">
     <div className="hub-section-head"><p className="hub-kicker">THE PRODUCTION FLOOR</p><h2 id="roomfinder-title">Find your room.</h2></div>
     <label className="hub-roomfinder-search"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="5.75"/><path d="m15 15 5 5"/></svg><span className="sr-only">Find a studio room</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by room or task" autoComplete="off"/></label>
    </div>
    <div className="hub-roomfinder-toolbar">
     <div role="group" aria-label="Production phase" className="hub-roomfinder-phases">{(Object.keys(phaseLabels) as Lane[]).map(id=><button type="button" key={id} aria-pressed={phase===id} onClick={()=>setPhase(id)}>{phaseLabels[id]}</button>)}</div>
     <p role="status">{shown.length} of {pages.length} rooms</p>
    </div>
    {shown.length?<nav className="hub-card-grid" aria-label="Production room directory">{shown.map((page)=>{
       const room=homeRooms[page.id]
       return <a className="hub-card hub-roomfinder-card" data-phase={room.lane} href={pageHref(page.id)} key={page.id}><span className="hub-roomfinder-dept"><i aria-hidden="true"/>{room.label}</span><h3>{page.label}</h3><p>{room.copy}</p><span className="hub-card-arrow" aria-hidden="true">↗</span></a>
    })}</nav>:<div className="hub-roomfinder-empty"><strong>No matching rooms.</strong><button type="button" className="hub-secondary" onClick={()=>{setPhase('all');setQuery('')}}>Reset room search</button></div>}
  </section>
}

function HomePage() {
  const [restoredArt,setRestoredArt]=useState(true)
  const [draft,setDraft]=useState<string|null>(null)
  useEffect(()=>{
    const refresh=()=>{try {
      const raw=localStorage.getItem(DIRECTOR_STORAGE_KEY)
      setDraft(raw?readDirectorDraft(JSON.parse(raw)).title:null)
    }catch{setDraft(null)}}
    refresh()
    window.addEventListener('storage',refresh)
    window.addEventListener('pageshow',refresh)
    return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('pageshow',refresh)}
  },[])
  return (
    <main className="hub-page">
      <HubNav active="home" />
      <HubTelemetry />
      <section className="hub-hero hub-hero-hosts" aria-labelledby="home-hero-title">
        <div className="hub-hero-signal" aria-label="Upfront 360 show format">
          <span className="hub-signal-live"><i aria-hidden="true" /> LIVE DESK</span>
          <span>NEWSROOM × PODCAST</span>
          <span>PRIVATE REHEARSAL · EP. 01</span>
          <span className="hub-signal-code">UPF / 360</span>
        </div>
        <div className="hub-hero-story">
          <p className="hub-kicker">TWO PERSPECTIVES · ONE CONVERSATION</p>
          <h1 id="home-hero-title">Tiff &amp; Reco.<br /><em>Real life. Real talk.</em></h1>
          <p className="hub-hero-copy">We bring a little boldness, a lot of heart, and two honest perspectives to the table. This is our creative control room for shaping scripts, recording, planning guest appearances, and directing every beat of a show.</p>
          <div className="hub-actions">
            <a className="hub-primary" href={pageHref('dual-ai')}>Step into the studio <span>→</span></a>
            <a className="hub-secondary" href="#production-rooms">Explore the rooms</a>
          </div>
          {draft&&<a className="hub-roomfinder-resume" href={pageHref('director')}><small>CONTINUE DRAFT</small><span>{draft}</span><b aria-hidden="true">↗</b></a>}
          <p className="hub-host-note">STEADY COURSE. STRONG SYSTEMS. <span>Always Tiff &amp; Reco.</span></p>
        </div>
        <figure className="hub-host-portrait">
          {restoredArt?<div className="hub-restored-hero">
            <img src="/upfront-illustrated-home.webp" alt="Illustrated Tiff and Reco seated together in the teal-and-gold Upfront 360° studio" fetchPriority="high" width="1672" height="941" onError={()=>setRestoredArt(false)}/>
          </div>:<div className="hub-host-image-wrap" role="img" aria-label="Tiff and Reco together in their signature dark jackets and teal studio look">
            <span className="hub-host-tile hub-host-reco" aria-hidden="true"><span className="hub-host-name">RECO</span></span>
            <span className="hub-host-tile hub-host-tiff" aria-hidden="true"><span className="hub-host-name">TIFF</span></span>
          </div>}
          <figcaption>
            <span className="hub-host-tagline">REAL NEWS. REAL PERSPECTIVES. REAL PEOPLE.</span>
            <span className="hub-host-show">UPFRONT 360° <span aria-hidden="true">✦</span></span>
          </figcaption>
        </figure>
      </section>
      <RoomFinder />
    </main>
  )
}

function EpisodesPage() {
  return <PageFrame active="episodes" title="AI Episodes" intro="Private episode renders and review takes, including scripted Tiff & Reco pilot performances."><section className="episode-library"><article className="episode-feature"><div className="episode-art"><span>AI</span><strong>01</strong></div><div className="episode-meta"><p className="hub-kicker">READY TO WATCH · PILOT</p><h2>Upfront 360° AI Episode Pilot</h2><p>A complete two-host rehearsal with authored dialogue, camera direction, emotions, captions, and private local audio.</p><div className="episode-tags"><span>TIFF</span><span>RECO</span><span>30 MIN MAX</span></div><a className="hub-primary" href={pageHref('dual-ai')}>Open episode studio →</a></div></article><div className="empty-episode"><span>+</span><h3>Your next AI show lands here.</h3><p>Use Director Editor to write a topic-specific episode, then render voices privately and bring it into the studio.</p><a href={pageHref('director')}>Create an episode →</a></div></section></PageFrame>
}

function GuestPage() {
  return <PageFrame active="guests" title="Guest Green Room" intro="Plan a guest appearance and track recording consent across the production rooms. Remote guest calls and guest avatars are not connected yet."><div className="mx-auto max-w-4xl p-4"><GuestRoster/></div></PageFrame>
}

function TopicPage() {
  const [selected, setSelected] = useState('keeping-it-real')
  const [briefReady, setBriefReady] = useState(false)
  const [sourceUrls, setSourceUrls] = useState(['', ''])
  const [editorialNote, setEditorialNote] = useState('')
  const current = TOPIC_LANES.find(topic => topic.id === selected) ?? TOPIC_LANES[0]
  const blueprint = getSegmentBlueprint(current.id)
  return <PageFrame active="topics" title="Topic Desk" intro="The editorial spine of the show: pick a lane, set the temperature, verify the facts, and send the segment to Director Editor."><div className="topic-layout"><aside className="topic-list">{TOPIC_LANES.map(topic => <button key={topic.id} className={selected === topic.id ? 'selected' : ''} onClick={() => { setSelected(topic.id); setBriefReady(false); setSourceUrls(['', '']); setEditorialNote('') }}><span className={`topic-dot ${topic.tone}`} />{topic.label}<span>→</span></button>)}</aside><section className="topic-detail"><p className="hub-kicker">SEGMENT LANE · {current.label.toUpperCase()}</p><h2>{current.label}</h2><p>{current.description}</p><div className="topic-brief"><span className="brief-status">{briefReady ? 'BRIEF READY' : 'SOURCE GATE OPEN'}</span><h3>{blueprint.angle}</h3><p><strong>Editorial tension:</strong> {blueprint.tension}</p><p><strong>Guardrail:</strong> {blueprint.guardrail}</p><div className="source-chips">{blueprint.sources.map(source => <span key={source}>{source}</span>)}</div><div className="source-entry"><label>Primary source URL<input type="url" placeholder="https://…" value={sourceUrls[0]} onChange={event => {setSourceUrls([event.target.value, sourceUrls[1]]);setBriefReady(false)}} /></label><label>Independent/context source<input type="url" placeholder="https://…" value={sourceUrls[1]} onChange={event => {setSourceUrls([sourceUrls[0], event.target.value]);setBriefReady(false)}} /></label><label>What would change our mind?<textarea rows={3} placeholder="Name the evidence that could revise this segment." value={editorialNote} onChange={event => {setEditorialNote(event.target.value);setBriefReady(false)}} /></label></div><button className="hub-secondary" onClick={() => {
    try{
      const links=sourceUrls.map(value=>new URL(value))
      if(links.some(url=>!['https:','http:'].includes(url.protocol)||url.username||url.password)||editorialNote.trim().length<=10) return
      localStorage.setItem('upfront360.topic-brief.'+current.id,JSON.stringify({links:links.map(url=>url.href),note:editorialNote.trim().slice(0,1000)}))
      setBriefReady(true)
    }catch{setBriefReady(false)}
  }}>{briefReady ? 'Research brief staged ✓' : 'Stage research brief'}</button>{!briefReady && <small className="source-gate-note">Attach two http(s) sources and a disconfirming-evidence note before this lane can be marked ready.</small>}</div><div className="scene-beats"><p className="hub-kicker">SCENE BLUEPRINT</p>{SCENE_BEATS.map((beat, index) => <article key={beat.id}><span>0{index + 1}</span><div><strong>{beat.label}</strong><p>{beat.purpose}</p></div></article>)}</div><div className="topic-tools"><article><span>01</span><strong>Evidence first</strong><p>Do not publish a consequential claim until the source packet is attached.</p></article><article><span>02</span><strong>Healthy debate</strong><p>Steelman the opposing view, then ask what would change your mind.</p></article><article><span>03</span><strong>Human close</strong><p>Leave viewers with agency, context, and a question—not panic.</p></article></div><a className="hub-primary" href={`/production/director?topic=${current.id}`}>Open this lane in Director Editor →</a></section></div><section className="principles-strip"><p className="hub-kicker">SHOW BIBLE · NON-NEGOTIABLES</p><div>{EDITORIAL_PRINCIPLES.map(principle => <article key={principle.title}><strong>{principle.title}</strong><span>{principle.detail}</span></article>)}</div></section></PageFrame>
}

export default function ProductionHub({ page }: { page: HubPageId }) {
  if (page === 'dual-ai') return <Studio initialScene="episode-pilot" />
  if (page === 'host-record') return <ProductionRoom room="cohost" />
  if (page === 'live-avatar') return <ProductionRoom room="live-avatar" />
  if (page === 'episodes') return <ProductionRoom room="episodes" />
  if (page === 'director') return <ProductionRoom room="director" />
  if (page === 'voice-check') return <VoiceCheckPage />
  if (page === 'digital-twin') return <PageFrame active="digital-twin" title="Digital Twin Lab" intro="Manage the private performance engine that powers Tiff, Reco, shared chemistry, and authorized guest counterparts."><DigitalTwinLab /></PageFrame>
  if (page === 'guests') return <GuestPage />
  if (page === 'topics') return <TopicPage />
  return <HomePage />
}

export function HubRouter() {
  const [page, setPage] = useState<HubPageId>('home')
  const [scene, setScene] = useState<'demo' | 'likeness-test' | 'episode-pilot' | undefined>(undefined)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requested = params.get('page') as HubPageId | null
    const requestedScene = params.get('scene')
    setPage(HUB_PAGES.some(item => item.id === requested) ? requested! : requestedScene ? 'dual-ai' : 'home')
    setScene(requestedScene === 'likeness-test' || requestedScene === 'episode-pilot' || requestedScene==='demo' ? requestedScene : undefined)
  }, [])
  if (scene) return <Studio initialScene={scene} />
  return <ProductionHub page={page} />
}
