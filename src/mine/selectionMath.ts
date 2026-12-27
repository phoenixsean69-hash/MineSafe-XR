export type XY = [number, number]
type Polygon = { points: XY[] }
const EPS = 1e-7
const cross = (a: XY, b: XY) => a[0]*b[1]-a[1]*b[0]
const sub = (a: XY, b: XY): XY => [a[0]-b[0],a[1]-b[1]]
// Convex footprints from the compiler are counter-clockwise. Include shared boundaries.
export function selectedIntervals(polygons: readonly Polygon[], a: XY, b: XY): [number,number][] {
  const d=sub(b,a), intervals:[number,number][]=[]
  for(const poly of polygons){
    let lo=0,hi=1,valid=true
    for(let i=0;i<poly.points.length;i++){
      const p=poly.points[i], e=sub(poly.points[(i+1)%poly.points.length],p)
      const v=cross(e,sub(a,p)),r=cross(e,d)
      if(Math.abs(r)<EPS){if(v < -EPS){valid=false;break}continue}
      const t=(-EPS-v)/r
      if(r>0)lo=Math.max(lo,t);else hi=Math.min(hi,t)
      if(lo>hi){valid=false;break}
    }
    if(valid&&hi-lo>EPS)intervals.push([lo,hi])
  }
  intervals.sort((a,b)=>a[0]-b[0])
  const merged:[number,number][]=[]
  for(const x of intervals){const last=merged[merged.length-1];if(last&&x[0]<=last[1]+EPS)last[1]=Math.max(last[1],x[1]);else merged.push([...x])}
  return merged
}
export function distanceToPath(p:XY,path:readonly XY[]):number{
  let best=Infinity
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz
    const t=s>EPS?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/s)):0
    best=Math.min(best,Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t))
  }
  return best
}
export function nearestTunnel(p:XY, paths:readonly {id:string;path:XY[]}[]):string|null{
  let id:string|null=null,best=Infinity
  for(const item of paths){const d=distanceToPath(p,item.path);if(d<best-EPS||(Math.abs(d-best)<=EPS&&(id===null||item.id<id))){best=d;id=item.id}}
  return id
}
export function selectionClick(button:number,delta:number):boolean{return button===0&&Number.isFinite(delta)&&delta<=4}
