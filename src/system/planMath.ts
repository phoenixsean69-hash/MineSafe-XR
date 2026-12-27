import type { CompiledMine, PlanXY } from '../mine/compiler'
import type { PlanBox } from '../mine/planZoom'

export function reviewPlanBounds(mine: CompiledMine): PlanBox {
  const points = mine.joined.footprints.flatMap(f => f.points).concat(
    [...mine.project.equipment, ...mine.project.hazards, ...mine.project.waypoints].map(e => [e.position[0], e.position[2]] as PlanXY))
  if (!points.length) return [-10,-10,20,20]
  let x=Infinity,z=Infinity,r=-Infinity,b=-Infinity
  for(const p of points){x=Math.min(x,p[0]);z=Math.min(z,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1])}
  const pad=Math.max(2,Math.max(r-x,b-z)*.08)
  return [x-pad,z-pad,Math.max(1,r-x+2*pad),Math.max(1,b-z+2*pad)]
}
export function nicePlanStep(value:number):number {
  if(!Number.isFinite(value)||value<=0)return 1
  const base=10**Math.floor(Math.log10(value)), ratio=value/base
  return base*(ratio>=5?5:ratio>=2?2:1)
}
export function planDistance(a:PlanXY,b:PlanXY):number {return Math.hypot(b[0]-a[0],b[1]-a[1])}
export function displayLength(n:number,units:'m'|'scene'):string {
  return new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)+(units==='m'?' m':' su')
}
