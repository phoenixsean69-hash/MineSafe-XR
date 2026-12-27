import { useState, type ReactNode } from 'react'
import { tunnelLength, type CompiledMine } from '../mine/compiler'
import type { Scenario } from './types'
import { findSceneItem, SetupSceneTree, type SceneTreeItem } from './SetupSceneTree'
import { ReviewPlan } from './ReviewPlan'
import { displayLength } from './planMath'
import { Maximize2, Minimize2 } from 'lucide-react'

export function DebriefSectionPlan({mine,selector,scenario,error}:{mine:CompiledMine|null;selector:ReactNode;scenario:Scenario;error:string}) {
  const [selected,setSelected]=useState<SceneTreeItem|null>(null),[treeOpen,setTreeOpen]=useState(true),[inspector,setInspector]=useState(true)
  const [toolbarHost,setToolbarHost]=useState<HTMLDivElement|null>(null)
  const p=mine?.project, tunnel=p?.tunnels.find(t=>'tunnel:'+t.id===selected?.id)
  const length=p?p.tunnels.reduce((sum,t)=>sum+tunnelLength(t),0):0
  const select=(id:string)=>{const item=findSceneItem(p,scenario,'idle',id,true);if(item)setSelected(item)}
  return <section className={'debrief-plan-section'+(inspector&&mine?'':' plan-inspector-hidden')}>
    <header className="editor-header debrief-viewport-tools mxr-compact-toolbar" aria-label="Section plan toolbar">
      <span className="mxr-compact-title" title="Section inspection / no recorded simulation">Section plan</span>{selector}
      <div className="mxr-toolbar-spacer"/>
      <div ref={setToolbarHost} className="mxr-plan-tool-host"/>
      {mine&&<button className="mxr-compact-icon" type="button" title={inspector?'Maximize plan':'Restore section properties'} aria-label={inspector?'Maximize plan':'Restore section properties'} aria-pressed={!inspector} onClick={()=>setInspector(v=>!v)}>{inspector?<Maximize2 size={17}/>:<Minimize2 size={17}/>}</button>}
    </header>
    {mine?<ReviewPlan mine={mine} source="Saved section / inspection only / no recorded simulation" toolbarHost={toolbarHost} selected={selected?.id??null} onSelect={select}/>:<div className="shaft-preview-error" role="alert">{error||'This section cannot be displayed.'}</div>}
    {mine&&p&&inspector&&<aside className="shaft-inspection-tree debrief-plan-inspector"><header className="editor-header">Shaft / tunnel properties</header>
      <div className="shaft-inspection-note"><strong>{p.name}</strong><p>Revision {p.version} / {p.units==='m'?'Metres':'Scene units'}</p></div>
      <div className="review-plan-property-title">Section measurements</div>
      <dl className="review-plan-properties"><div><dt>Tunnels</dt><dd>{p.tunnels.length}</dd></div><div><dt>Total centreline length</dt><dd>{displayLength(length,p.units)}</dd></div><div><dt>Equipment</dt><dd>{p.equipment.length}</dd></div><div><dt>Waypoints</dt><dd>{p.waypoints.length}</dd></div><div><dt>Route connections</dt><dd>{p.connections.length}</dd></div></dl>
      {selected&&<><div className="review-plan-property-title">{selected.name}</div><dl className="review-plan-properties">{tunnel?<><div><dt>Length</dt><dd>{displayLength(tunnelLength(tunnel),p.units)}</dd></div><div><dt>Width</dt><dd>{displayLength(tunnel.width,p.units)}</dd></div><div><dt>Height</dt><dd>{displayLength(tunnel.height,p.units)}</dd></div></>:<><div><dt>Type</dt><dd>{selected.id.split(':')[0]}</dd></div><div><dt>X / Z reference</dt><dd>{selected.center[0].toFixed(2)} / {selected.center[2].toFixed(2)}</dd></div></>}</dl></>}
      <SetupSceneTree mine={p} scenario={scenario} phase="idle" selected={selected?.id??null} onSelect={setSelected} open={treeOpen} onToggle={()=>setTreeOpen(v=>!v)}/>
      <p className="review-plan-inspection-note">Inspection only. No recorded drill is attached to this section.</p>
    </aside>}
  </section>
}
