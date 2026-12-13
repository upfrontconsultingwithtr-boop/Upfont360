import type {PreflightResult} from '@/lib/episode-preflight'

const tones={ready:'studio-preflight-ready',pending:'studio-preflight-pending',attention:'studio-preflight-attention',live:'studio-preflight-live'}

export default function StudioPreflight({result,onAction}:{result:PreflightResult;onAction:()=>void}) {
  return <section aria-label="Studio readiness" className={`studio-preflight ${tones[result.tone]}`}>
    <span className="studio-preflight-name" aria-hidden="true">
      <svg width="20" height="18" viewBox="0 0 32 30" fill="none"><path d="M1 15h6l4-8 5 16 4-20 4 12h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      Preflight
    </span>
    <div className="studio-preflight-status" aria-live="polite" aria-atomic="true">
      <strong>{result.label}</strong><span>{result.detail}</span>
    </div>
    <span className="studio-preflight-audio">{result.audio}</span>
    {result.action!=='none'&&<button className="studio-preflight-action" type="button" onClick={onAction}>
      {result.action==='import'?'Import full voice pack':'Enable local voices'}
    </button>}
  </section>
}
