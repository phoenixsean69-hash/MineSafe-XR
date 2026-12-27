import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ACTION_NAMES, type TrainingSession } from './types'
import { duration } from './model'
import type { ReplayTrack } from './replayAnalysis'
import { summarizeTrack, cursorAt } from './workbenchMath'
import { Button } from './ui'
import { Maximize2, Minimize2, X, ArrowLeftRight, GripVertical, PanelLeft, PanelRight, PanelBottom } from 'lucide-react'
import { DockSplitter } from './DockSplitter'
import { clampSplit, moveDock, type DockLayout, type DockSlot, type DockTarget } from './dockingLayout'

type PanelKind = 'events' | 'response' | 'movement' | 'summary' | 'properties' | 'none'
type Layout = DockLayout<PanelKind>
const labels:Record<PanelKind,string> = {events:'Incident chronology',response:'Expected response',movement:'Movement analysis',summary:'Summary',properties:'Section properties',none:'Closed'}
const defaults:Layout = {side:'events',bottom:'movement',width:29,height:27,edge:'right'}
const key='minesafe.debrief.workbench.v1'
function loadLayout(hasMovement:boolean,hasRecord:boolean):Layout {
  try { const v=JSON.parse(localStorage.getItem(hasRecord?key:key+'.inspection')??'null'); if(v&&Object.keys(labels).includes(v.side)&&Object.keys(labels).includes(v.bottom)&&Number.isFinite(v.width)&&Number.isFinite(v.height)) return {side:v.side,bottom:v.bottom,width:clampSplit('vertical',v.width),height:clampSplit('horizontal',v.height),edge:v.edge==='left'?'left':'right'} } catch { /* storage optional */ }
  return !hasRecord?{...defaults,side:'properties',bottom:'summary'}:hasMovement?defaults:{...defaults,bottom:'response'}
}
function timeLabel(ms:number){return ms<0?'Baseline':duration(ms)}
export function DebriefWorkbench({session,track,time,units,onInspect,selector,inspectorOpen,onToggleInspector,renderPlan,properties,sectionSummary}:{session:TrainingSession|null; properties?:ReactNode; sectionSummary?:ReactNode;track?:ReplayTrack;time:number;units:'m'|'scene';onInspect:(ms:number)=>void;selector:ReactNode;inspectorOpen:boolean;onToggleInspector:()=>void;renderPlan:(toolbarHost:HTMLDivElement|null)=>ReactNode}) {
  const [initialLayout]=useState(()=>loadLayout(track?.available===true,session!==null))
  const defaultBottom:PanelKind=!session?'summary':track?.available?'movement':'response'
  const lastBottom=useRef<PanelKind>(initialLayout.bottom==='none'?defaultBottom:initialLayout.bottom)
  const [layout,setLayout]=useState<Layout>(()=>({...initialLayout,bottom:'none'}))
  const [focus,setFocus]=useState<'plan'|'side'|'bottom'|null>(null)
  const [filter,setFilter]=useState('all')
  const [graph,setGraph]=useState<'speed'|'distance'>('speed')
  const [toolbarHost,setToolbarHost]=useState<HTMLDivElement|null>(null)
  const gridRef=useRef<HTMLDivElement>(null)
  const [dragged,setDragged]=useState<DockSlot|null>(null)
  const [over,setOver]=useState<DockTarget|null>(null)
  const endDrag=()=>{setDragged(null);setOver(null)}
  const dockTo=(from:DockSlot,target:DockTarget)=>{setFocus(null);setLayout(l=>moveDock(l,from,target));endDrag()}
  useEffect(()=>{if(!dragged)return;const cancel=(e:KeyboardEvent)=>{if(e.key==='Escape')endDrag()};window.addEventListener('keydown',cancel);return()=>window.removeEventListener('keydown',cancel)},[dragged])
  useEffect(()=>{
    if(layout.bottom!=='none')lastBottom.current=layout.bottom
    try{localStorage.setItem(session?key:key+'.inspection',JSON.stringify({...layout,bottom:lastBottom.current}))}catch{/* storage optional */}
  },[layout,session!==null])
  const elapsed=session?.elapsedMs??0
  const whole=useMemo(()=>summarizeTrack(track,elapsed),[track,elapsed])
  const now=useMemo(()=>summarizeTrack(track,time),[track,time])
  const unit=units==='m'?'m':'su'
  const selectedEvent=[...(session?.events??[])].reverse().find(e=>e.atMs<=time)?.id
  const visibleEvents=(session?.events??[]).filter(e=>filter==='all'||e.kind===filter)
  const setSlot=(slot:'side'|'bottom',kind:PanelKind)=>{setFocus(null);setLayout(l=>({...l,[slot]:kind}))}
  const swap=()=>{setFocus(null);setLayout(l=>({...l,side:l.bottom,bottom:l.side}))}
  const toggleBottom=()=>{
    endDrag();setFocus(null)
    setLayout(l=>({...l,bottom:focus==='plan'&&l.bottom!=='none'?l.bottom:l.bottom==='none'?(lastBottom.current==='none'?defaultBottom:lastBottom.current):'none'}))
  }
  const controls=<div className="mxr-wb-tools">{selector}<span className="debrief-replay-time">{session?timeLabel(time):'No record'}</span><div className="mxr-toolbar-spacer"/><div className="mxr-plan-tool-host" ref={setToolbarHost} hidden={focus!==null&&focus!=='plan'}/><button type="button" title={focus==='plan'?'Restore workspace':'Maximize plan'} aria-label={focus==='plan'?'Restore workspace':'Maximize plan'} aria-pressed={focus==='plan'} onClick={()=>setFocus(f=>f==='plan'?null:'plan')}>{focus==='plan'?<Minimize2 size={15}/>:<Maximize2 size={15}/>}</button><Button tone="tool" icon="tune" title={inspectorOpen?'Hide review panel':'Show review panel'} aria-label={inspectorOpen?'Hide review panel':'Show review panel'} aria-expanded={inspectorOpen} aria-controls={session?'review-inspector':undefined} disabled={!session} onClick={onToggleInspector}/></div>
  function content(kind:PanelKind){
    if(kind==='none')return null
    if(kind==='properties')return properties??<p className="mxr-wb-note">Section geometry unavailable.</p>
    if(!session){
      if(kind==='summary')return sectionSummary??<p className="mxr-wb-note">Section geometry unavailable.</p>
      return <div className="mxr-wb-empty"><strong>No recorded simulation</strong><p>This saved section is available for geometry inspection. Recorded {kind==='movement'?'movement':kind==='response'?'response decisions':'events'} require a drill recorded against this section.</p></div>
    }
    if(kind==='events') return <><div className="mxr-wb-subbar"><span>{visibleEvents.length} recorded events</span><select aria-label="Chronology event filter" value={filter} onChange={e=>setFilter(e.target.value)}>{['all','phase','decision','movement','control','observation'].map(k=><option key={k} value={k}>{k==='all'?'All events':k}</option>)}</select></div><div className="mxr-wb-event-list">{visibleEvents.map(e=><button type="button" key={e.id} aria-current={selectedEvent===e.id?'step':undefined} onClick={()=>onInspect(e.atMs)}><time>{timeLabel(e.atMs)}</time><span><strong>{e.title}</strong><small>{e.detail}</small><small>{e.actor}</small></span></button>)}{!visibleEvents.length&&<p>No recorded events match this filter.</p>}</div></>
    if(kind==='response') return <><p className="mxr-wb-note">Configured required actions and recorded decision times. A missing entry is not proof of failure.</p><dl className="mxr-wb-values">{session.scenario.requiredActions.map(a=><div key={a}><dt>{ACTION_NAMES[a]}</dt><dd>{session.decisions[a]===null?'Not recorded':timeLabel(session.decisions[a]!)}</dd></div>)}</dl><div className="mxr-wb-detail"><strong>Scenario objectives</strong><p>{session.scenario.objectives||'No objectives recorded.'}</p></div></>
    if(kind==='summary') return <><dl className="mxr-wb-values"><div><dt>Outcome</dt><dd>{session.outcome}</dd></div><div><dt>Active time</dt><dd>{duration(session.elapsedMs)}</dd></div><div><dt>Withdrawn-route attempts</dt><dd>{session.mistakes}</dd></div><div><dt>Movement evidence</dt><dd>{track?.available?'Reconstructed':'Unavailable'}</dd></div><div><dt>Travel to cursor</dt><dd>{now?now.distance.toFixed(2)+' '+unit:'Unavailable'}</dd></div><div><dt>Stationary to cursor</dt><dd>{now?(now.stationary/1000).toFixed(2)+' s':'Unavailable'}</dd></div><div><dt>Layout evidence</dt><dd>{session.layoutSnapshot?'Recorded snapshot':'Reconstructed / no snapshot'}</dd></div></dl><p className="mxr-wb-note">{units==='m'?'Model dimensions; not independently surveyed.':'Scene units; not survey measurements.'}</p></>
    if(kind==='movement') {
      if(!whole||!now||!track?.available)return <div className="mxr-wb-empty"><strong>Movement history unavailable</strong><p>{track?.reason||'No valid movement reconstruction.'}</p><span>No speed or distance graph can be calculated for this record.</span></div>
      const total=Math.max(1,session.elapsedMs),max=Math.max(1e-9,graph==='speed'?whole.peakSpeed:whole.distance),x=(ms:number)=>55+Math.max(0,Math.min(total,ms))/total*545,y=(v:number)=>108-v/max*91
      let accumulated=0
      return <><div className="mxr-wb-subbar"><span>{graph==='speed'?unit+'/s':unit} · horizontal reconstructed movement</span><select aria-label="Movement graph" value={graph} onChange={e=>setGraph(e.target.value as 'speed'|'distance')}><option value="speed">Speed</option><option value="distance">Distance</option></select></div><div className="mxr-wb-chart"><svg viewBox="0 0 620 135" role="img" aria-label={'Reconstructed '+graph+' against active time'} preserveAspectRatio="xMidYMid meet">{[0,.25,.5,.75,1].map(f=><g key={f}><path d={'M55 '+y(max*f)+'H600'} stroke="#3d4951" strokeWidth=".7"/><text x="48" y={y(max*f)+3} textAnchor="end">{(max*f).toFixed(2)}</text></g>)}<path d="M55 17V108H600" fill="none" stroke="#899ba6"/>{track.spans.map((s,i)=>{const d=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),v=d*1000/(s.end-s.start),a=accumulated;accumulated+=d;return <path key={i} d={'M'+x(s.start)+' '+y(graph==='speed'?v:a)+'L'+x(s.end)+' '+y(graph==='speed'?v:accumulated)} stroke="#9bbfda" strokeWidth="1.6" fill="none"/>})}<path d={'M'+x(time)+' 17V108'} stroke="#e6b36b" strokeWidth="1.4"/>{[0,.25,.5,.75,1].map(f=><text key={f} x={x(total*f)} y="125" textAnchor="middle">{(total*f/1000).toFixed(1)}s</text>)}</svg></div><div className="mxr-wb-subbar"><span>Travel {now.distance.toFixed(2)} {unit} · Stationary {(now.stationary/1000).toFixed(1)} s</span><input aria-label="Inspect graph time" type="range" min={0} max={session.elapsedMs} value={cursorAt(time,session.elapsedMs)} onChange={e=>onInspect(Number(e.target.value))}/></div></>
    }
    return null
  }
  const sideOpen=layout.side!=='none',bottomOpen=layout.bottom!=='none'
  const columns=focus||!sideOpen?'minmax(0,1fr)':layout.edge==='left'?
    layout.width+'% 6px minmax(0,1fr)':'minmax(0,1fr) 6px '+layout.width+'%'
  const rows=focus||!bottomOpen?'minmax(0,1fr)':'minmax(0,1fr) 6px '+layout.height+'%'
  const readDrag=(e:{dataTransfer:DataTransfer})=>{const from=e.dataTransfer.getData('application/x-mxr-dock');return from==='side'||from==='bottom'?from:null}
  const dock=(slot:DockSlot)=><section className={'mxr-wb-dock mxr-wb-'+slot} hidden={layout[slot]==='none'||(focus!==null&&focus!==slot)} id={slot==='bottom'?'mxr-debrief-bottom-dock':undefined} aria-label={labels[layout[slot]]}
    onDragOver={e=>{if(!focus&&dragged&&e.dataTransfer.types.includes('application/x-mxr-dock')){e.preventDefault();e.dataTransfer.dropEffect='move'}}}
    onDrop={e=>{const from=readDrag(e);if(!focus&&dragged&&from){e.preventDefault();dockTo(from,slot==='side'?layout.edge:'bottom')}}}>
    <header draggable={focus===null} title="Drag panel to a docking target" onDragStart={e=>{if((e.target as HTMLElement).closest('button,select,option,label')){e.preventDefault();return}e.dataTransfer.setData('application/x-mxr-dock',slot);e.dataTransfer.effectAllowed='move';setDragged(slot)}} onDragEnd={endDrag}>
      <GripVertical size={14} aria-hidden="true"/><strong>{labels[layout[slot]]}</strong>
      {slot==='bottom'&&<select className="mxr-bottom-panel-select" aria-label="Bottom analysis panel" value={layout.bottom} onChange={e=>setSlot('bottom',e.target.value as PanelKind)}>{Object.entries(labels).filter(([id])=>id!=='none').map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>}
      <button type="button" aria-label={focus===slot?'Restore workspace':'Maximize '+labels[layout[slot]]} title={focus===slot?'Restore workspace':'Maximize panel'} onClick={()=>{endDrag();setFocus(f=>f===slot?null:slot)}}>{focus===slot?<Minimize2 size={14}/>:<Maximize2 size={14}/>}</button>
      <button type="button" title="Close panel" aria-label={'Close '+labels[layout[slot]]} onClick={()=>{endDrag();setSlot(slot,'none')}}><X size={14}/></button>
    </header><div className="mxr-wb-dock-content">{content(layout[slot])}</div></section>
  return <div className="mxr-wb mxr-dock-v2" data-focus={focus??'none'} data-side={sideOpen} data-bottom={bottomOpen} data-edge={layout.edge}>
    <header className="mxr-wb-header editor-header mxr-compact-toolbar" aria-label="Debrief toolbar">{controls}</header>
    <div ref={gridRef} className="mxr-wb-grid" style={{gridTemplateColumns:columns,gridTemplateRows:rows}}>
      <div className="mxr-wb-plan" hidden={focus!==null&&focus!=='plan'}>{renderPlan(toolbarHost)}
        <button type="button" className="mxr-floating-bottom-toggle" title={bottomOpen&&focus!=='plan'?'Hide bottom dock':'Show bottom dock'} aria-label={bottomOpen&&focus!=='plan'?'Hide bottom dock':'Show bottom dock'} aria-expanded={bottomOpen&&focus!=='plan'} aria-controls="mxr-debrief-bottom-dock" onClick={toggleBottom}><PanelBottom size={17} aria-hidden="true"/></button>
      </div>
      {dock('side')}{dock('bottom')}
      {!focus&&sideOpen&&<DockSplitter axis="vertical" edge={layout.edge} value={layout.width} grid={gridRef} onResize={width=>setLayout(l=>({...l,width}))}/>}
      {!focus&&bottomOpen&&<DockSplitter axis="horizontal" edge={layout.edge} value={layout.height} grid={gridRef} onResize={height=>setLayout(l=>({...l,height}))}/>}
      {!focus&&dragged&&<div className="mxr-dock-targets" aria-label="Docking destinations">{(['left','right','bottom'] as const).map(target=><div key={target} className={'mxr-dock-target mxr-dock-target-'+target+(over===target?' over':'')} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='move';setOver(target)}} onDragLeave={()=>setOver(null)} onDrop={e=>{e.preventDefault();e.stopPropagation();const from=readDrag(e);if(from)dockTo(from,target);else endDrag()}}>Dock {target}</div>)}</div>}
    </div>
    <footer className="mxr-wb-layout"><span>Workspace layout</span>
      <label className="mxr-wb-select">{layout.edge==='left'?'Left':'Right'} <select aria-label={layout.edge==='left'?'Left analysis panel':'Right analysis panel'} value={layout.side} onChange={e=>setSlot('side',e.target.value as PanelKind)}>{Object.entries(labels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <button type="button" title="Swap analysis panels" aria-label="Swap analysis panels" disabled={!bottomOpen} onClick={swap}><ArrowLeftRight size={15}/></button>
      <button type="button" title={layout.edge==='left'?'Dock side panel right':'Dock side panel left'} aria-label={layout.edge==='left'?'Dock side panel right':'Dock side panel left'} onClick={()=>{setFocus(null);setLayout(l=>({...l,edge:l.edge==='left'?'right':'left'}))}}>{layout.edge==='left'?<PanelRight size={15}/>:<PanelLeft size={15}/>}</button>
      <button type="button" onClick={()=>{endDrag();lastBottom.current=defaultBottom;setLayout({...defaults,side:session?defaults.side:'properties',bottom:'none'});setFocus(null)}}>Reset layout</button>
    </footer>
  </div>
}
