import { useRef, useState, type RefObject } from 'react'
import { clampSplit, resizeDock, SPLIT_LIMITS, type DockEdge, type SplitAxis } from './dockingLayout'

type Props={axis:SplitAxis;edge:DockEdge;value:number;grid:RefObject<HTMLDivElement>;onResize:(value:number)=>void}
export function DockSplitter({axis,edge,value,grid,onResize}:Props){
  const drag=useRef<{id:number;origin:number;start:number;extent:number}|null>(null)
  const [active,setActive]=useState(false)
  const vertical=axis==='vertical',coord=(e:{clientX:number;clientY:number})=>vertical?e.clientX:e.clientY
  const [min,max]=SPLIT_LIMITS[axis]
  const finish=()=>{drag.current=null;setActive(false)}
  return <div className={'mxr-dock-split mxr-dock-split-'+axis+(active?' dragging':'')} role="separator" tabIndex={0}
    aria-label={vertical?'Resize side dock':'Resize bottom dock'} aria-orientation={axis} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.round(value)} aria-valuetext={Math.round(value)+' percent'}
    title={vertical?'Drag to resize side dock':'Drag to resize bottom dock'}
    onPointerDown={e=>{if(e.button!==0||drag.current)return;const r=grid.current?.getBoundingClientRect();if(!r)return;e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:e.pointerId,origin:coord(e),start:value,extent:vertical?r.width:r.height};setActive(true)}}
    onPointerMove={e=>{const d=drag.current;if(d&&d.id===e.pointerId)onResize(resizeDock(axis,edge,d.start,coord(e)-d.origin,d.extent))}}
    onPointerUp={e=>{const d=drag.current;if(d&&d.id===e.pointerId){onResize(resizeDock(axis,edge,d.start,coord(e)-d.origin,d.extent));finish();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}}
    onPointerCancel={e=>{if(drag.current?.id===e.pointerId)finish()}} onLostPointerCapture={finish}
    onKeyDown={e=>{let next:number;if(e.key==='Home')next=min;else if(e.key==='End')next=max;else if(vertical&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))next=resizeDock(axis,edge,value,e.key==='ArrowLeft'?-2:2,100);else if(!vertical&&(e.key==='ArrowUp'||e.key==='ArrowDown'))next=resizeDock(axis,edge,value,e.key==='ArrowUp'?-2:2,100);else return;e.preventDefault();onResize(clampSplit(axis,next))}}/>
}
