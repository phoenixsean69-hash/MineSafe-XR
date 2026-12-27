import { useState, type ReactNode } from 'react'
import { tunnelLength, type CompiledMine } from '../mine/compiler'
import type { Scenario } from './types'
import { findSceneItem, SetupSceneTree, type SceneTreeItem } from './SetupSceneTree'
import { ReviewPlan } from './ReviewPlan'
import { displayLength } from './planMath'
import { DebriefWorkbench } from './DebriefWorkbench'

// Shared geometry evidence. No session or simulated results are synthesized here.
export function useDebriefGeometry(mine:CompiledMine|null,scenario:Scenario){
  const [selected,setSelected]=useState<SceneTreeItem|null>(null),[treeOpen,setTreeOpen]=useState(true)
  const p=mine?.project, tunnel=p?.tunnels.find(t=>'tunnel:'+t.id===selected?.id)
  const length=p?p.tunnels.reduce((sum,t)=>sum+tunnelLength(t),0):0
  const select=(id:string)=>{const item=findSceneItem(p,scenario,'idle',id,true);if(item)setSelected(item)}
  const properties=<div className="mxr-wb-geometry">    {p&&<>
      <div className="shaft-inspection-note"><strong>{p.name}</strong><p>Revision {p.version} / {p.units==='m'?'Metres':'Scene units'}</p></div>
      <div className="review-plan-property-title">Section measurements</div>
      <dl className="review-plan-properties"><div><dt>Tunnels</dt><dd>{p.tunnels.length}</dd></div><div><dt>Total centreline length</dt><dd>{displayLength(length,p.units)}</dd></div><div><dt>Equipment</dt><dd>{p.equipment.length}</dd></div><div><dt>Waypoints</dt><dd>{p.waypoints.length}</dd></div><div><dt>Route connections</dt><dd>{p.connections.length}</dd></div></dl>
      {selected&&<><div className="review-plan-property-title">{selected.name}</div><dl className="review-plan-properties">{tunnel?<><div><dt>Length</dt><dd>{displayLength(tunnelLength(tunnel),p.units)}</dd></div><div><dt>Width</dt><dd>{displayLength(tunnel.width,p.units)}</dd></div><div><dt>Height</dt><dd>{displayLength(tunnel.height,p.units)}</dd></div></>:<><div><dt>Type</dt><dd>{selected.id.split(':')[0]}</dd></div><div><dt>X / Z reference</dt><dd>{selected.center[0].toFixed(2)} / {selected.center[2].toFixed(2)}</dd></div></>}</dl></>}
      <SetupSceneTree mine={p} scenario={scenario} phase="idle" selected={selected?.id??null} onSelect={setSelected} open={treeOpen} onToggle={()=>setTreeOpen(v=>!v)}/>
      </>}</div>
  const summary=p?<><dl className="mxr-wb-values"><div><dt>Section</dt><dd>{p.name}</dd></div><div><dt>Revision</dt><dd>{p.version}</dd></div><div><dt>Tunnels</dt><dd>{p.tunnels.length}</dd></div><div><dt>Total centreline length</dt><dd>{displayLength(length,p.units)}</dd></div><div><dt>Equipment</dt><dd>{p.equipment.length}</dd></div><div><dt>Waypoints</dt><dd>{p.waypoints.length}</dd></div><div><dt>Route connections</dt><dd>{p.connections.length}</dd></div></dl><p className="mxr-wb-note">Geometry inspection only. No recorded simulation is attached to this selection.</p></>:null
  return {selected: selected?.id??null,select,properties,summary}
}
export function DebriefSectionPlan({mine,selector,scenario,error}:{mine:CompiledMine|null;selector:ReactNode;scenario:Scenario;error:string}) {
  const geometry=useDebriefGeometry(mine,scenario)
  return <DebriefWorkbench session={null} time={-1} units={mine?.project.units??'scene'} onInspect={()=>{}} selector={selector} inspectorOpen={false} onToggleInspector={()=>{}} properties={geometry.properties} sectionSummary={geometry.summary} renderPlan={toolbarHost=>mine?<ReviewPlan mine={mine} source="Saved section / inspection only / no recorded simulation" toolbarHost={toolbarHost} selected={geometry.selected} onSelect={geometry.select}/>:<div className="shaft-preview-error" role="alert">{error||'This section cannot be displayed.'}</div>}/>
}
