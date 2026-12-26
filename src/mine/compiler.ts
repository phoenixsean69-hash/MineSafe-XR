import { validateMineProject } from './project'
import type { MineProject, Tunnel, Vec3 } from './project'

export type CompiledTunnel = { id: string; name: string; position: Vec3; scale: Vec3; along: 'x' | 'z'; yaw: number; profile: Tunnel['profile']; opening?: Tunnel['opening'] }
export type CompiledRoute = { id: string; from: Vec3; to: Vec3; route: 'approach' | 'primary' | 'alternate' }
export type CompiledMine = { project: MineProject; tunnels: CompiledTunnel[]; routes: CompiledRoute[]; grid: { center: Vec3; size: number; divisions: number } }
const EPS=1e-6
function check(ok: unknown, message:string): asserts ok { if(!ok) throw new Error(message) }

export function compileTunnel(t: Tunnel): CompiledTunnel {
  const dx=t.to[0]-t.from[0], dz=t.to[2]-t.from[2], length=Math.hypot(dx,dz)
  check(Math.abs(t.to[1]-t.from[1])<EPS, 'Sloped tunnels are not supported in M03: '+t.name)
  check(length>=0.5 && length<=160 && t.width>=1 && t.width<=20 && t.height>=1.5 && t.height<=12, 'Tunnel dimensions outside M03 preview limits: '+t.name)
  const along = Math.abs(dx)<EPS ? 'z' : 'x'
  // Preserve legacy world-axis opening conventions for axis-aligned passages.
  const yaw = Math.abs(dx)<EPS || Math.abs(dz)<EPS ? 0 : -Math.atan2(dz,dx)
  return {id:t.id,name:t.name,position:[(t.from[0]+t.to[0])/2,t.from[1],(t.from[2]+t.to[2])/2],scale:along==='z'?[t.width,t.height,length]:[length,t.height,t.width],along,yaw,profile:t.profile,...(t.opening?{opening:{...t.opening}}:{})}
}
function local(t:CompiledTunnel,p:Vec3): Vec3 {
  const x=p[0]-t.position[0],z=p[2]-t.position[2],c=Math.cos(t.yaw),s=Math.sin(t.yaw)
  return [c*x-s*z,p[1]-t.position[1],s*x+c*z]
}
export function onCompiledFloor(t:CompiledTunnel,p:Vec3):boolean {
  const a=local(t,p); return Math.abs(a[1])<=EPS && Math.abs(a[0])<=t.scale[0]/2+EPS && Math.abs(a[2])<=t.scale[2]/2+EPS
}
// Exact parametric clipping against each oriented floor rectangle; union the
// intervals to detect gaps without relying on a finite set of sampled points.
function floorInterval(t:CompiledTunnel,a:Vec3,b:Vec3): [number,number] | null {
  const p=local(t,a),q=local(t,b); if(Math.abs(p[1])>EPS || Math.abs(q[1])>EPS)return null
  let lo=0,hi=1
  for(const axis of [0,2] as const){const h=t.scale[axis]/2+EPS,d=q[axis]-p[axis];if(Math.abs(d)<EPS){if(Math.abs(p[axis])>h)return null;continue}const x=(-h-p[axis])/d,y=(h-p[axis])/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>hi)return null}
  return [lo,hi]
}
export function routeOnFloors(tunnels:CompiledTunnel[],a:Vec3,b:Vec3):boolean {
  const ranges=tunnels.map(t=>floorInterval(t,a,b)).filter((r):r is [number,number]=>r!==null).sort((a,b)=>a[0]-b[0]);let end=0
  for(const [lo,hi] of ranges){if(lo>end+1e-8)return false;end=Math.max(end,hi);if(end>=1-1e-8)return true}return false
}
export function compileMine(input: unknown): CompiledMine {
  const project=validateMineProject(input)
  check(project.levels.length===1 && project.shafts.length===0,'M03 supports a single horizontal level only; shafts and ramps come later.')
  check(project.tunnels.length>0 && project.tunnels.length<=48,'Use 1–48 tunnels in an M03 preview.')
  check(project.equipment.length<=64 && project.hazards.length<=32 && project.waypoints.length<=200 && project.connections.length<=300,'Project exceeds M03 preview object limits.')
  const tunnels=project.tunnels.map(compileTunnel)
  check(tunnels.reduce((n,t)=>n+Math.max(t.scale[0],t.scale[2]),0)<=600,'Total tunnel length exceeds the M03 preview budget (600 units).')
  const nodes=new Map(project.waypoints.map(n=>[n.id,n.position]))
  for(const n of project.waypoints)check(tunnels.some(t=>onCompiledFloor(t,n.position)),'Waypoint outside the tunnel floor: '+n.name)
  const routes=project.connections.map(e=>{const from=nodes.get(e.from)!,to=nodes.get(e.to)!;check(routeOnFloors(tunnels,from,to),'Route leaves the tunnel floor: '+e.id);return {id:e.id,from,to,route:e.route}})
  for(const e of project.equipment)if(e.kind==='duct')check(e.length!<=160,'Duct length exceeds M03 preview budget: '+e.name)
  const points:Vec3[]=[]
  for(const t of tunnels){const c=Math.cos(t.yaw),s=Math.sin(t.yaw);for(const x of [-t.scale[0]/2,t.scale[0]/2])for(const z of [-t.scale[2]/2,t.scale[2]/2])points.push([t.position[0]+c*x+s*z,t.position[1],t.position[2]-s*x+c*z])}
  for(const e of [...project.equipment,...project.hazards]) points.push(e.position)
  const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minZ=Math.min(...points.map(p=>p[2])),maxZ=Math.max(...points.map(p=>p[2]))
  const size=Math.max(20,Math.ceil((Math.max(maxX-minX,maxZ-minZ)+8)/10)*10)
  check(size<=700,'Project extent exceeds M03 preview budget (700 units).')
  const y=project.levels[0].elevation
  check(points.every(p=>Math.abs(p[0])<=10000&&Math.abs(p[2])<=10000&&Math.abs(p[1]-y)<=100),'Coordinates outside M03 preview bounds.')
  return {project,tunnels,routes,grid:{center:[(minX+maxX)/2,y-.76,(minZ+maxZ)/2],size,divisions:Math.min(100,Math.round(size))}}
}
