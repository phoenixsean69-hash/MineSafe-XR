import { useEffect, useMemo, useState } from 'react'
import { baselineMine } from '../mine/baseline'
import { serializeMineProject, type MineProject } from '../mine/project'
import { tunnelLength, tunnelBend } from '../mine/compiler'
import type { Point, Scenario } from './types'
import type { DrillPhase } from '../types'
import { sceneMatches } from './sceneSearch'

export type SceneTreeItem = { id: string; name: string; center: Point; length: number; routeId?: string }
type Group = { title: string; items: SceneTreeItem[] }
function Chevron({ open }: { open: boolean }) {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={open ? 'M3 6l5 5 5-5' : 'M6 3l5 5-5 5'} /></svg>
}

function sceneGroups(project:MineProject,scenario:Scenario,phase:DrillPhase,includeAllHazards:boolean):Group[]{
  const point = (id: string): Point => project.waypoints.find(n => n.id === id)!.position
  const at = (id: string, name: string, center: Point, length: number): SceneTreeItem => ({ id, name, center, length })
  const midpoint = (a: Point, b: Point, lift = 0): Point => [(a[0]+b[0])/2, (a[1]+b[1])/2+lift, (a[2]+b[2])/2]
  const length = (a: Point, b: Point) => Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2])
  const groups: Group[] = [
    { title: 'Tunnels', items: project.tunnels.map(t => at('tunnel:' + t.id, t.name, t.control ? [tunnelBend(t)![0],t.from[1]+1,tunnelBend(t)![1]] : midpoint(t.from,t.to,1), tunnelLength(t))) },
    { title: 'Equipment', items: project.equipment.filter(e=>e.kind!=='lamp').map(e=>at('equipment:'+e.id,e.name,[e.position[0],e.position[1]+(e.kind==='loader'?0.9*(e.scale?.[1]??1):0),e.position[2]],e.focusSize*Math.max(...(e.scale??[1,1,1])))) },
    { title: 'Lighting', items: project.equipment.filter(e=>e.kind==='lamp').map(e=>at('equipment:'+e.id,e.name,e.position,e.focusSize*Math.max(...(e.scale??[1,1,1])))) },
    { title: 'Waypoints', items: project.waypoints.map(n => at('node:' + n.id, n.name, [n.position[0], n.position[1] + 0.9, n.position[2]], 1.5)) },
    { title: 'Route connections', items: project.connections.map(edge => {
      const a = point(edge.from), b = point(edge.to)
      return { ...at('edge:' + edge.id, project.waypoints.find(n => n.id === edge.from)!.name + ' → ' + project.waypoints.find(n => n.id === edge.to)!.name, midpoint(a,b,0.9), length(a,b)), routeId: edge.id }
    }) },
    { title: 'Hazards', items: project.hazards.filter(h=>includeAllHazards || h.kind===scenario.hazard).map(h=>at('hazard:'+h.id,h.name+(phase==='idle'?' (location)':''),h.position,h.focusSize)) },
  ]
  return groups
}
export function findSceneItem(project:MineProject|undefined,scenario:Scenario,phase:DrillPhase,id:string,includeAllHazards=false):SceneTreeItem|undefined {
  return sceneGroups(project??baselineMine(),scenario,phase,includeAllHazards).flatMap(group=>group.items).find(item=>item.id===id)
}

export function SetupSceneTree({ scenario, phase, selected, onSelect, open, onToggle, mine, query = '' }: {
  query?: string; mine?: MineProject; scenario: Scenario; phase: DrillPhase; selected: string | null; onSelect: (item: SceneTreeItem) => void; open: boolean; onToggle: () => void
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ Tunnels: true, Equipment: true })
  // M03 project-driven inspection
  const baseline = useMemo(baselineMine, [])
  const project = mine ?? baseline
  const groups = sceneGroups(project,scenario,phase,!!mine)
  const selectedGroup=groups.find(group=>group.items.some(item=>item.id===selected))?.title
  useEffect(()=>{if(selectedGroup)setExpanded(old=>old[selectedGroup]?old:{...old,[selectedGroup]:true})},[selectedGroup,selected])
  const searching=query.trim().length>0
  const visibleGroups=searching ? groups.map(group=>({...group,items:group.items.filter(item=>sceneMatches(query,item.name,group.title))})).filter(group=>group.items.length>0) : groups
  const exportProject = () => {
    const url = URL.createObjectURL(new Blob([serializeMineProject(project)], {type:'application/json'}))
    const link = document.createElement('a')
    link.href = url; link.download = project.id + '-v' + project.version + '.json'
    document.body.appendChild(link); link.click(); link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section className={'setup-scene-tree' + (open ? '' : ' is-collapsed')} aria-label="Scene tree">
    <button type="button" className="setup-tree-title" aria-expanded={open} aria-controls="setup-scene-tree-body" onClick={onToggle}><span>Scene tree</span><Chevron open={open} /></button>
    <div id="setup-scene-tree-body" className="setup-tree-scroll" hidden={!open}>
      <button type="button" className="setup-tree-item" onClick={exportProject}>Export section JSON</button>
      {searching && !visibleGroups.length && <p className="scene-search-empty">No matching objects.</p>}
      {visibleGroups.map(group => <section key={group.title} className="setup-tree-group">
        <button type="button" className="setup-tree-group-heading" aria-expanded={searching||!!expanded[group.title]} onClick={() => setExpanded(old => ({ ...old, [group.title]: !old[group.title] }))}><Chevron open={searching||!!expanded[group.title]} /><span>{group.title}</span><small>{group.items.length}</small></button>
        {(searching||expanded[group.title]) && group.items.map(item => <button type="button" key={item.id} className={'setup-tree-item' + (selected === item.id ? ' selected' : '')} aria-pressed={selected === item.id} title={'Select ' + item.name} onClick={() => onSelect(item)}>{item.name}</button>)}
      </section>)}
    </div>
  </section>
}
