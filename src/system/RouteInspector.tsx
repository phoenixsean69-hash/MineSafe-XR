import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, CornerDownRight, MapPin, Route, Scan, X } from 'lucide-react'
import { EDGES, NODES } from './types'
import type { MineEdge, MineNode } from './types'

const GROUPS = [
  ['approach', 'Approach'], ['primary', 'Primary route'], ['alternate', 'Alternate route'],
] as const

type Props = {
  nodes?:readonly MineNode[]; edges?:readonly MineEdge[]
  node: string; blockedIds: readonly string[]; selected: string | null
  onSelect: (id: string | null) => void; onLocate: (id: string) => void
}

export function RouteInspector({ node, blockedIds, selected, onSelect, onLocate, nodes=NODES,edges:graphEdges=EDGES }: Props) {
  const nodeName=(id:string)=>nodes.find(n=>n.id===id)?.name??id
  const sectionName=(edge:MineEdge)=>nodeName(edge.from)+' to '+nodeName(edge.to)
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [menu, setMenu] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const selectedEdge = graphEdges.find(edge => edge.id === selected)
  const closeMenu = (restore = false) => {
    if (restore && menu) document.getElementById('route-select-' + menu)?.focus()
    setMenu(null)
  }
  useEffect(() => {
    if (!menu) return
    menuRef.current?.querySelector('button')?.focus()
    const outside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [menu])
  const toggle = (kind: string) => {
    setMenu(null)
    setCollapsed(old => {
      const next = new Set(old)
      if (next.has(kind)) next.delete(kind); else next.add(kind)
      return next
    })
  }
  const locate = (id: string) => { onLocate(id); closeMenu(true) }
  return <div className="route-inspector-v4" aria-label="Connected route sections">
    <div className="route-position"><div><span>Current position</span><strong>{nodeName(node)}</strong></div></div>
    {GROUPS.map(([kind, label]) => {
      const edges = graphEdges.filter(edge => edge.route === kind)
      const open = !collapsed.has(kind)
      return <section key={kind} className="route-branch">
        <button type="button" className="property-heading route-branch-heading" aria-expanded={open} aria-controls={'route-branch-' + kind} onClick={() => toggle(kind)}>
          {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}<Route aria-hidden="true" />{label}
        </button>
        <div id={'route-branch-' + kind} hidden={!open} className="route-branch-body">
          {edges[0] && <div className="route-root"><MapPin aria-hidden="true" />{nodeName(edges[0].from)}</div>}
          {edges.map(edge => {
            const blocked = blockedIds.includes(edge.id)
            const active = selected === edge.id
            return <div key={edge.id} className={'route-entry' + (active ? ' route-entry-selected' : '')}
              onContextMenu={event => { event.preventDefault(); onSelect(edge.id); setMenu(edge.id) }}>
              <div className="route-entry-line"
                onClick={event => { if (!(event.target as Element).closest('button')) { onSelect(edge.id); setMenu(null) } }}
                onDoubleClick={event => { if (!(event.target as Element).closest('button')) locate(edge.id) }}>
                <CornerDownRight className="route-connector" aria-hidden="true" />
                <div className="route-entry-body">
                  <button id={'route-select-' + edge.id} type="button" className="route-select" aria-pressed={active}
                    aria-label={'Select section ' + sectionName(edge)} title={sectionName(edge)}
                    onClick={() => { onSelect(edge.id); setMenu(null) }} onDoubleClick={() => locate(edge.id)}
                    onKeyDown={event => { if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) { event.preventDefault(); onSelect(edge.id); setMenu(edge.id) } }}>
                    {nodeName(edge.to)}
                  </button>
                  <div className="route-entry-meta">
                    <span className={blocked ? 'route-withdrawn' : 'route-open'}>{blocked ? 'Withdrawn' : 'Open'}</span>
                    <button type="button" className="route-locate" title={'Locate ' + sectionName(edge) + ' in viewport'} aria-label={'Locate ' + sectionName(edge)} onClick={() => locate(edge.id)}>
                      <Scan aria-hidden="true" /><span>Locate</span>
                    </button>
                  </div>
                </div>
              </div>
              {menu === edge.id && <div ref={menuRef} className="route-context" role="group" aria-label={'Actions for ' + sectionName(edge)}
                onContextMenu={event => event.stopPropagation()}
                onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeMenu(true) } }}>
                <button type="button" onClick={() => locate(edge.id)}><Scan aria-hidden="true" />Locate section</button>
                <button type="button" onClick={() => { onSelect(null); closeMenu(true) }}><X aria-hidden="true" />Clear selection</button>
              </div>}
            </div>
          })}
        </div>
      </section>
    })}
    <div className="route-selection-footer" aria-live="polite"><Scan aria-hidden="true" /><span>{selectedEdge ? 'Selected: ' + sectionName(selectedEdge) : 'No section selected'}</span>
      {selectedEdge && <button type="button" title="Clear route selection" aria-label="Clear route selection" onClick={() => onSelect(null)}><X aria-hidden="true" /></button>}
    </div>
  </div>
}
