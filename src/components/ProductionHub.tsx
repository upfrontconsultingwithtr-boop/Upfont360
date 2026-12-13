'use client'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Studio from './Studio'
import EpisodeDirector from './EpisodeDirector'
import { makePilotDraft, type DirectorDraft } from '@/lib/episode-pilot-scene'
import { HUB_PAGES, TOPIC_LANES, type HubPageId } from '@/lib/production-hub'
import { EDITORIAL_PRINCIPLES, SCENE_BEATS, getSegmentBlueprint, makeTopicDraft } from '@/lib/editorial-show-bible'

const pageHref = (id: HubPageId) => id === 'home' ? '/' : `/?page=${id}`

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
  return <div className="hub-telemetry" aria-label="Production status"><span className="telemetry-live"><i /> PRIVATE MODE</span><span><strong>12</strong> TOPIC LANES</span><span><strong>06</strong> SCENE BEATS</span><span><strong>10/10</strong> LOCAL AUDIO</span><span className="telemetry-sync">SYNC <b>READY</b></span></div>
}

function PageFrame({ active, children, title, intro }: { active: HubPageId; children: React.ReactNode; title: string; intro: string }) {
  return <main className="hub-page"><HubNav active={active} /><HubTelemetry /><section className="hub-page-heading"><p className="hub-kicker">{HUB_PAGES.find(page => page.id === active)?.eyebrow} · PRIVATE PRODUCTION HUB</p><h1>{title}</h1><p>{intro}</p></section>{children}</main>
}

function HomePage() {
  return <main className="hub-page"><HubNav active="home" /><HubTelemetry /><section className="hub-hero"><div><p className="hub-kicker">THE SHOW CONTROL ROOM</p><h1>Where every conversation<br /><em>becomes a world.</em></h1><p className="hub-hero-copy">Create AI-generated episodes, record with your AI counterpart, build guest characters, and direct every beat from one cinematic production hub.</p><div className="hub-actions"><a className="hub-primary" href="/?page=dual-ai">Launch Dual AI Studio <span>→</span></a><a className="hub-secondary" href="/?page=director">Open Director Editor</a></div></div><div className="hub-orbit" aria-hidden="true"><div className="orbit-core">LIVE<br /><strong>ON AIR</strong></div><span className="orbit-chip chip-one">AI EPISODES</span><span className="orbit-chip chip-two">GUESTS</span><span className="orbit-chip chip-three">TOPICS</span></div></section><section className="hub-section"><div className="hub-section-head"><p className="hub-kicker">YOUR PRODUCTION LANES</p><h2>Pick the room you need.</h2></div><div className="hub-card-grid">{HUB_PAGES.slice(1).map((page, index) => <a className="hub-card" href={pageHref(page.id)} key={page.id}><span className="hub-card-index">0{index + 1}</span><h3>{page.label}</h3><p>{page.id === 'episodes' ? 'Your already-created AI shows, pilots, and saved takes.' : page.id === 'dual-ai' ? 'Both AI counterparts in the scene, synced to the script and audio.' : page.id === 'host-record' ? 'You or Reco perform while your AI counterpart stays in frame.' : page.id === 'guests' ? 'Bring in a guest photo, video, or voice and build a private character.' : page.id === 'director' ? 'Meticulous control over dialogue, camera, mood, pacing, and captions.' : 'Build the next segment from the topic desk.'}</p><span className="hub-card-arrow">↗</span></a>)}</div></section></main>
}

function EpisodesPage() {
  return <PageFrame active="episodes" title="AI Episodes" intro="Finished AI-generated shows and pilots featuring Tiff and Reco’s simulated performances."><section className="episode-library"><article className="episode-feature"><div className="episode-art"><span>AI</span><strong>01</strong></div><div className="episode-meta"><p className="hub-kicker">READY TO WATCH · PILOT</p><h2>Upfront 360° AI Episode Pilot</h2><p>A complete two-host rehearsal with authored dialogue, camera direction, emotions, captions, and private local audio.</p><div className="episode-tags"><span>TIFF</span><span>RECO</span><span>30 MIN MAX</span></div><a className="hub-primary" href="/?page=dual-ai">Open episode studio →</a></div></article><div className="empty-episode"><span>+</span><h3>Your next AI show lands here.</h3><p>Use Director Editor to write a topic-specific episode, then render voices privately and bring it into the studio.</p><a href="/?page=director">Create an episode →</a></div></section></PageFrame>
}

function DirectorPage() {
  const [draft, setDraft] = useState<DirectorDraft>(() => makePilotDraft())
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get('topic')
    if (topic) setDraft(makeTopicDraft(topic))
  }, [])
  return <PageFrame active="director" title="Director Editor" intro="Get meticulous: write the rundown, cast the line, choose the shot, shape the mood, and protect every take from stale audio."><div className="director-workspace"><EpisodeDirector initial={draft} onApply={value => { setDraft(value); setNotice('Draft applied. Open Dual AI Studio to rehearse the new rundown.') }} onClose={() => { window.location.href = '/?page=home' }} />{notice && <p className="hub-success" role="status">{notice}</p>}</div></PageFrame>
}

function GuestPage() {
  const [saved, setSaved] = useState(false)
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const data = new FormData(event.currentTarget); localStorage.setItem('upfront360.guest.draft', JSON.stringify({ name: data.get('name'), role: data.get('role'), consent: data.get('consent') === 'on', savedAt: Date.now() })); setSaved(true) }
  return <PageFrame active="guests" title="Guest Creator" intro="Guests are available from every production lane. Build a private guest character from the media and consent you provide, then send them into the Director Editor."><form className="guest-builder" onSubmit={submit}><div className="guest-form-copy"><p className="hub-kicker">PRIVATE GUEST INTAKE</p><h2>Build their on-screen counterpart.</h2><p>Start with a name, a role, and the media you have. The production path stays private until you choose to export or publish.</p><label>Guest name<input name="name" required placeholder="Guest name" /></label><label>Show role<input name="role" placeholder="Expert, friend, challenger…" /></label><label className="guest-check"><input name="consent" type="checkbox" required /> I have permission to use this guest’s provided media for this private production.</label><button className="hub-primary" type="submit">Save private guest profile →</button>{saved && <p className="hub-success" role="status">Guest profile saved in this browser. Next: open Director Editor.</p>}</div><div className="guest-dropzone"><div className="guest-icon">✦</div><h3>Add guest media</h3><p>Photo, prerecorded video, or voice sample. Files remain local until an approved tool is selected.</p><label className="file-button">Choose photo/video/audio<input type="file" accept="image/*,video/*,audio/*" multiple /></label><small>AI character creation · voice matching · scene sync</small></div></form></PageFrame>
}

function TopicPage() {
  const [selected, setSelected] = useState('keeping-it-real')
  const [briefReady, setBriefReady] = useState(false)
  const [sourceUrls, setSourceUrls] = useState(['', ''])
  const [editorialNote, setEditorialNote] = useState('')
  const current = TOPIC_LANES.find(topic => topic.id === selected) ?? TOPIC_LANES[0]
  const blueprint = getSegmentBlueprint(current.id)
  return <PageFrame active="topics" title="Topic Desk" intro="The editorial spine of the show: pick a lane, set the temperature, verify the facts, and send the segment to Director Editor."><div className="topic-layout"><aside className="topic-list">{TOPIC_LANES.map(topic => <button key={topic.id} className={selected === topic.id ? 'selected' : ''} onClick={() => { setSelected(topic.id); setBriefReady(false); setSourceUrls(['', '']); setEditorialNote('') }}><span className={`topic-dot ${topic.tone}`} />{topic.label}<span>→</span></button>)}</aside><section className="topic-detail"><p className="hub-kicker">SEGMENT LANE · {current.label.toUpperCase()}</p><h2>{current.label}</h2><p>{current.description}</p><div className="topic-brief"><span className="brief-status">{briefReady ? 'BRIEF READY' : 'SOURCE GATE OPEN'}</span><h3>{blueprint.angle}</h3><p><strong>Editorial tension:</strong> {blueprint.tension}</p><p><strong>Guardrail:</strong> {blueprint.guardrail}</p><div className="source-chips">{blueprint.sources.map(source => <span key={source}>{source}</span>)}</div><div className="source-entry"><label>Primary source URL<input type="url" placeholder="https://…" value={sourceUrls[0]} onChange={event => setSourceUrls([event.target.value, sourceUrls[1]])} /></label><label>Independent/context source<input type="url" placeholder="https://…" value={sourceUrls[1]} onChange={event => setSourceUrls([sourceUrls[0], event.target.value])} /></label><label>What would change our mind?<textarea rows={3} placeholder="Name the evidence that could revise this segment." value={editorialNote} onChange={event => setEditorialNote(event.target.value)} /></label></div><button className="hub-secondary" onClick={() => setBriefReady(sourceUrls.every(url => /^https?:\/\//i.test(url)) && editorialNote.trim().length > 10)}>{briefReady ? 'Research brief staged ✓' : 'Stage research brief'}</button>{!briefReady && <small className="source-gate-note">Attach two http(s) sources and a disconfirming-evidence note before this lane can be marked ready.</small>}</div><div className="scene-beats"><p className="hub-kicker">SCENE BLUEPRINT</p>{SCENE_BEATS.map((beat, index) => <article key={beat.id}><span>0{index + 1}</span><div><strong>{beat.label}</strong><p>{beat.purpose}</p></div></article>)}</div><div className="topic-tools"><article><span>01</span><strong>Evidence first</strong><p>Do not publish a consequential claim until the source packet is attached.</p></article><article><span>02</span><strong>Healthy debate</strong><p>Steelman the opposing view, then ask what would change your mind.</p></article><article><span>03</span><strong>Human close</strong><p>Leave viewers with agency, context, and a question—not panic.</p></article></div><a className="hub-primary" href={`/?page=director&topic=${current.id}`}>Open this lane in Director Editor →</a></section></div><section className="principles-strip"><p className="hub-kicker">SHOW BIBLE · NON-NEGOTIABLES</p><div>{EDITORIAL_PRINCIPLES.map(principle => <article key={principle.title}><strong>{principle.title}</strong><span>{principle.detail}</span></article>)}</div></section></PageFrame>
}

export default function ProductionHub({ page, initialScene }: { page: HubPageId; initialScene?: 'demo' | 'likeness-test' | 'episode-pilot' }) {
  if (page === 'dual-ai') return <Studio initialScene="episode-pilot" />
  if (page === 'host-record') return <Studio initialScene="likeness-test" />
  if (page === 'episodes') return <EpisodesPage />
  if (page === 'director') return <DirectorPage />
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
    setScene(requestedScene === 'likeness-test' || requestedScene === 'episode-pilot' ? requestedScene : undefined)
  }, [])
  if (scene) return <Studio initialScene={scene} />
  return <ProductionHub page={page} />
}
