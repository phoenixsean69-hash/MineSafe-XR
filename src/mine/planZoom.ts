export type PlanBox = [number,number,number,number]
// A wheel step scales the plan around the point under the cursor, not its centre.
export function wheelFactor(delta:number,mode:number):number {
  if(!Number.isFinite(delta))return 1
  const pixels=delta*(mode===1?16:mode===2?400:1)
  return Math.exp(Math.max(-.7,Math.min(.7,pixels*.002)))
}
export function zoomPlan(box:PlanBox,factor:number,anchor?:readonly [number,number]):PlanBox {
  const [x,z,w,h]=box
  if(!Number.isFinite(factor)||factor<=0)return box
  const f=Math.max(5/Math.min(w,h),Math.min(1400/Math.max(w,h),factor))
  const [a,b]=anchor??[x+w/2,z+h/2]
  return [a+(x-a)*f,b+(z-b)*f,w*f,h*f]
}
