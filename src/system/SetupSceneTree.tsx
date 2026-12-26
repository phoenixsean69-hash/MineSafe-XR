import { useState } from 'react'
import { TUNNELS } from '../components/world/layout'
import { EDGES, HAZARDS, NODES } from './types'
import type { Point, Scenario } from './types'
import type { DrillPhase } from '../types'

export type SceneTreeItem = { id: string; name: string; center: Point; length: number; routeId?: string }
type Group = { title: string; items: SceneTreeItem[] }
function Chevron({ open }: { open: boolean }) {
  return <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={open ? 'M3 6l5 5 5-5' : 'M6 3l5 5-5 5'} /></svg>
}

export function SetupSceneTree({ scenario, phase, selected, onSelect, open, onToggle }: {
  scenario: Scenario; phase: DrillPhase; selected: string | null; onSelect: (item: SceneTreeItem) => void; open: boolean; onToggle: () => void
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ Tunnels: true, Equipment: true })
  const point = (id: string): Point => NODES.find(n => n.id === id)!.position
  const at = (id: string, name: string, center: Point, length: number): SceneTreeItem => ({ id, name, center, length })
  const groups: Group[] = [
    { title: 'Tunnels', items: TUNNELS.map(t => at('tunnel:' + t.id, t.id.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' '), [t.position[0], t.position[1] + 1, t.position[2]], Math.max(t.scale[0], t.scale[2]))) },
    { title: 'Equipment', items: [at('equipment:loader', 'LHD loader', [2.7, 0.9, 4], 4), at('equipment:fan', 'Ventilation fan', [0, 1.2, -4.8], 2), at('equipment:refuge', 'Refuge Chamber 2', [5.4, 1.12, -5], 3), at('equipment:duct-main', 'Main ventilation duct', [-1.3, 2.55, 3.45], 9.8), at('equipment:duct-crosscut', 'Crosscut ventilation duct', [0.65, 2.52, -1], 5.6)] },
    { title: 'Waypoints', items: NODES.map(n => at('node:' + n.id, n.name, [n.position[0], n.position[1] + 0.9, n.position[2]], 1.5)) },
    { title: 'Route connections', items: EDGES.map(edge => {
      const a = point(edge.from), b = point(edge.to)
      return { ...at('edge:' + edge.id, NODES.find(n => n.id === edge.from)!.name + ' → ' + NODES.find(n => n.id === edge.to)!.name, [(a[0]+b[0])/2, (a[1]+b[1])/2+0.9, (a[2]+b[2])/2], Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])), routeId: edge.id }
    }) },
    { title: 'Hazards', items: [at('hazard:' + scenario.hazard, HAZARDS[scenario.hazard] + (phase === 'idle' ? ' (location)' : ''), scenario.hazard === 'ventilation' ? [0,1.2,-4.8] : scenario.hazard === 'rockfall' ? [2.2,0.9,4] : [2.7,1.2,4], 3)] },
  ]
  return <section className={'setup-scene-tree' + (open ? '' : ' is-collapsed')} aria-label="Scene tree">
    <button type="button" className="setup-tree-title" aria-expanded={open} aria-controls="setup-scene-tree-body" onClick={onToggle}><span>Scene tree</span><Chevron open={open} /></button>
    <div id="setup-scene-tree-body" className="setup-tree-scroll" hidden={!open}>
      {groups.map(group => <section key={group.title} className="setup-tree-group">
        <button type="button" className="setup-tree-group-heading" aria-expanded={!!expanded[group.title]} onClick={() => setExpanded(old => ({ ...old, [group.title]: !old[group.title] }))}><Chevron open={!!expanded[group.title]} /><span>{group.title}</span><small>{group.items.length}</small></button>
        {expanded[group.title] && group.items.map(item => <button type="button" key={item.id} className={'setup-tree-item' + (selected === item.id ? ' selected' : '')} aria-pressed={selected === item.id} title={'Focus ' + item.name} onClick={() => onSelect(item)}>{item.name}</button>)}
      </section>)}
    </div>
  </section>
}
