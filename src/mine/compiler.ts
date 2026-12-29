import { validateMineProject } from './project'
import type { MineProject, Tunnel, Vec3 } from './project'

export type CompiledTunnel = { id: string; name: string; position: Vec3; scale: Vec3; along: 'x' | 'z'; yaw: number; profile: Tunnel['profile']; opening?: Tunnel['opening'] }
export type CompiledRoute = { id: string; from: Vec3; to: Vec3; route: 'approach' | 'primary' | 'alternate' }
export type CompiledMine = { project: MineProject; tunnels: CompiledTunnel[]; routes: CompiledRoute[]; joined: JoinedGeometry; grid: { center: Vec3; size: number; divisions: number } }
const EPS=1e-6
function check(ok: unknown, message:string): asserts ok { if(!ok) throw new Error(message) }

export function compileTunnel(t: Tunnel): CompiledTunnel {
  const dx=t.to[0]-t.from[0], dz=t.to[2]-t.from[2], length=Math.hypot(dx,dz)
  check(Math.abs(t.to[1]-t.from[1])<EPS, 'Sloped tunnels are not supported in M03: '+t.name)
  check(Number.isFinite(length) && length>=0.5 && t.width>=1 && t.width<=20 && t.height>=1.5 && t.height<=12, 'Tunnel dimensions outside M03 preview limits: '+t.name)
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
  check(project.tunnels.length>0 && project.tunnels.length<=128,'Use 1–128 tunnels in a mine preview.')
  check(project.equipment.length<=64 && project.hazards.length<=32 && project.waypoints.length<=512 && project.connections.length<=1024,'Project exceeds M03 preview object limits.')
  const tunnels=project.tunnels.map(compileTunnel)
  const joined=joinGeometry(project)
  const nodes=new Map(project.waypoints.map(n=>[n.id,n.position]))
  for(const n of project.waypoints)check(Math.abs(n.position[1]-project.levels[0].elevation)<EPS && pointOnJoinedFloor(joined.footprints,xy(n.position)),'Waypoint outside the tunnel floor: '+n.name)
  const routes=project.connections.map(e=>{const from=nodes.get(e.from)!,to=nodes.get(e.to)!;check(routeOnJoinedFloors(joined.footprints,xy(from),xy(to)),'Route leaves the tunnel floor: '+e.id);return {id:e.id,from,to,route:e.route}})
  for(const e of project.equipment)if(e.kind==='duct')check(e.length!<=160,'Duct length exceeds M03 preview budget: '+e.name)
  const points:Vec3[]=[]
  for(const f of joined.footprints)for(const p of f.points)points.push([p[0],project.levels[0].elevation,p[1]])
  for(const e of [...project.equipment,...project.hazards]) points.push(e.position)
  const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minZ=Math.min(...points.map(p=>p[2])),maxZ=Math.max(...points.map(p=>p[2]))
  const size=Math.max(20,Math.ceil((Math.max(maxX-minX,maxZ-minZ)+8)/10)*10)
  const y=project.levels[0].elevation
  check(points.every(p=>Math.abs(p[1]-y)<=100),'Object elevation outside preview bounds.')
  return {project,tunnels,routes,joined,grid:{center:[(minX+maxX)/2,y-.76,(minZ+maxZ)/2],size,divisions:Math.min(100,Math.round(size))}}
}

// M05 joined plan geometry. X/Z footprints are the source of both the plan and preview.
export type PlanXY = [number,number]
export type Footprint = { tunnelId:string; height:number; points:PlanXY[] }
export type Boundary = { a:PlanXY; b:PlanXY; height:number }
export type JoinedGeometry = { footprints:Footprint[]; floor:number[]; boundary:Boundary[]; walls:Boundary[] }
const sub=(a:PlanXY,b:PlanXY):PlanXY=>[a[0]-b[0],a[1]-b[1]]
const add=(a:PlanXY,b:PlanXY):PlanXY=>[a[0]+b[0],a[1]+b[1]]
const mul=(a:PlanXY,k:number):PlanXY=>[a[0]*k,a[1]*k]
const dot=(a:PlanXY,b:PlanXY)=>a[0]*b[0]+a[1]*b[1]
const cross=(a:PlanXY,b:PlanXY)=>a[0]*b[1]-a[1]*b[0]
const mag=(a:PlanXY)=>Math.hypot(...a)
const normal=(a:PlanXY):PlanXY=>[-a[1]/mag(a),a[0]/mag(a)]
const xy=(p:Vec3):PlanXY=>[p[0],p[2]]
const lerp=(a:PlanXY,b:PlanXY,t:number)=>add(a,mul(sub(b,a),t))
export function tunnelPath(t:Tunnel):PlanXY[]{
  const a=xy(t.from),b=xy(t.to); if(!t.control)return [a,b]
  const c=xy(t.control),ab=sub(b,a),ac=sub(c,a),cb=sub(b,c)
  check(mag(ab)>=.5&&mag(ac)>=.25&&mag(cb)>=.25,'Curve endpoints and control must be distinct: '+t.name)
  // Require a forward-moving, non-cusped curve. Tighter bends can be drawn as multiple curves.
  check(dot(ac,ab)>EPS&&dot(cb,ab)>EPS,'Curve control must lie forward between the two ends: '+t.name)
  // Adapt curve sampling to the topology budget instead of rejecting large curves.
  const count=Math.min(32,Math.max(4,Math.ceil(Math.sqrt(mag(add(sub(a,mul(c,2)),b))/.04))))
  const path=Array.from({length:count+1},(_,i)=>{const u=i/count;return lerp(lerp(a,c,u),lerp(c,b,u),u)})
  for(let i=0;i<path.length-1;i++)check(mag(sub(path[i+1],path[i]))>=.02,'Curve is too tight: '+t.name)
  return path
}
export function tunnelLength(t:Tunnel){const p=tunnelPath(t);return p.slice(1).reduce((s,v,i)=>s+mag(sub(v,p[i])),0)}
export function curveControl(a:PlanXY,b:PlanXY,bend:PlanXY):PlanXY{return sub(mul(bend,2),mul(add(a,b),.5))}
export function tunnelBend(t:Tunnel):PlanXY|null{return t.control?lerp(lerp(xy(t.from),xy(t.control),.5),lerp(xy(t.control),xy(t.to),.5),.5):null}
export function planPath(t:Tunnel){const a=xy(t.from),b=xy(t.to);return `M ${a.join(' ')} ${t.control?'Q '+xy(t.control).join(' '):'L'} ${b.join(' ')}`}
export function validateTunnelShape(t:Tunnel){
  compileTunnel(t)
  const path=tunnelPath(t)
  // Reject a bend whose inside offset would fold over itself.
  if(t.control){const a=xy(t.from),b=xy(t.to),c=xy(t.control),v=sub(c,a),w=sub(add(a,b),mul(c,2));const k=dot(w,w);const q=k>EPS?Math.max(0,Math.min(1,-dot(v,w)/k)):0;const speed=mag(add(v,mul(w,q)));const curvature=Math.abs(cross(v,w))/(2*speed**3);check(Number.isFinite(curvature)&&curvature*t.width/2<.95,'Bend too tight for tunnel width: '+t.name)}
  return path
}
function polygonArea(p:PlanXY[]){return p.reduce((s,a,i)=>s+cross(a,p[(i+1)%p.length]),0)/2}
function ccw(p:PlanXY[]){return polygonArea(p)<0?[...p].reverse():p}
function quadPieces(t:Tunnel):Footprint[]{
  const p=validateTunnelShape(t),h=t.width/2,n=p.slice(1).map((b,i)=>normal(sub(b,p[i])))
  const offsets=p.map((_,i)=>{if(i===0)return mul(n[0],h);if(i===p.length-1)return mul(n[n.length-1],h);const m=add(n[i-1],n[i]);const denom=dot(m,n[i]);return mul(m,h/denom)})
  return p.slice(1).map((b,i)=>({tunnelId:t.id,height:t.height,points:ccw([add(p[i],offsets[i]),sub(p[i],offsets[i]),sub(b,offsets[i+1]),add(b,offsets[i+1])])}))
}
function nearestOnSegment(p:PlanXY,a:PlanXY,b:PlanXY){const d=sub(b,a);return lerp(a,b,Math.max(0,Math.min(1,dot(sub(p,a),d)/dot(d,d))))}
/** Snap to actual endpoints first, then to the nearest centreline. Grid is the fallback. */
export function snapToNetwork(p:PlanXY,tunnels:Tunnel[],tolerance:number):PlanXY|null{
  let best:PlanXY|null=null,dist=tolerance
  const paths=tunnels.map(tunnelPath)
  for(const a of paths)for(const q of [a[0],a[a.length-1]]){const d=mag(sub(q,p));if(d<=dist){dist=d;best=q}}
  if(best)return best
  for(const a of paths)for(let i=1;i<a.length;i++){const q=nearestOnSegment(p,a[i-1],a[i]),d=mag(sub(q,p));if(d<=dist){dist=d;best=q}}
  return best
}
export function mineFootprints(project:MineProject):Footprint[]{
  const result=project.tunnels.flatMap(quadPieces)
  const paths=project.tunnels.map(t=>({t,p:tunnelPath(t)}))
  // A shared terminal gets a round joint, eliminating the wedge at an angled connection.
  // The smaller width is used so a narrow branch cannot widen the entire main drift.
  const done=new Set<string>()
  for(let i=0;i<paths.length;i++)for(let j=i+1;j<paths.length;j++){
    const a=paths[i],b=paths[j]
    for(const u of [a.p[0],a.p[a.p.length-1]])for(const v of [b.p[0],b.p[b.p.length-1]]){
      if(mag(sub(u,v))>EPS)continue
      const key=u.map(n=>n.toFixed(6)).join(',')+':'+Math.min(a.t.width,b.t.width)
      if(done.has(key))continue;done.add(key)
      const r=Math.min(a.t.width,b.t.width)/2
      result.push({tunnelId:a.t.id,height:Math.min(a.t.height,b.t.height),points:Array.from({length:16},(_,k)=>add(u,[r*Math.cos(k*Math.PI/8),r*Math.sin(k*Math.PI/8)]))})
    }
  }
  check(result.length<=1600,'Joined geometry exceeds 1600 footprint pieces; use fewer curves.')
  return result
}
export function footprintPath(p:Footprint){return 'M '+p.points.map(v=>v.join(' ')).join(' L ')+' Z'}
function inside(poly:Footprint,p:PlanXY){return poly.points.every((a,i)=>cross(sub(poly.points[(i+1)%poly.points.length],a),sub(p,a))>=-EPS)}
export function pointOnJoinedFloor(polys:Footprint[],p:PlanXY){return polys.some(f=>inside(f,p))}
function clipInterval(poly:Footprint,a:PlanXY,b:PlanXY):[number,number]|null{
  let lo=0,hi=1;const d=sub(b,a)
  for(let i=0;i<poly.points.length;i++){const p=poly.points[i],e=sub(poly.points[(i+1)%poly.points.length],p);const v=cross(e,sub(a,p)),r=cross(e,d);if(Math.abs(r)<EPS){if(v< -EPS)return null;continue}const x=(-EPS-v)/r;if(r>0)lo=Math.max(lo,x);else hi=Math.min(hi,x);if(lo>hi)return null}
  return [lo,hi]
}
export function routeOnJoinedFloors(polys:Footprint[],a:PlanXY,b:PlanXY){const intervals=polys.map(p=>clipInterval(p,a,b)).filter((i):i is [number,number]=>i!==null).sort((a,b)=>a[0]-b[0]);let end=0;for(const [lo,hi] of intervals){if(lo>end+1e-8)return false;end=Math.max(end,hi);if(end>=1-1e-8)return true}return false}
type Edge={a:PlanXY;b:PlanXY;height:number}
const edgesOf=(p:Footprint):Edge[]=>p.points.map((a,i)=>({a,b:p.points[(i+1)%p.points.length],height:p.height}))
function zAt(e:Edge,x:number){return e.a[1]+(e.b[1]-e.a[1])*(x-e.a[0])/(e.b[0]-e.a[0])}
function edgeCrossX(a:Edge,b:Edge):number|null{
  const r=sub(a.b,a.a),s=sub(b.b,b.a),d=cross(r,s);if(Math.abs(d)<EPS)return null
  const q=sub(b.a,a.a),u=cross(q,s)/d,v=cross(q,r)/d;return u>EPS&&u<1-EPS&&v>EPS&&v<1-EPS?a.a[0]+r[0]*u:null
}
type Band={lo:Edge;hi:Edge}
function bandsAt(polys:Edge[][],x:number):Band[]{
  const intervals:Band[]=[]
  for(const edges of polys){const hits=edges.filter(e=>Math.min(e.a[0],e.b[0])<x&&Math.max(e.a[0],e.b[0])>x).sort((a,b)=>zAt(a,x)-zAt(b,x));if(hits.length>=2)intervals.push({lo:hits[0],hi:hits[hits.length-1]})}
  intervals.sort((a,b)=>zAt(a.lo,x)-zAt(b.lo,x));const result:Band[]=[]
  for(const v of intervals){const prev=result[result.length-1];if(!prev||zAt(v.lo,x)>zAt(prev.hi,x)+EPS)result.push({...v});else if(zAt(v.hi,x)>zAt(prev.hi,x))prev.hi=v.hi}
  return result
}
function mergeEdges(edges:Boundary[]):Boundary[]{
  const result:Boundary[]=[]
  for(const e of edges){if(mag(sub(e.b,e.a))<EPS)continue;let found=false;for(const q of result){const a=sub(q.b,q.a),b=sub(e.b,e.a);if(Math.abs(q.height-e.height)>EPS||Math.abs(cross(a,b))>EPS*mag(a)*mag(b)||dot(a,b)<=0)continue;if(mag(sub(q.b,e.a))<EPS){q.b=e.b;found=true;break}if(mag(sub(e.b,q.a))<EPS){q.a=e.a;found=true;break}}if(!found)result.push({...e})}
  return result
}
/** Sweep union: tessellate the floor once and emit only exterior edges (including holes). */
// M11: openings are attached to waypoints in world coordinates, not to a wall mesh index.
// Walk only the same continuous wall; stop at corners, ambiguous junctions and existing portals.
const portalDot=(a:Boundary,b:Boundary)=>dot(sub(a.b,a.a),sub(b.b,b.a))/(mag(sub(a.b,a.a))*mag(sub(b.b,b.a)))
function portalNearest(walls:readonly Boundary[],point:PlanXY,tolerance:number){
  let best:{edge:number;t:number;point:PlanXY;distance:number}|undefined
  for(let i=0;i<walls.length;i++){
    const e=walls[i],d=sub(e.b,e.a),ll=dot(d,d);if(ll<EPS*EPS)continue
    const t=Math.max(0,Math.min(1,dot(sub(point,e.a),d)/ll)),p=lerp(e.a,e.b,t),distance=mag(sub(p,point))
    if(distance<=tolerance&&(!best||distance<best.distance))best={edge:i,t,point:p,distance}
  }
  return best
}
function portalIntervals(walls:readonly Boundary[],edge:number,t:number,width:number):Map<number,[number,number][]>|undefined{
  const cuts=new Map<number,[number,number][]>()
  for(const direction of [-1,1] as const){
    let i=edge,u=t,remaining=width/2
    const seen=new Set<number>()
    while(remaining>EPS){
      if(seen.has(i))return;seen.add(i)
      const e=walls[i],l=mag(sub(e.b,e.a));if(l<EPS)return
      const take=Math.min(remaining,l*(direction===1?1-u:u)),v=u+direction*take/l
      if(take>EPS){const ranges=cuts.get(i)??[];ranges.push([Math.min(u,v),Math.max(u,v)]);cuts.set(i,ranges)}
      remaining-=take;if(remaining<=EPS)break
      const endpoint=direction===1?e.b:e.a
      const next=walls.map((w,j)=>({w,j})).filter(({w,j})=>j!==i&&mag(sub(direction===1?w.a:w.b,endpoint))<EPS)
      if(next.length!==1||portalDot(e,next[0].w)<.75)return
      i=next[0].j;u=direction===1?0:1
    }
  }
  // A tiny closed wall loop must not be cut twice from opposite directions.
  for(const ranges of cuts.values())if(ranges.length>1&&ranges[0][0]<ranges[1][1]-EPS&&ranges[1][0]<ranges[0][1]-EPS)return
  return cuts
}
export function wallWaypointAnchor(project:MineProject,point:PlanXY,width=1.5,tolerance=.45):PlanXY|undefined{
  if(!Number.isFinite(width)||width<.6||width>6)throw Error('Opening width must be between 0.6 and 6 units.')
  if(!project.tunnels.length)return
  const walls=joinGeometry(project,mineFootprints(project),false).walls,hit=portalNearest(walls,point,tolerance)
  if(!hit)return
  if(!portalIntervals(walls,hit.edge,hit.t,width))throw Error('Opening does not fit on this wall. Move away from a corner or portal, or reduce the width.')
  return hit.point
}
function cutWaypointOpenings(project:MineProject,walls:Boundary[]):Boundary[]{
  const cuts=new Map<number,[number,number][]>()
  for(const n of project.waypoints){
    if(n.openingWidth===undefined)continue
    const hit=portalNearest(walls,xy(n.position),1e-4)
    if(!hit)continue // Joining another tunnel may remove the original wall entirely.
    const opening=portalIntervals(walls,hit.edge,hit.t,n.openingWidth)
    if(!opening)continue // A geometry edit can shorten the wall; never cut a different wall.
    for(const [i,ranges] of opening)cuts.set(i,[...(cuts.get(i)??[]),...ranges])
  }
  return walls.flatMap((edge,i)=>{
    const ranges=cuts.get(i);if(!ranges)return [edge]
    let start=0;const pieces:Boundary[]=[]
    for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){if(a>start+EPS)pieces.push({a:lerp(edge.a,edge.b,start),b:lerp(edge.a,edge.b,a),height:edge.height});start=Math.max(start,b)}
    if(start<1-EPS)pieces.push({a:lerp(edge.a,edge.b,start),b:edge.b,height:edge.height})
    return pieces
  })
}

export function joinGeometry(project:MineProject,footprints=mineFootprints(project),withWaypoints=true):JoinedGeometry{
  const polyEdges=footprints.map(edgesOf),all=polyEdges.flat(),xs=all.map(e=>e.a[0]);
  // M15B: sweep bounding boxes before exact segment intersection. Keep the
  // original pair argument order to preserve floating-point geometry results.
  const boxes=all.map((edge,index)=>({edge,index,minX:Math.min(edge.a[0],edge.b[0]),maxX:Math.max(edge.a[0],edge.b[0]),minZ:Math.min(edge.a[1],edge.b[1]),maxZ:Math.max(edge.a[1],edge.b[1])})).sort((a,b)=>a.minX-b.minX||a.index-b.index)
  let active:typeof boxes=[]
  for(const b of boxes){
    active=active.filter(a=>a.maxX+EPS>=b.minX)
    for(const a of active){
      if(a.maxZ+EPS<b.minZ||b.maxZ+EPS<a.minZ)continue
      const x=a.index<b.index?edgeCrossX(a.edge,b.edge):edgeCrossX(b.edge,a.edge)
      if(x!==null)xs.push(x)
    }
    active.push(b)
  }
  xs.sort((a,b)=>a-b);const events=xs.filter((x,i)=>i===0||x-xs[i-1]>EPS);check(events.length<=16000,'Too many overlapping junctions for preview.')
  const floor:number[]=[],boundary:Boundary[]=[],y=project.levels[0].elevation
  const tri=(a:PlanXY,b:PlanXY,c:PlanXY)=>{if(Math.abs(cross(sub(b,a),sub(c,a)))>EPS){for(const p of [a,c,b])floor.push(p[0],y,p[1])}}
  // M15B: only polygons crossing the current sweep slab can contribute a band.
  // Preserve input order for equal-height/tied intervals.
  const polygonBounds=polyEdges.map(edges=>({edges,min:Math.min(...edges.map(e=>e.a[0])),max:Math.max(...edges.map(e=>e.a[0]))}))
  let left:Band[]=[]
  for(let i=0;i<events.length;i++){
    const x=events[i],next=events[i+1],mid=(x+(next??x))/2,right=next===undefined?[]:bandsAt(polygonBounds.filter(p=>p.min<mid&&p.max>mid).map(p=>p.edges),mid)
    const l=left.map(b=>({lo:zAt(b.lo,x),hi:zAt(b.hi,x),height:Math.min(b.lo.height,b.hi.height)})),r=right.map(b=>({lo:zAt(b.lo,x),hi:zAt(b.hi,x),height:Math.min(b.lo.height,b.hi.height)}))
    const zs=[...l,...r].flatMap(b=>[b.lo,b.hi]).sort((a,b)=>a-b)
    for(let j=1;j<zs.length;j++){const lo=zs[j-1],hi=zs[j];if(hi-lo<EPS)continue;const m=(lo+hi)/2,a=l.find(b=>m>b.lo&&m<b.hi),b=r.find(b=>m>b.lo&&m<b.hi);if(!!a===!!b)continue;boundary.push(a?{a:[x,lo],b:[x,hi],height:a.height}:{a:[x,hi],b:[x,lo],height:b!.height})}
    if(next!==undefined)for(const b of right){const a:PlanXY=[x,zAt(b.lo,x)],c:PlanXY=[next,zAt(b.lo,next)],d:PlanXY=[next,zAt(b.hi,next)],e:PlanXY=[x,zAt(b.hi,x)];tri(a,c,d);tri(a,d,e);boundary.push({a,b:c,height:b.lo.height},{a:d,b:e,height:b.hi.height})}
    left=right
  }
  const merged=mergeEdges(boundary)
  // Leave the two end portals open and preserve manually specified side openings.
  const paths=project.tunnels.map(t=>({t,path:tunnelPath(t)}))
  const walls=merged.flatMap(edge=>{
    const d=sub(edge.b,edge.a),length=mag(d),mid=lerp(edge.a,edge.b,.5);let cuts:[number,number][]=[]
    for(const {t,path} of paths){
      for(const [a,b] of [[path[0],path[1]],[path[path.length-1],path[path.length-2]]]){const v=sub(b,a);if(Math.abs(dot(d,v))<=EPS*length*mag(v)&&Math.abs(dot(sub(mid,a),v))<=EPS*mag(v)&&Math.abs(dot(sub(mid,a),normal(v)))<=t.width/2+EPS){const z=normal(v),p=dot(sub(edge.a,a),z),q=dot(sub(edge.b,a),z),w=t.width/2;const f=(-w-p)/(q-p),g=(w-p)/(q-p);cuts.push([Math.max(0,Math.min(f,g)),Math.min(1,Math.max(f,g))])}}
      if(t.opening){const c=compileTunnel(t),a=local(c,[edge.a[0],c.position[1],edge.a[1]]),b=local(c,[edge.b[0],c.position[1],edge.b[1]]),u=c.along==='x'?0:2,v=c.along==='x'?2:0,side=t.opening.side*t.width/2;if(Math.abs(a[v]-side)<EPS&&Math.abs(b[v]-side)<EPS&&Math.abs(b[u]-a[u])>EPS){const lo=t.opening.center-t.opening.width/2,hi=t.opening.center+t.opening.width/2,f=(lo-a[u])/(b[u]-a[u]),g=(hi-a[u])/(b[u]-a[u]);cuts.push([Math.max(0,Math.min(f,g)),Math.min(1,Math.max(f,g))])}}
    }
    cuts=cuts.filter(([a,b])=>b>a+EPS).sort((a,b)=>a[0]-b[0]);let start=0;const pieces:Boundary[]=[];for(const [a,b] of cuts){if(a>start+EPS)pieces.push({a:lerp(edge.a,edge.b,start),b:lerp(edge.a,edge.b,a),height:edge.height});start=Math.max(start,b)}if(start<1-EPS)pieces.push({a:lerp(edge.a,edge.b,start),b:edge.b,height:edge.height});return pieces
  })
  const finalWalls=withWaypoints?cutWaypointOpenings(project,walls):walls
  check(floor.length>0&&finalWalls.length<=16000,'Joined floor or wall geometry exceeds preview limits.')
  return {footprints,floor,boundary:merged,walls:finalWalls}
}
/* M11 wall waypoints and infrastructure */
