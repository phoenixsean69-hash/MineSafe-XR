import { useMemo, useState, type ReactNode } from 'react'
import { CompiledMineScene } from '../mine/CompiledMineScene'
import type { WallMode } from '../mine/JoinedMine'
import type { CameraMode, ViewStyle } from '../types'
import { VIEW_OPTIONS, isAxisView, type MineView } from '../components/world/viewMath'
import { useViewportShortcuts } from '../components/world/useViewportShortcuts'
import { nodePoint, replayState, sceneRoutes, duration } from './model'
import type { Preferences, TrainingSession } from './types'
import { resolveReplayLayout } from './replayLayout'
import { Button } from './ui'

export function ReplayViewport({session,time,preferences,inspectorOpen,onToggleInspector,selector}:{selector:ReactNode;session:TrainingSession;time:number;preferences:Preferences;inspectorOpen:boolean;onToggleInspector:()=>void}) {
  const [view,setView]=useState<MineView>('perspective'),[cameraMode,setCameraMode]=useState<CameraMode>('orbit')
  const [quality,setQuality]=useState<'performance'|'detail'>('performance'),[wallMode,setWallMode]=useState<WallMode>('full')
  const [style,setStyle]=useState<ViewStyle>(preferences.viewStyle),[grid,setGrid]=useState(preferences.showGrid)
  const [routes,setRoutes]=useState(preferences.showRoutes),[labels,setLabels]=useState(preferences.showLabels)
  const [frameRequest,setFrameRequest]=useState(0)
  const layout=useMemo(()=>{try{return {value:resolveReplayLayout({layoutSnapshot:session.layoutSnapshot}),error:''}}catch(e){return {value:null,error:e instanceof Error?e.message:String(e)}}},[session.layoutSnapshot,session.id])
  const state=replayState(session,time)
  const path=[nodePoint(session.scenario.startingNode),...session.events.filter(e=>e.kind==='movement'&&e.success&&e.node&&e.atMs<=time).map(e=>nodePoint(e.node!))]
  const end=path[path.length-1]
  if(state.position.some((v,i)=>Math.abs(v-end[i])>1e-6))path.push(state.position)
  const changeView=(v:MineView)=>{if(v==='firstPerson')return;setView(v);setCameraMode(isAxisView(v)?'pan':'orbit');setFrameRequest(n=>n+1)}
  const frame=()=>setFrameRequest(n=>n+1)
  const viewportRef=useViewportShortcuts({view,onView:changeView,onFrameAll:frame,onFrameSelected:frame,onMaximize:onToggleInspector})
  return <>
    <header className="editor-header debrief-viewport-tools">{selector}<div className="setup-view-tools">
      <select aria-label="Replay camera view" value={view} onChange={e=>changeView(e.target.value as MineView)}>{VIEW_OPTIONS.filter(v=>v.value!=='firstPerson').map(v=><option key={v.value} value={v.value}>{v.label}</option>)}</select>
      <select aria-label="Replay wall visibility" value={wallMode} onChange={e=>setWallMode(e.target.value as WallMode)}><option value="full">Full walls</option><option value="cutaway">Low cutaway</option></select>
      <select aria-label="Replay rendering quality" value={quality} onChange={e=>setQuality(e.target.value as 'performance'|'detail')}><option value="performance">Performance</option><option value="detail">Detail</option></select>
      <select aria-label="Replay rendering mode" value={style} onChange={e=>setStyle(e.target.value as ViewStyle)}><option value="solid">Solid</option><option value="wireframe">Wireframe</option><option value="rendered">Rendered</option></select>
      <Button tone="tool" icon="grid_4x4" aria-label="Toggle grid" title="Toggle grid" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}/>
      <Button tone="tool" icon="layers" aria-label="Toggle labels" title="Toggle labels" aria-pressed={labels} onClick={()=>setLabels(v=>!v)}/>
      <Button tone="tool" icon="route" aria-label="Toggle routes" title="Toggle routes" aria-pressed={routes} onClick={()=>setRoutes(v=>!v)}/>
      <span className="debrief-replay-time">{time<0?'Baseline':duration(time)}</span>
      <Button tone="tool" icon="filter_center_focus" title="Frame replay scene" aria-label="Frame replay scene" onClick={frame}/>
      <Button tone="tool" icon="tune" title={inspectorOpen?'Hide review panel':'Show review panel'} aria-label={inspectorOpen?'Hide review panel':'Show review panel'} aria-expanded={inspectorOpen} aria-controls="review-inspector" onClick={onToggleInspector}/>
    </div></header>
    <div className="viewport-stage" ref={viewportRef} data-mine-viewport tabIndex={0} aria-label="Recorded drill replay viewport">
      {layout.value?<>
        <CompiledMineScene mine={layout.value.mine} wallMode={wallMode} view={view} quality={quality} cameraMode={cameraMode} frameRequest={frameRequest} viewStyle={style} showGrid={grid} showRoutes={routes} showLabels={labels}
          replay={{position:state.position,trail:path,playerLabel:session.participants[0]?.name,phase:state.phase,hazard:session.scenario.hazard,routes:sceneRoutes(session.scenario,state.phase)}}/>
        <div className="tool-rail viewport-camera-tools shaft-camera-tools" role="group" aria-label="Replay camera controls">{([['orbit','orbit','Orbit'],['pan','pan_tool','Pan'],['zoom','zoom_in','Zoom']] as [CameraMode,string,string][]).map(([id,icon,label])=><Button key={id} tone="tool" icon={icon} title={label} aria-label={label} aria-pressed={cameraMode===id} disabled={isAxisView(view)&&id==='orbit'} onClick={()=>setCameraMode(id)}/>)}</div>
        <div className="viewport-overlay top-left"><strong>{session.scenario.area}</strong><span>{layout.value.reconstructed?'Reconstructed training layout / no saved layout snapshot':'Recorded layout / v'+layout.value.mine.project.version}</span></div>
      </>:<div className="shaft-preview-error" role="alert">Replay layout unavailable: {layout.error}</div>}
    </div>
  </>
}
