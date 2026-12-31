import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { footprintPath, planPath, pointOnJoinedFloor, tunnelLength, tunnelPath, type CompiledMine, type PlanXY } from '../mine/compiler'
import { wheelFactor, zoomPlan } from '../mine/planZoom'
import { displayLength, nicePlanStep, planDistance, reviewPlanBounds } from './planMath'
import type { Point } from './types'
import { createPortal } from 'react-dom'
import { Ruler, Grid2X2, Route, Tag, List, EyeOff, Scan, MoveHorizontal } from 'lucide-react'
import { HEAT_MODES, HEAT_COLORS, heatCells, heatValue, heatColor, type HeatMode, type ReplayTrack } from './replayAnalysis'

export type ReviewTrace = { position:Point; trail:Point[]; label?:string; routes: {id:string; blocked:boolean; alternate:boolean}[]; activeHazard?:string; activeHazardId?:string; track?:ReplayTrack; time?:number }
type Props={mine:CompiledMine; trace?:ReviewTrace; selected?:string|null; onSelect?:(id:string)=>void; source:string; toolbarHost?:HTMLElement|null}
export function ReviewPlan({mine,trace,selected,onSelect,source,toolbarHost}:Props){
  const fit=useMemo(()=>reviewPlanBounds(mine),[mine])
  const [box,setBox]=useState(fit),[size,setSize]=useState([800,500]),[grid,setGrid]=useState(false),[labels,setLabels]=useState<'essential'|'all'|'off'>('essential'),[routes,setRoutes]=useState(true),[dimensions,setDimensions]=useState(false)
  const [heatMode,setHeatMode]=useState<HeatMode|'off'>(trace?.track?.available?'time':'off'),[heatScope,setHeatScope]=useState<'full'|'cursor'>('full'),[resolution,setResolution]=useState(1)
  const track=trace?.track, until=heatScope==='full'?(track?.elapsed??0):(trace?.time??-1)
  const heat=useMemo(()=>track?.available?heatCells(track,until,resolution):null,[track,until,resolution])
  const colored=useMemo(()=>heatMode==='off'||!heat?[]:heat.cells.filter(c=>heatMode==='speed'?c.time>0:heatValue(c,heatMode)>0),[heat,heatMode])
  const fullHeat=useMemo(()=>track?.available?heatCells(track,track.elapsed,resolution):null,[track,resolution])
  const max=useMemo(()=>heatMode==='off'||!track||!fullHeat?0:heatMode==='speed'?track.spans.reduce((n,s)=>Math.max(n,Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])*1000/(s.end-s.start)),0):fullHeat.cells.reduce((n,c)=>Math.max(n,heatValue(c,heatMode)),0),[heatMode,track,fullHeat])
  const heatUnit=heatMode==='time'||heatMode==='stationary'?'s':heatMode==='attempts'?'attempts':(mine.project.units==='m'?'m':'su')+(heatMode==='speed'?'/s':'')
  const formatHeat=(v:number)=>heatMode==='attempts'?String(Math.round(v)):v.toFixed(2)
  const heatClip=useId()
  const [measure,setMeasure]=useState(false),[a,setA]=useState<PlanXY|null>(null),[b,setB]=useState<PlanXY|null>(null)
  const svg=useRef<SVGSVGElement>(null),pattern=useId(),drag=useRef<{x:number;y:number;box:typeof box;scale:number;moved:boolean}|null>(null)
  useEffect(()=>{setBox(fit);setA(null);setB(null)},[fit])
  useEffect(()=>{const el=svg.current;if(!el)return;const observer=new ResizeObserver(()=>setSize([el.clientWidth||800,el.clientHeight||500]));observer.observe(el);return()=>observer.disconnect()},[])
  const scale=Math.max(1e-9,Math.min(size[0]/box[2],size[1]/box[3])),px=1/scale,step=nicePlanStep(50*px),bar=nicePlanStep(105*px),units=mine.project.units
  const at=(clientX:number,clientY:number):PlanXY|null=>{const el=svg.current,ctm=el?.getScreenCTM();if(!el||!ctm)return null;const p=el.createSVGPoint();p.x=clientX;p.y=clientY;const v=p.matrixTransform(ctm.inverse());return [v.x,v.y]}
  useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();const p=at(e.clientX,e.clientY);setBox(old=>zoomPlan(old,wheelFactor(e.deltaY,e.deltaMode),p??undefined))};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[])
  const down=(e:ReactPointerEvent<SVGSVGElement>)=>{if(e.button!==0&&e.button!==1)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,box,scale,moved:false}}
  const move=(e:ReactPointerEvent<SVGSVGElement>)=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>3)d.moved=true;if(d.moved)setBox([d.box[0]-dx/d.scale,d.box[1]-dy/d.scale,d.box[2],d.box[3]])}
  const up=(e:ReactPointerEvent<SVGSVGElement>)=>{const d=drag.current;drag.current=null;if(!d||d.moved||e.button!==0)return;const p=at(e.clientX,e.clientY);if(!p)return;if(measure){if(!a||b){setA(p);setB(null)}else setB(p);return}if(onSelect){const f=mine.joined.footprints.find(f=>pointOnJoinedFloor([f],p));if(f)onSelect('tunnel:'+f.tunnelId)}}
  const chosen=mine.project.tunnels.find(t=>'tunnel:'+t.id===selected)
  const focus=(id:string)=>id===selected?'#e6b36b':'#b6c5ce'
  const label=(p:PlanXY,text:string,color='#d6e0e8',key?:string)=> <text key={key} x={p[0]} y={p[1]} fontSize={11*px} textAnchor="middle" fill={color} stroke="#151b1f" strokeWidth={2*px} paintOrder="stroke" strokeLinejoin="round">{text}</text>
  // M13B: prioritize analytical information; never stack map labels.
  type MapLabel = {id:string; p:PlanXY; text:string; color?:string; priority:number}
  const candidates:MapLabel[]=[]
  const addLabel=(id:string,p:PlanXY,text:string,essential=false,color?:string)=>{
    if(labels!=='off' && (selected===id || labels==='all' || (labels==='essential'&&essential)))
      candidates.push({id,p,text,color,priority:selected===id?0:essential?1:2})
  }
  for(const e of mine.project.equipment)addLabel('equipment:'+e.id,[e.position[0],e.position[2]],e.name,e.kind==='refuge','#b8c9c1')
  for(const n of mine.project.waypoints)addLabel('node:'+n.id,[n.position[0],n.position[2]],n.name)
  for(const h of mine.project.hazards.filter(h=>!trace||(trace.activeHazardId?h.id===trace.activeHazardId:h.kind===trace.activeHazard)))addLabel('hazard:'+h.id,[h.position[0],h.position[2]],h.name,true,'#d9b37e')
  if(trace&&track?.available)addLabel('trainee',[trace.position[0],trace.position[2]],trace.label??'Trainee',true)
  if(dimensions)for(const t of mine.project.tunnels){const path=tunnelPath(t),i=Math.floor((path.length-1)/2),p=path[i],q=path[Math.min(path.length-1,i+1)],length=tunnelLength(t);if(selected==='tunnel:'+t.id||(!selected&&length*scale>105))candidates.push({id:'dimension:'+t.id,p:[(p[0]+q[0])/2,(p[1]+q[1])/2],text:displayLength(length,units),priority:selected==='tunnel:'+t.id?0:3})}
  const placed:{left:number;right:number;top:number;bottom:number}[]=[]
  if(a&&b){const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2-10*px,w=(displayLength(planDistance(a,b),units).length*7+12)*px;placed.push({left:x-w/2,right:x+w/2,top:y-14*px,bottom:y+4*px})}
  const visibleLabels=candidates.sort((a,b)=>a.priority-b.priority).flatMap(c=>{
    const width=(c.text.length*7+12)*px
    for(const dy of [-10,17,-27,34]){
      const y=c.p[1]+dy*px,x=c.p[0],r={left:x-width/2,right:x+width/2,top:y-14*px,bottom:y+4*px}
      if(r.left<box[0]||r.right>box[0]+box[2]||r.top<box[1]||r.bottom>box[1]+box[3]||placed.some(p=>r.left<p.right&&r.right>p.left&&r.top<p.bottom&&r.bottom>p.top))continue
      placed.push(r);return [{...c,p:[x,y] as PlanXY}]
    }
    return []
  })
  const toggleMeasure=()=>{setMeasure(v=>!v);setA(null);setB(null)}
  const planTools = <div className="review-plan-actions mxr-plan-tools" role="group" aria-label="Plan controls">
      {<><label className="review-heat-control">Layer <select aria-label="Analysis layer" value={heatMode} disabled={!track?.available} onChange={e=>setHeatMode(e.target.value as HeatMode|'off')}><option value="off">Plan only</option>{HEAT_MODES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      {heatMode!=='off'&&track?.available&&<><select aria-label="Heatmap time range" value={heatScope} onChange={e=>setHeatScope(e.target.value as 'full'|'cursor')}><option value="full">Entire record</option><option value="cursor">Up to cursor</option></select><select aria-label="Heatmap grid cell size" value={resolution} onChange={e=>setResolution(Number(e.target.value))}>{[.5,1,2,4].map(n=><option key={n} value={n}>{n} {units==='m'?'m':'su'} grid</option>)}</select></>}</>}
      <div className="mxr-plan-tool-group" role="group" aria-label="Measurements and display">
        <button type="button" title="Measure between two points" aria-label="Measure between two points" aria-pressed={measure} onClick={toggleMeasure}><MoveHorizontal size={17} aria-hidden="true"/></button>
        <button type="button" title="Dimensions" aria-label="Dimensions" aria-pressed={dimensions} onClick={()=>setDimensions(v=>!v)}><Ruler size={17} aria-hidden="true"/></button>
        <button type="button" title="Grid" aria-label="Grid" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}><Grid2X2 size={17} aria-hidden="true"/></button>
        <button type="button" title="Routes" aria-label="Routes" aria-pressed={routes} onClick={()=>setRoutes(v=>!v)}><Route size={17} aria-hidden="true"/></button>
      </div>
      <div className="mxr-plan-tool-group" role="group" aria-label="Label visibility">
        <button type="button" title="Essential labels" aria-label="Essential labels" aria-pressed={labels==='essential'} onClick={()=>setLabels('essential')}><Tag size={17} aria-hidden="true"/></button>
        <button type="button" title="All labels" aria-label="All labels" aria-pressed={labels==='all'} onClick={()=>setLabels('all')}><List size={17} aria-hidden="true"/></button>
        <button type="button" title="No labels" aria-label="No labels" aria-pressed={labels==='off'} onClick={()=>setLabels('off')}><EyeOff size={17} aria-hidden="true"/></button>
      </div>
      <div className="mxr-plan-tool-group" role="group" aria-label="View framing">
        <button type="button" title="Fit plan" aria-label="Fit plan" onClick={()=>setBox(fit)}><Scan size={17} aria-hidden="true"/></button>
      </div>
    </div>
  return <div className={'review-plan'+(track?.available&&heat&&heatMode!=='off'?' review-plan-analysis':'')+(toolbarHost!==undefined?' review-plan-external-toolbar':'')}>
    {toolbarHost===undefined?<div className="review-plan-toolbar"><span>{trace?'Evacuation analysis':'Section plan'}</span>{planTools}</div>:toolbarHost?createPortal(planTools,toolbarHost):null}
    <div className="review-plan-drawing">
      <svg ref={svg} className={measure?'review-plan-measuring':''} viewBox={box.join(' ')} aria-label="Measured mine plan, XZ coordinates" role="img" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
        <defs><pattern id={pattern} width={step} height={step} patternUnits="userSpaceOnUse"><path d={`M${step} 0H0V${step}`} fill="none" stroke="#35424b" strokeWidth=".6" vectorEffect="non-scaling-stroke"/></pattern><clipPath id={heatClip}><path d={mine.joined.footprints.map(footprintPath).join(' ')} clipRule="nonzero"/></clipPath></defs>
        {grid&&<rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill={`url(#${pattern})`}/>}
        <path d={mine.joined.footprints.map(footprintPath).join(' ')} fill="#3b474e" fillRule="nonzero"/>
        {chosen&&<path d={mine.joined.footprints.filter(f=>f.tunnelId===chosen.id).map(footprintPath).join(' ')} fill="#526b7b" fillRule="nonzero"/>}
        {heatMode!=='off'&&heat&&<g clipPath={`url(#${heatClip})`} opacity=".85" pointerEvents="none">{colored.map(c=><rect key={c.x+':'+c.z} x={c.x} y={c.z} width={heat.cellSize} height={heat.cellSize} fill={heatColor(heatValue(c,heatMode),max)}/>)}</g>}
        <path d={mine.joined.walls.map(e=>`M${e.a[0]} ${e.a[1]}L${e.b[0]} ${e.b[1]}`).join(' ')} fill="none" stroke="#9caeb9" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
        {dimensions&&mine.project.tunnels.map(t=><path key={t.id} d={planPath(t)} fill="none" stroke={focus('tunnel:'+t.id)} strokeWidth=".8" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" opacity=".65"/>)}
        {routes&&mine.routes.filter(e=>!trace||trace.routes.some(r=>r.id===e.id)).map(e=>{const state=trace?.routes.find(r=>r.id===e.id);return <path key={e.id} d={`M${e.from[0]} ${e.from[2]}L${e.to[0]} ${e.to[2]}`} fill="none" stroke={state?.blocked?'#cf8a72':e.route==='alternate'?'#98bda8':'#b6ae85'} strokeWidth={selected==='edge:'+e.id?3:1.5} strokeDasharray={state?.blocked?'4 4':undefined} vectorEffect="non-scaling-stroke"/>})}
        {mine.project.equipment.map(e=><g key={e.id}><rect x={e.position[0]-3*px} y={e.position[2]-3*px} width={6*px} height={6*px} fill={e.kind==='refuge'?'#89b29e':'#74858e'} opacity={e.kind==='lamp'&&selected!=='equipment:'+e.id ? .7 : 1} stroke={focus('equipment:'+e.id)} strokeWidth="1" vectorEffect="non-scaling-stroke"/><title>{e.name}</title></g>)}
        {mine.project.waypoints.map(n=><g key={n.id}><circle cx={n.position[0]} cy={n.position[2]} r={3.2*px} fill={n.openingWidth===undefined?'#8eb2c9':'#c9ad79'} stroke={focus('node:'+n.id)} strokeWidth="1" vectorEffect="non-scaling-stroke"/><title>{n.name}</title></g>)}
        {mine.project.hazards.filter(h=>!trace||(trace.activeHazardId?h.id===trace.activeHazardId:h.kind===trace.activeHazard)).map(h=><g key={h.id}><path d={`M${h.position[0]} ${h.position[2]-6*px}l${6*px} ${11*px}h${-12*px}Z`} fill="#c7925b" stroke={focus('hazard:'+h.id)} strokeWidth="1" vectorEffect="non-scaling-stroke"/><title>{h.name}</title></g>)}
        {trace&&track?.available&&<g>{track?.available&&track.spans.filter(s=>s.start<(trace.time??0)&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1])).map((s,i)=>{const f=Math.min(1,((trace.time??0)-s.start)/(s.end-s.start));return <path key={i} d={`M${s.a[0]} ${s.a[1]}L${s.a[0]+(s.b[0]-s.a[0])*f} ${s.a[1]+(s.b[1]-s.a[1])*f}`} fill="none" stroke="#c2d9eb" strokeWidth="2" vectorEffect="non-scaling-stroke"/>})}<circle cx={trace.position[0]} cy={trace.position[2]} r={5*px} fill="#d4e7f5" stroke="#26343d" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><title>{trace.label??'Trainee'}</title></g>}
        <g pointerEvents="none">{visibleLabels.map(c=>label(c.p,c.text,c.color,c.id))}</g>
        {a&&<circle cx={a[0]} cy={a[1]} r={3*px} fill="#e6b36b"/>}
        {a&&b&&<g><path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="#e6b36b" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><circle cx={b[0]} cy={b[1]} r={3*px} fill="#e6b36b"/>{label([(a[0]+b[0])/2,(a[1]+b[1])/2-10*px],displayLength(planDistance(a,b),units),'#e6b36b')}</g>}
      </svg>
      <div className="review-plan-source"><span>{source}</span></div>
      <div className="review-plan-axis" aria-label="Coordinate orientation: positive X right, negative Z up">-Z <span>&#8593;</span><br/>+X &#8594;</div>
      <div className="review-plan-scale"><span>{displayLength(bar,units)}</span><i style={{width:bar*scale}}/></div>

      {heatMode!=='off'&&heat&&<div className="review-heat-legend"><strong>{HEAT_MODES.find(m=>m.id===heatMode)?.name}</strong><span>{heatScope==='full'?'Entire record':'Up to replay cursor'} / {heat.cellSize.toFixed(2)} {units==='m'?'m':'su'} cells</span>{colored.length?<><div className="review-heat-swatches">{HEAT_COLORS.map(c=><i key={c} style={{background:c}}/>)}</div><div className="review-heat-range"><span>0</span><span>{formatHeat(max)} {heatUnit}</span></div></>:<span>No values recorded for this layer and time range.</span>}<span>Scale fixed to entire record</span><span>Neutral areas: no value shown</span></div>}
      {measure&&<div className="review-plan-measure-note">{!a?'Select first point':!b?'Select second point':displayLength(planDistance(a,b),units)+' / select a new first point'}</div>}
    </div>
    {track?.available&&heat&&heatMode!=='off'&&<div className="review-heat-summary"><span>Active time <strong>{heat.active.toFixed(1)} s</strong></span><span>Stationary <strong>{heat.stationary.toFixed(1)} s</strong></span><span>Travel <strong>{displayLength(heat.travel,units)}</strong></span><span>Withdrawn-route attempts <strong>{heat.attempts}</strong></span></div>}
    <footer className="review-plan-footer"><span>{units==='m'?'Metres / model dimensions':'Scene units / not survey measurements'}</span><span>{chosen?`${chosen.name} / L ${displayLength(tunnelLength(chosen),units)} / W ${displayLength(chosen.width,units)} / H ${displayLength(chosen.height,units)}`:trace&&!track?.available?(track?.reason??'Recorded movement history unavailable.'):'Drag to pan / wheel to zoom'}</span></footer>
  </div>
}
