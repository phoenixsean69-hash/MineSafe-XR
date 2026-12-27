import type { ReactNode } from 'react'

export type PlanTool = 'select' | 'draw' | 'curve' | 'move' | 'pan'
type Glyph = PlanTool | 'undo' | 'redo' | 'zoomIn' | 'zoomOut' | 'fit'
const paths: Record<Glyph,ReactNode> = {
  select: <path d="M5 3v15l4-4 4 7 3-2-4-6 7-1Z"/>,
  draw: <><path d="M5 18 19 6"/><rect x="2.5" y="15.5" width="5" height="5"/><rect x="16.5" y="3.5" width="5" height="5"/></>,
  curve: <><path d="M5 19C5 8 10 5 19 5"/><rect x="2.5" y="16.5" width="5" height="5"/><rect x="16.5" y="2.5" width="5" height="5"/><path d="M5 5h7M5 5v7" strokeDasharray="2 2"/></>,
  move: <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>,
  pan: <path d="M8 12V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9a7 7 0 0 1-7 7h-1a7 7 0 0 1-5-3l-4-5a2 2 0 0 1 3-2l2 2"/>,
  undo: <path d="m8 5-5 5 5 5M3 10h12a5 5 0 0 1 0 10"/>,
  redo: <path d="m16 5 5 5-5 5m5-5H9a5 5 0 0 0 0 10"/>,
  zoomIn: <><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></>,
  zoomOut: <><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6"/></>,
  fit: <><path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><rect x="8" y="8" width="8" height="8"/></>,
}
function PlanGlyph({name}:{name:Glyph}) {return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>}
const tools:readonly {id:PlanTool;label:string;tip:string;visible?:boolean}[]=[
  {id:'select',label:'Select',tip:'Select / cancel drawing (Escape)'},
  {id:'draw',label:'Draw tunnel',tip:'Draw tunnel (two clicks)',visible:true},
  {id:'curve',label:'Draw curve',tip:'Draw curve (three clicks)',visible:true},
  {id:'move',label:'Move',tip:'Move selected tunnel (click new centre)'},
  {id:'pan',label:'Pan',tip:'Pan (left drag in Pan mode)'},
]
type Props={tool:PlanTool;canMove:boolean;canUndo:boolean;canRedo:boolean;snap:number;unit:string;onTool:(t:PlanTool)=>void;onUndo:()=>void;onRedo:()=>void;onZoom:(factor:number)=>void;onFit:()=>void;onSnap:(value:number)=>void;focusPlan:()=>void;wheelZoom:boolean}
export function PlanToolbar({tool,canMove,canUndo,canRedo,snap,unit,onTool,onUndo,onRedo,onZoom,onFit,onSnap,focusPlan,wheelZoom}:Props){
  const run=(action:()=>void)=>()=>{action();focusPlan()}
  const command=(id:Glyph,label:string,tip:string,action:()=>void,disabled=false)=><button type="button" className="plan-tool-command" aria-label={label} title={tip} disabled={disabled} onClick={run(action)}><PlanGlyph name={id}/></button>
  return <div className="mine-plan-tools plan-toolbar-v2" role="toolbar" aria-label="Plan tools">
    <div className="plan-tool-group" role="group" aria-label="Drawing tools">{tools.map(t=><button key={t.id} type="button" className={'plan-tool-command'+(t.visible?' plan-tool-labelled':'')} aria-label={t.label} title={t.tip} aria-pressed={tool===t.id} disabled={t.id==='move'&&!canMove} onClick={run(()=>onTool(t.id))}><PlanGlyph name={t.id}/>{t.visible&&<span>{t.label}</span>}</button>)}</div>
    <div className="plan-tool-group" role="group" aria-label="Edit history">{command('undo','Undo','Undo (Ctrl + Z)',onUndo,!canUndo)}{command('redo','Redo','Redo (Ctrl + Shift + Z)',onRedo,!canRedo)}</div>
    <div className="plan-tool-group" role="group" aria-label="Plan navigation">{command('zoomIn','Zoom in',`Zoom in (${wheelZoom?'scroll up / ':''}Numpad + / Alt + =)`,()=>onZoom(.8))}{command('zoomOut','Zoom out',`Zoom out (${wheelZoom?'scroll down / ':''}Numpad - / Alt + -)`,()=>onZoom(1.25))}{command('fit','Fit plan','Fit plan (Home)',onFit)}</div>
    <div className="plan-tool-group plan-snap-group"><label>Snap <select title="Grid snapping interval" aria-label="Snap interval" value={snap} onChange={e=>onSnap(Number(e.target.value))}>{[.25,.5,1,2,5].map(n=><option key={n} value={n}>{n} {unit}</option>)}</select></label></div>
  </div>
}
