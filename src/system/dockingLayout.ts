export type DockEdge = 'left' | 'right'
export type DockSlot = 'side' | 'bottom'
export type DockTarget = DockEdge | 'bottom'
export type SplitAxis = 'vertical' | 'horizontal'
export type DockLayout<T extends string> = { side:T; bottom:T; width:number; height:number; edge:DockEdge }
export const SPLIT_LIMITS = { vertical:[18,55], horizontal:[15,55] } as const
export function clampSplit(axis:SplitAxis,n:number){
  const [min,max]=SPLIT_LIMITS[axis]
  return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min
}
// A dock occupies a percentage of the available work area, not the window.
export function resizeDock(axis:SplitAxis,edge:DockEdge,start:number,delta:number,extent:number){
  if(!Number.isFinite(delta)||!Number.isFinite(extent)||extent<=0)return clampSplit(axis,start)
  const direction=axis==='vertical'&&edge==='left'?1:-1
  return clampSplit(axis,start+direction*delta/extent*100)
}
// Moving into an occupied slot exchanges panels. Empty slots are valid destinations.
export function moveDock<T extends string>(layout:DockLayout<T>,from:DockSlot,target:DockTarget):DockLayout<T>{
  if(layout[from]==='none')return layout
  const to=target==='bottom'?'bottom':'side'
  const edge=target==='bottom'?layout.edge:target
  return from===to?{...layout,edge}:{...layout,side:layout.bottom,bottom:layout.side,edge}
}
