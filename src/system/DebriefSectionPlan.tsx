import { useState, type ReactNode } from 'react'
import { tunnelLength, type CompiledMine } from '../mine/compiler'
import type { Scenario } from './types'
import { findSceneItem, SetupSceneTree, type SceneTreeItem } from './SetupSceneTree'
import { ReviewPlan } from './ReviewPlan'
import { displayLength } from './planMath'
import { DebriefWorkbench } from './DebriefWorkbench'
import { EvidenceSection, EvidenceMetrics, EvidenceValues, EvidenceUnavailable } from './DebriefEvidencePanels'
import { finiteRange } from './debriefEvidence'

// Shared geometry evidence. No session or simulated results are synthesized here.
export function useDebriefGeometry(mine:CompiledMine|null,scenario:Scenario){
  const [selected,setSelected]=useState<SceneTreeItem|null>(null),[treeOpen,setTreeOpen]=useState(true)
  const p=mine?.project, tunnel=p?.tunnels.find(t=>'tunnel:'+t.id===selected?.id)
  const length=p?p.tunnels.reduce((sum,t)=>sum+tunnelLength(t),0):0
  const select=(id:string)=>{const item=findSceneItem(p,scenario,'idle',id,true);if(item)setSelected(item)}
  const widths=finiteRange(p?.tunnels.map(t=>t.width)??[]),heights=finiteRange(p?.tunnels.map(t=>t.height)??[])
  const rangeLabel=(range:{min:number;max:number}|null)=>p&&range?displayLength(range.min,p.units)+(range.min===range.max?'':' – '+displayLength(range.max,p.units)):'Not available'
  const properties=p?<div className="mxr-wb-geometry mxr-evidence">
    <div className="mxr-evidence-intro"><strong>{p.name}</strong><span>Revision {p.version} · {p.units==='m'?'Model metres':'Scene units'}</span></div>
    <EvidenceMetrics items={[{label:'Total centreline length',value:displayLength(length,p.units)},{label:'Tunnels',value:p.tunnels.length}]}/>
    <EvidenceSection title="Geometry inventory"><EvidenceValues items={[["Equipment",p.equipment.length],["Waypoints",p.waypoints.length],["Route connections",p.connections.length],["Tunnel width range",rangeLabel(widths)],["Tunnel height range",rangeLabel(heights)]]}/></EvidenceSection>
    <EvidenceSection title="Selected element">{selected?<><div className="mxr-evidence-intro"><strong>{selected.name}</strong></div><EvidenceValues items={tunnel?[["Length",displayLength(tunnelLength(tunnel),p.units)],["Width",displayLength(tunnel.width,p.units)],["Height",displayLength(tunnel.height,p.units)]]:[["Type",selected.id.split(':')[0]],["X / Z reference",selected.center[0].toFixed(2)+' / '+selected.center[2].toFixed(2)]]}/></>:<p className="mxr-evidence-note">Select a tunnel on the plan or an item in the scene tree.</p>}</EvidenceSection>
    <SetupSceneTree mine={p} scenario={scenario} phase="idle" selected={selected?.id??null} onSelect={setSelected} open={treeOpen} onToggle={()=>setTreeOpen(v=>!v)}/>
    <p className="mxr-evidence-note">Model geometry; not independently surveyed. Route connections count only explicitly configured connections.</p>
  </div>:<EvidenceUnavailable title="Section geometry unavailable" detail="No compiled geometry is attached to this selection."/>
  const summary=p?<div className="mxr-evidence"><div className="mxr-evidence-intro"><strong>{p.name}</strong><span>Revision {p.version} · Geometry summary</span></div><EvidenceMetrics items={[{label:'Total centreline length',value:displayLength(length,p.units)},{label:'Tunnels',value:p.tunnels.length},{label:'Equipment',value:p.equipment.length},{label:'Waypoints',value:p.waypoints.length}]}/><EvidenceSection title="Section record"><EvidenceValues items={[["Units",p.units==='m'?'Model metres':'Scene units'],["Route connections",p.connections.length],["Width range",rangeLabel(widths)],["Height range",rangeLabel(heights)],["Simulation",'Not recorded']]}/></EvidenceSection><p className="mxr-evidence-note">Geometry inspection only. No recorded simulation is attached to this selection.</p></div>:null
  return {selected: selected?.id??null,select,properties,summary}
}
export function DebriefSectionPlan({mine,selector,scenario,error}:{mine:CompiledMine|null;selector:ReactNode;scenario:Scenario;error:string}) {
  const geometry=useDebriefGeometry(mine,scenario)
  return <DebriefWorkbench session={null} time={-1} units={mine?.project.units??'scene'} onInspect={()=>{}} selector={selector} inspectorOpen={false} onToggleInspector={()=>{}} properties={geometry.properties} sectionSummary={geometry.summary} renderPlan={toolbarHost=>mine?<ReviewPlan mine={mine} source="Saved section / inspection only / no recorded simulation" toolbarHost={toolbarHost} selected={geometry.selected} onSelect={geometry.select}/>:<div className="shaft-preview-error" role="alert">{error||'This section cannot be displayed.'}</div>}/>
}
