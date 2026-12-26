import { reviseMine, validateMineProject, type MineProject, type Tunnel, type Vec3 } from './project'
import { validateTunnelShape, tunnelLength, tunnelPath, curveControl, mineFootprints } from './compiler'
export type PlanPoint = [number, number]
export type MineHistory = { past: MineProject[]; present: MineProject; future: MineProject[] }
export function emptyMine(id: string): MineProject {
  return validateMineProject({schemaVersion:1,id,name:'Untitled mine',version:1,units:'m',levels:[{id:'level-1',name:'Level 1',elevation:0}],tunnels:[],shafts:[],waypoints:[],connections:[],equipment:[],hazards:[]})
}
export function validateEditorProject(project: MineProject): MineProject {
  const p=validateMineProject(project)
  if(p.levels.length!==1||p.shafts.length)throw Error('Mine editor supports one horizontal level only.')
  if(p.tunnels.length>48)throw Error('Maximum 48 tunnels in this editor.')
  const total=p.tunnels.reduce((sum,t)=>{validateTunnelShape(t);return sum+tunnelLength(t)},0)
  if(total>600)throw Error('Maximum total tunnel length is 600 units.')
  mineFootprints(p)
  return p
}
export function startHistory(project: MineProject): MineHistory { return {past:[],present:validateEditorProject(project),future:[]} }
export function commitHistory(history: MineHistory, edit: (draft: MineProject)=>void): MineHistory {
  const present=reviseMine(history.present,edit)
  if(JSON.stringify({...present,version:history.present.version})===JSON.stringify(history.present))return history
  validateEditorProject(present)
  return {past:[...history.past,history.present].slice(-50),present,future:[]}
}
export function undoHistory(h:MineHistory):MineHistory {return h.past.length?{past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]}:h}
export function redoHistory(h:MineHistory):MineHistory {return h.future.length?{past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}:h}
export function snapPoint(p:PlanPoint,step:number):PlanPoint {if(!Number.isFinite(step)||step<=0||!p.every(Number.isFinite))throw Error('Invalid plan coordinate');return p.map(n=>Math.round(n/step)*step) as PlanPoint}
export function appendTunnel(p:MineProject,id:string,a:PlanPoint,b:PlanPoint,bend?:PlanPoint):Tunnel {
  const level=p.levels[0],from:Vec3=[a[0],level.elevation,a[1]],to:Vec3=[b[0],level.elevation,b[1]]
  const t:Tunnel={id,name:'Tunnel '+(p.tunnels.length+1),levelId:level.id,from,to,width:4,height:3.2,profile:'arched'}
  if(bend){const c=curveControl(a,b,bend);t.control=[c[0],level.elevation,c[1]]}
  validateTunnelShape(t);p.tunnels.push(t);return t
}
export function moveTunnel(t:Tunnel,dx:number,dz:number){t.from=[t.from[0]+dx,t.from[1],t.from[2]+dz];t.to=[t.to[0]+dx,t.to[1],t.to[2]+dz];if(t.control)t.control=[t.control[0]+dx,t.control[1],t.control[2]+dz]}
export function planBounds(p:MineProject):[number,number,number,number]{
  const points=p.tunnels.flatMap(t=>tunnelPath(t).flatMap(v=>[[v[0]-t.width/2,v[1]-t.width/2],[v[0]+t.width/2,v[1]+t.width/2]]))
  if(!points.length)return [-20,-15,40,30]
  const xs=points.map(v=>v[0]),zs=points.map(v=>v[1]),x=Math.min(...xs),z=Math.min(...zs)
  return [x-5,z-5,Math.max(10,Math.max(...xs)-x+10),Math.max(10,Math.max(...zs)-z+10)]
}
