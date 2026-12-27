import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { wheelFactor, zoomPlan } from './planZoom'
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { viewportAction } from '../components/world/viewportKeys'
import type { MineProject, Tunnel } from './project'
import { planBounds, snapPoint, type PlanPoint } from './editor'
import { curveControl, footprintPath, mineFootprints, joinGeometry, planPath, snapToNetwork, tunnelBend, tunnelLength } from './compiler'

import { PlanToolbar, type PlanTool } from './PlanToolbar'
import { PlanObjects } from './PlanObjects'
import { numberText, readNumber, type PlaceKind, type PointKind } from './authoring'

type Tool=PlanTool
type Props={project:MineProject;selected:string|null;onSelect:(id:string|null)=>void;onDraw:(a:PlanPoint,b:PlanPoint,bend?:PlanPoint)=>boolean;onMove:(id:string,dx:number,dz:number)=>boolean;onUndo:()=>void;onRedo:()=>void;canUndo:boolean;canRedo:boolean;objectSelected?:string|null;placement?:PlaceKind|null;routeStart?:string|null;onObjectSelect?:(id:string)=>void;onPlace?:(kind:PointKind,p:PlanPoint)=>void;onRoutePick?:(id:string)=>void;onCancelPlacement?:()=>void}
export function MinePlan({project,selected,onSelect,onDraw,onMove,onUndo,onRedo,canUndo,canRedo,objectSelected=null,placement=null,routeStart=null,onObjectSelect,onPlace,onRoutePick,onCancelPlacement}:Props){
  const [tool,setTool]=useState<Tool>('select'),[snap,setSnap]=useState(1),[start,setStart]=useState<PlanPoint|null>(null),[cursor,setCursor]=useState<PlanPoint|null>(null),[end,setEnd]=useState<PlanPoint|null>(null)
  const [bounds,setBounds]=useState(()=>planBounds(project));const svg=useRef<SVGSVGElement>(null),drag=useRef<{x:number;y:number;box:typeof bounds}|null>(null)
  const footprints=useMemo(()=>mineFootprints(project),[project])
  const wallEdges=useMemo(()=>{if(!project.tunnels.length)return [];try{return joinGeometry(project,footprints).walls}catch{return []}},[project,footprints])
  const gridId=useId(),unit=project.units==='m'?'m':'su'
  const coordinate=(e:ReactPointerEvent<SVGSVGElement>,snapped=true):PlanPoint|null=>{const el=svg.current,ctm=el?.getScreenCTM();if(!el||!ctm)return null;const p=el.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(ctm.inverse());const raw:PlanPoint=[q.x,q.y];if(!snapped||placement==='waypoint')return raw;const near=(tool==='draw'||(tool==='curve'&&!end))?snapToNetwork(raw,project.tunnels,Math.min(1.5,12/Math.hypot(ctm.a,ctm.b))):null;return near??snapPoint(raw,snap)}
  useEffect(()=>{if(placement){setTool('select');setStart(null);setEnd(null);setCursor(null)}},[placement])
  const choose=(next:Tool)=>{onCancelPlacement?.();setTool(next);setStart(null);setEnd(null);setCursor(null)}
  const zoom=(factor:number)=>setBounds(box=>zoomPlan(box,factor))
  // Section workspace wheel zoom: capture only inside the SVG, including trackpad wheel gestures.
  useEffect(()=>{
    const el=svg.current;if(!el)return
    const wheel=(event:WheelEvent)=>{
      if(event.deltaY===0)return
      const ctm=el.getScreenCTM();if(!ctm)return
      const point=el.createSVGPoint();point.x=event.clientX;point.y=event.clientY
      const q=point.matrixTransform(ctm.inverse())
      event.preventDefault()
      setBounds(box=>zoomPlan(box,wheelFactor(event.deltaY,event.deltaMode),[q.x,q.y]))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return()=>el.removeEventListener('wheel',wheel)
  },[])
  const click=(e:ReactPointerEvent<SVGSVGElement>)=>{if(e.button!==0)return;const p=coordinate(e);if(!p)return;if(placement){if(placement!=='connection')onPlace?.(placement,p);return}if(tool==='pan'){drag.current={x:e.clientX,y:e.clientY,box:bounds};e.currentTarget.setPointerCapture(e.pointerId);return}if(tool==='draw'){if(!start)setStart(p);else if(onDraw(start,p))setStart(null)}else if(tool==='curve'){if(!start)setStart(p);else if(!end){if(Math.hypot(p[0]-start[0],p[1]-start[1])>=.5)setEnd(p)}else if(onDraw(start,end,p)){setStart(null);setEnd(null)}}else if(tool==='move'&&selected){const t=project.tunnels.find(t=>t.id===selected);if(t&&onMove(t.id,p[0]-(t.from[0]+t.to[0])/2,p[1]-(t.from[2]+t.to[2])/2))choose('select')}else onSelect(null)}
  const motion=(e:ReactPointerEvent<SVGSVGElement>)=>{if(drag.current){const a=drag.current,el=svg.current,ctm=el?.getScreenCTM();if(ctm){setBounds([a.box[0]-(e.clientX-a.x)/ctm.a,a.box[1]-(e.clientY-a.y)/ctm.d,a.box[2],a.box[3]])}return}setCursor(coordinate(e))}
  const active=project.tunnels.find(t=>t.id===selected)
  const planKey=(e:ReactKeyboardEvent<SVGSVGElement>)=>{
    if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyZ'){e.preventDefault();e.stopPropagation();setStart(null);setEnd(null);if(e.shiftKey){if(canRedo)onRedo()}else if(canUndo)onUndo();return}
    const a=viewportAction(e.nativeEvent);if(!a)return
    if(a.type==='frameAll'){setBounds(planBounds(project))}
    else if(a.type==='frameSelected'&&active){setBounds(planBounds({...project,tunnels:[active]}))}
    else if(a.type==='zoom'){zoom(1/a.factor)}else return
    e.preventDefault();e.stopPropagation()
  }
  const grid=Math.max(snap,Math.ceil(Math.max(bounds[2],bounds[3])/100/snap)*snap)
  return <div className="mine-plan" onKeyDown={e=>{if(e.key==='Escape'){choose('select');onSelect(null)}}}>
    <PlanToolbar tool={tool} canMove={!!active} canUndo={canUndo} canRedo={canRedo} snap={snap} unit={unit} onTool={choose} onUndo={()=>{setStart(null);setEnd(null);onUndo()}} onRedo={()=>{setStart(null);setEnd(null);onRedo()}} onZoom={zoom} onFit={()=>setBounds(planBounds(project))} onSnap={n=>{setSnap(n);setStart(null);setEnd(null)}} focusPlan={()=>svg.current?.focus({preventScroll:true})} wheelZoom={true} />
    <svg ref={svg} className={'mine-plan-canvas tool-'+tool} viewBox={bounds.join(' ')} tabIndex={0} aria-label="Top plan: draw a straight tunnel in two clicks, or a curve in three clicks" onKeyDown={planKey} onPointerDownCapture={e=>e.currentTarget.focus({preventScroll:true})} onPointerDown={click} onPointerMove={motion} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}} onPointerLeave={()=>setCursor(null)}>
      <defs><pattern id={gridId} width={grid} height={grid} patternUnits="userSpaceOnUse"><path d={`M${grid} 0H0V${grid}`} stroke="#34434e" strokeWidth=".7" vectorEffect="non-scaling-stroke" fill="none"/></pattern></defs><rect x={bounds[0]} y={bounds[1]} width={bounds[2]} height={bounds[3]} fill={`url(#${gridId})`}/>
      {/* One combined fill: no internal seams or square-ended gaps. */}
      <path d={footprints.map(footprintPath).join(' ')} fill="#52616b" fillRule="nonzero" pointerEvents="none"/>
      {project.tunnels.map(t=><g key={t.id} onPointerDown={e=>{if(e.button===0&&tool==='select'&&!placement){e.stopPropagation();onSelect(t.id)}}}>
        <path d={footprints.filter(f=>f.tunnelId===t.id).map(footprintPath).join(' ')} fill={selected===t.id?'#647f92':'transparent'} fillRule="nonzero"/>
        <path d={planPath(t)} stroke={selected===t.id?'#e69537':'#a9b8c3'} strokeWidth={selected===t.id?2:1} fill="none" vectorEffect="non-scaling-stroke" strokeDasharray={selected===t.id?undefined:'5 4'} pointerEvents="none"/>
        {selected===t.id&&[t.from,t.to].map((p,i)=><circle key={i} cx={p[0]} cy={p[2]} r={Math.max(.13,bounds[2]/230)} fill="#e69537" pointerEvents="none"/>)}
        {selected===t.id&&t.control&&(()=>{const b=tunnelBend(t)!;return <circle cx={b[0]} cy={b[1]} r={Math.max(.13,bounds[2]/230)} fill="#8db9dc" pointerEvents="none"/>})()}
      </g>)}
      <g pointerEvents="none" stroke="#b0bdc6" strokeWidth="1.6" fill="none">{wallEdges.map((e,i)=><path key={i} d={`M${e.a[0]} ${e.a[1]}L${e.b[0]} ${e.b[1]}`} vectorEffect="non-scaling-stroke"/>)}</g>
      <PlanObjects project={project} selected={objectSelected} placement={placement} routeStart={routeStart} selectable={tool==='select'} size={bounds[2]} onSelect={id=>onObjectSelect?.(id)} onRoutePick={id=>onRoutePick?.(id)}/>
      {(tool==='draw'||tool==='curve')&&start&&<g pointerEvents="none">
        <circle cx={start[0]} cy={start[1]} r={bounds[2]/180} fill="#e69537"/>
        {tool==='curve'&&end&&<circle cx={end[0]} cy={end[1]} r={bounds[2]/180} fill="#e69537"/>}
        {cursor&&<path d={tool==='curve'&&end?`M ${start.join(' ')} Q ${curveControl(start,end,cursor).join(' ')} ${end.join(' ')}`:`M ${start.join(' ')} L ${cursor.join(' ')}`} fill="none" stroke="#e69537" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke"/>}
      </g>}
      {cursor&&tool!=='pan'&&<g pointerEvents="none" stroke="#8db9dc" strokeWidth="1" vectorEffect="non-scaling-stroke"><path d={`M${cursor[0]-bounds[2]/100} ${cursor[1]}h${bounds[2]/50} M${cursor[0]} ${cursor[1]-bounds[2]/100}v${bounds[2]/50}`} vectorEffect="non-scaling-stroke"/></g>}
    </svg>
    <div className="mine-plan-status"><span>{placement==='connection'?(routeStart?'Select destination waypoint':'Select starting waypoint'):placement==='waypoint'?'Click a wall for an opening or the floor for a waypoint':placement?'Click inside a tunnel to place object · Esc to cancel':tool==='curve'?(end?'Click a point on the bend':start?'Click curve end':'Click curve start'):tool==='draw'?(start?'Click tunnel end':'Click tunnel start'):tool==='move'?'Click new tunnel centre':tool==='pan'?'Drag to pan':'Select an object in the plan or scene tree'}</span><span>{cursor?`X ${cursor[0].toFixed(2)} · Z ${cursor[1].toFixed(2)} ${unit}`:'Top plan · X/Z'}</span></div>
  </div>
}
export function TunnelProperties({tunnel,units,onApply,onDelete}:{tunnel:Tunnel;units:string;onApply:(next:Tunnel)=>void;onDelete:()=>void}){
  const [name,setName]=useState(tunnel.name),[width,setWidth]=useState(String(tunnel.width)),[height,setHeight]=useState(String(tunnel.height)),[profile,setProfile]=useState(tunnel.profile)
  const [coords,setCoords]=useState([tunnel.from[0],tunnel.from[2],tunnel.to[0],tunnel.to[2]].map(numberText))
  const [curved,setCurved]=useState(!!tunnel.control),[bend,setBend]=useState((tunnelBend(tunnel)??[(tunnel.from[0]+tunnel.to[0])/2,(tunnel.from[2]+tunnel.to[2])/2]).map(numberText))
  const [opening,setOpening]=useState(tunnel.opening!==undefined),[side,setSide]=useState<-1|1>(tunnel.opening?.side??-1),[center,setCenter]=useState(String(tunnel.opening?.center??0)),[openingWidth,setOpeningWidth]=useState(String(tunnel.opening?.width??4))
  const field=(label:string,value:string,change:(s:string)=>void)=><label>{label}<input type="number" step="any" required value={value} onChange={e=>change(e.target.value)}/></label>
  return <form className="mine-plan-properties" onSubmit={e=>{e.preventDefault();const next:Tunnel={...tunnel,name,width:Number(width),height:Number(height),profile,from:[readNumber(coords[0],tunnel.from[0]),tunnel.from[1],readNumber(coords[1],tunnel.from[2])],to:[readNumber(coords[2],tunnel.to[0]),tunnel.to[1],readNumber(coords[3],tunnel.to[2])]};if(curved){const c=curveControl([next.from[0],next.from[2]],[next.to[0],next.to[2]],[readNumber(bend[0],tunnelBend(tunnel)?.[0]),readNumber(bend[1],tunnelBend(tunnel)?.[1])]);const oldBend=tunnelBend(tunnel);const unchanged=tunnel.control&&oldBend&&next.from.every((v,i)=>v===tunnel.from[i])&&next.to.every((v,i)=>v===tunnel.to[i])&&bend.every((v,i)=>v===numberText(oldBend[i]));next.control=unchanged?tunnel.control:[c[0],next.from[1],c[1]];delete next.opening}else delete next.control;if(opening&&!curved)next.opening={side,center:Number(center),width:Number(openingWidth)};else delete next.opening;onApply(next)}}>
    <label>Name<input required maxLength={180} value={name} onChange={e=>setName(e.target.value)}/></label><div className="mine-plan-field-pair">{field('Width ('+units+')',width,setWidth)}{field('Height ('+units+')',height,setHeight)}</div><label>Profile<select value={profile} onChange={e=>setProfile(e.target.value as Tunnel['profile'])}><option value="arched">Arched</option><option value="rectangular">Rectangular</option></select></label><div className="mine-plan-field-pair">{coords.map((v,i)=><div key={i}>{field(['Start X','Start Z','End X','End Z'][i],v,s=>setCoords(old=>old.map((x,j)=>j===i?s:x)))}</div>)}</div><p className="sys-muted">Length: {tunnelLength(tunnel).toFixed(2)} {units}</p><label className="mine-plan-check"><input type="checkbox" checked={curved} onChange={e=>{setCurved(e.target.checked);if(e.target.checked)setOpening(false)}}/>Curved centreline</label>{curved&&<div className="mine-plan-field-pair">{field('Bend X',bend[0],v=>setBend(old=>[v,old[1]]))}{field('Bend Z',bend[1],v=>setBend(old=>[old[0],v]))}</div>}{!curved&&<><label className="mine-plan-check"><input type="checkbox" checked={opening} onChange={e=>setOpening(e.target.checked)}/>Manual side opening</label>{opening&&<><label>Opening side<select value={side} onChange={e=>setSide(Number(e.target.value) as -1|1)}><option value={-1}>Negative side</option><option value={1}>Positive side</option></select></label><div className="mine-plan-field-pair">{field('Opening centre',center,setCenter)}{field('Opening width',openingWidth,setOpeningWidth)}</div></>}</>}<div className="mine-plan-tools"><button type="submit">Apply properties</button><button type="button" onClick={onDelete}>Delete tunnel</button></div>
  </form>
}
/* M11 wall waypoints and infrastructure */
