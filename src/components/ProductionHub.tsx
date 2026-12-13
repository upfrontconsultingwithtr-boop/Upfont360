'use client'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import GuestRoster from './GuestRoster'
const Studio=dynamic(()=>import('./Studio'))
const ProductionRoom=dynamic(()=>import('./ProductionRoom'))
import { HUB_PAGES, TOPIC_LANES, type HubPageId } from '@/lib/production-hub'
import { EDITORIAL_PRINCIPLES, SCENE_BEATS, getSegmentBlueprint } from '@/lib/editorial-show-bible'
import DigitalTwinLab from './DigitalTwinLab'

const pageHref = (id: HubPageId) => {
 if (id==='home') return '/'
 if (id==='episodes'||id==='live-avatar'||id==='director') return '/production/'+id
 if (id==='digital-twin') return '/?page=digital-twin'
 if (id==='host-record') return '/production/cohost'
 return '/?page='+id
}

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
      <a className="hub-guest-pill" href="/?page=guests">+ GUEST</a>
    </header>
  )
}

function HubTelemetry() {
  return <div className="hub-telemetry" aria-label="Production status"><span className="telemetry-live"><i /> PRIVATE MODE</span><span><strong>12</strong> TOPIC LANES</span><span><strong>06</strong> SCENE BEATS</span><span><strong>LOCAL</strong> MEDIA VAULT</span><span className="telemetry-sync">CLOUD SYNC <b>OFF</b></span></div>
}

function PageFrame({ active, children, title, intro }: { active: HubPageId; children: React.ReactNode; title: string; intro: string }) {
  return <main className="hub-page"><HubNav active={active} /><HubTelemetry /><section className="hub-page-heading"><p className="hub-kicker">{HUB_PAGES.find(page => page.id === active)?.eyebrow} · PRIVATE PRODUCTION HUB</p><h1>{title}</h1><p>{intro}</p></section>{children}</main>
}

function HomePage() {
  return (
    <main className="hub-page">
      <HubNav active="home" />
      <HubTelemetry />
      <section className="hub-hero hub-hero-hosts" aria-labelledby="home-hero-title">
        <div className="hub-hero-story">
          <p className="hub-kicker">TWO PERSPECTIVES · ONE CONVERSATION</p>
          <h1 id="home-hero-title">Tiff &amp; Reco.<br /><em>Real life. Real talk.</em></h1>
          <p className="hub-hero-copy">We bring a little boldness, a lot of heart, and two honest perspectives to the table. This is our creative control room for shaping scripts, recording, planning guest appearances, and directing every beat of a show.</p>
          <div className="hub-actions">
            <a className="hub-primary" href="/?page=dual-ai">Step into the studio <span>→</span></a>
            <a className="hub-secondary" href="#production-rooms">Explore the rooms</a>
          </div>
          <p className="hub-host-note">STEADY COURSE. STRONG SYSTEMS. <span>Always Tiff &amp; Reco.</span></p>
        </div>
        <figure className="hub-host-portrait">
          <div className="hub-host-image-wrap" role="img" aria-label="Tiff and Reco together in their signature dark jackets and teal studio look">
            <span className="hub-host-tile hub-host-reco" aria-hidden="true"><span className="hub-host-name">RECO</span></span>
            <span className="hub-host-tile hub-host-tiff" aria-hidden="true"><span className="hub-host-name">TIFF</span></span>
            <span className="hub-host-image-label">THE PEOPLE BEHIND THE PERSPECTIVES</span>
          </div>
          <figcaption>
            <span className="hub-host-tagline">REAL NEWS. REAL PERSPECTIVES. REAL PEOPLE.</span>
            <span className="hub-host-show">UPFRONT 360° <span aria-hidden="true">✦</span></span>
          </figcaption>
        </figure>
      </section>
      <section className="hub-section" id="production-rooms">
        <div className="hub-section-head">
          <p className="hub-kicker">YOUR PRODUCTION LANES</p>
          <h2>Pick the room you need.</h2>
        </div>
        <div className="hub-card-grid">{HUB_PAGES.slice(1).map((page, index) => <a className="hub-card" href={pageHref(page.id)} key={page.id}><span className="hub-card-index">0{index + 1}</span><h3>{page.label}</h3><p>{page.id === 'episodes' ? 'Private pilots, finished episode files, and saved takes.' : page.id === 'dual-ai' ? 'Stage both host performances from the script and approved local audio.' : page.id === 'host-record' ? 'You or Reco perform while your AI counterpart stays in frame.' : page.id === 'live-avatar' ? 'Read from the script while the on-set host portrait responds to your mic.' : page.id === 'guests' ? 'Plan guest appearances, track consent, and capture clips locally.' : page.id === 'director' ? 'Meticulous control over dialogue, camera, mood, pacing, and captions.' : page.id === 'digital-twin' ? 'Store, preview, download, and remove private media references locally.' : 'Verify sources, shape a scene, and send the outline to Director Editor.'}</p><span className="hub-card-arrow">↗</span></a>)}</div>
      </section>
    </main>
  )
}

function EpisodesPage() {
  return <PageFrame active="episodes" title="AI Episodes" intro="Private episode renders and review takes, including scripted Tiff & Reco pilot performances."><section className="episode-library"><article className="episode-feature"><div className="episode-art"><span>AI</span><strong>01</strong></div><div className="episode-meta"><p className="hub-kicker">READY TO WATCH · PILOT</p><h2>Upfront 360° AI Episode Pilot</h2><p>A complete two-host rehearsal with authored dialogue, camera direction, emotions, captions, and private local audio.</p><div className="episode-tags"><span>TIFF</span><span>RECO</span><span>30 MIN MAX</span></div><a className="hub-primary" href="/?page=dual-ai">Open episode studio →</a></div></article><div className="empty-episode"><span>+</span><h3>Your next AI show lands here.</h3><p>Use Director Editor to write a topic-specific episode, then render voices privately and bring it into the studio.</p><a href="/?page=director">Create an episode →</a></div></section></PageFrame>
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
