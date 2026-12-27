import type { MineProject } from './project'
import type { PlaceKind } from './authoring'
type Props={project:MineProject;selected:string|null;placement:PlaceKind|null;routeStart:string|null;selectable:boolean;size:number;onSelect:(id:string)=>void;onRoutePick:(id:string)=>void}
export function PlanObjects({project,selected,placement,routeStart,selectable,size,onSelect,onRoutePick}:Props){
  const r=Math.max(.18,size/200),font=Math.max(.4,size/85)
  const nodes=new Map(project.waypoints.map(n=>[n.id,n]))
  const points=[...project.equipment.map(e=>({...e,key:'equipment:'+e.id,shape:e.kind==='lamp'?'lamp':'equipment'})),...project.waypoints.map(n=>({...n,key:'node:'+n.id,shape:'node'})),...project.hazards.map(h=>({...h,key:'hazard:'+h.id,shape:'hazard'}))]
  return <g aria-label="Plan objects">
    {project.connections.map(e=>{const a=nodes.get(e.from),b=nodes.get(e.to);if(!a||!b)return null;const active=selected==='edge:'+e.id;return <g key={e.id} onPointerDown={event=>{if(event.button===0&&selectable&&!placement){event.stopPropagation();onSelect('edge:'+e.id)}}}><path d={`M${a.position[0]} ${a.position[2]} L${b.position[0]} ${b.position[2]}`} stroke="transparent" strokeWidth={r*3} fill="none"/><path d={`M${a.position[0]} ${a.position[2]} L${b.position[0]} ${b.position[2]}`} stroke={active?'#ff9f32':e.route==='alternate'?'#8db9dc':'#d4b75f'} strokeWidth={active?2.5:1.6} strokeDasharray={e.route==='alternate'?'5 3':undefined} vectorEffect="non-scaling-stroke" fill="none" pointerEvents="none"/></g>})}
    {points.map(p=>{const x=p.position[0],z=p.position[2],active=selected===p.key||routeStart===p.id&&p.shape==='node',color=active?'#ff9f32':p.shape==='hazard'?'#e69537':p.shape==='lamp'?'#e8d49a':p.shape==='node'&&'openingWidth' in p&&p.openingWidth!==undefined?'#b8ac86':'#a9c5d9';return <g key={p.key} transform={`translate(${x} ${z})`} onPointerDown={event=>{if(event.button!==0)return;if(placement==='connection'&&p.shape==='node'){event.stopPropagation();onRoutePick(p.id)}else if(selectable&&!placement){event.stopPropagation();onSelect(p.key)}}}>
      <circle r={r*1.8} fill="transparent"/>
      {p.shape==='node'?<circle r={r*.7} fill="#151b20" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke"/>:p.shape==='hazard'?<path d={`M0 ${-r}L${r} ${r}H${-r}Z`} fill="#293138" stroke={color} vectorEffect="non-scaling-stroke"/>:<rect x={-r} y={-r} width={r*2} height={r*2} fill={p.shape==='lamp'?'#e8d49a':'#293138'} stroke={color} strokeWidth={active?2:1.3} vectorEffect="non-scaling-stroke"/>}
      {active&&<text x={r*1.5} y={-r*1.3} fill="#f1f6fa" fontSize={font} paintOrder="stroke" stroke="#151b20" strokeWidth={font*.17} pointerEvents="none">{p.name}</text>}
    </g>})}
  </g>
}
/* M11 wall waypoints and infrastructure */
