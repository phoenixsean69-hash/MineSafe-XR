import { useState } from 'react'
import type { ReactNode } from 'react'
import { CompiledMineScene } from '../mine/CompiledMineScene'
import type { CompiledMine } from '../mine/compiler'
import type { WallMode } from '../mine/JoinedMine'
import type { CameraMode, ViewStyle } from '../types'
import type { Scenario } from './types'
import { VIEW_OPTIONS, isAxisView, type MineView } from '../components/world/viewMath'
import { useViewportShortcuts } from '../components/world/useViewportShortcuts'
import { cameraTooltip } from '../components/world/shortcutReference'
import { SetupSceneTree, type SceneTreeItem } from './SetupSceneTree'
import { Button } from './ui'

export function SectionInspection({mine,selector,scenario,error}:{mine:CompiledMine|null;selector:ReactNode;scenario:Scenario;error:string}) {
  const [view,setView]=useState<MineView>('perspective'),[cameraMode,setCameraMode]=useState<CameraMode>('orbit')
  const [quality,setQuality]=useState<'performance'|'detail'>('performance'),[wallMode,setWallMode]=useState<WallMode>('full')
  const [style,setStyle]=useState<ViewStyle>('solid'),[grid,setGrid]=useState(false),[labels,setLabels]=useState(true),[routes,setRoutes]=useState(true)
  const [selected,setSelected]=useState<SceneTreeItem|null>(null),[frameRequest,setFrameRequest]=useState(0),[focus,setFocus]=useState(false),[treeOpen,setTreeOpen]=useState(true)
  const changeView=(v:MineView)=>{if(v==='firstPerson')return;setView(v);setCameraMode(isAxisView(v)?'pan':'orbit');setSelected(null);setFrameRequest(n=>n+1)}
  const frame=()=>{setSelected(null);setFrameRequest(n=>n+1)}
  const frameSelected=()=>{if(selected)setFrameRequest(n=>n+1)}
  const toggleFocus=()=>setFocus(v=>!v)
  const viewportRef=useViewportShortcuts({view,onView:changeView,onFrameAll:frame,onFrameSelected:frameSelected,onMaximize:toggleFocus})
  return <section className={'shaft-inspection'+(focus?' shaft-focus':'')+(!mine?' shaft-empty':'')}>
    <header className="editor-header shaft-inspection-tools">{selector}
      {mine&&<><select aria-label="Camera view" title="Camera view (Numpad 1 / 3 / 7)" value={view} onChange={e=>changeView(e.target.value as MineView)}>{VIEW_OPTIONS.filter(v=>v.value!=='firstPerson').map(v=><option key={v.value} value={v.value}>{v.label}</option>)}</select>
      <select aria-label="Wall visibility" value={wallMode} onChange={e=>setWallMode(e.target.value as WallMode)}><option value="full">Full walls</option><option value="cutaway">Low cutaway</option></select>
      <select aria-label="Rendering quality" value={quality} onChange={e=>setQuality(e.target.value as 'performance'|'detail')}><option value="performance">Performance</option><option value="detail">Detail</option></select>
      <select aria-label="Rendering mode" value={style} onChange={e=>setStyle(e.target.value as ViewStyle)}><option value="solid">Solid</option><option value="wireframe">Wireframe</option><option value="rendered">Rendered</option></select>
      <Button tone="tool" icon="grid_4x4" title="Toggle grid (no shortcut assigned)" aria-label="Toggle grid" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}/><Button tone="tool" icon="layers" title="Toggle labels (no shortcut assigned)" aria-label="Toggle labels" aria-pressed={labels} onClick={()=>setLabels(v=>!v)}/><Button tone="tool" icon="route" title="Toggle routes (no shortcut assigned)" aria-label="Toggle routes" aria-pressed={routes} onClick={()=>setRoutes(v=>!v)}/>
      <Button title="Maximize / restore viewport (Ctrl + Space)" onClick={toggleFocus}>{focus?'Restore':'Maximize'}</Button></>}
    </header>
    <div className="viewport-stage shaft-stage" ref={viewportRef} data-mine-viewport tabIndex={0} aria-label="Shaft or tunnel inspection viewport">
      {mine?<><CompiledMineScene mine={mine} wallMode={wallMode} view={view} quality={quality} cameraMode={cameraMode} frameRequest={frameRequest} viewStyle={style} showGrid={grid} showRoutes={routes} showLabels={labels} selectedRouteId={selected?.routeId} routeFocus={selected??undefined}/>
      <div className="tool-rail viewport-camera-tools shaft-camera-tools" role="group" aria-label="Camera controls">{([['orbit','orbit','Orbit'],['pan','pan_tool','Pan'],['zoom','zoom_in','Zoom']] as [CameraMode,string,string][]).map(([id,icon,label])=><Button key={id} tone="tool" icon={icon} title={cameraTooltip(id,label)} aria-label={label} aria-pressed={cameraMode===id} disabled={isAxisView(view)&&id==='orbit'} onClick={()=>setCameraMode(id)}/>)}<Button tone="tool" icon="filter_center_focus" title="Frame scene (Home)" aria-label="Frame scene" onClick={frame}/></div>
      <div className="viewport-overlay top-left"><strong>{mine.project.name}</strong><span>Section inspection · No active simulation</span></div></>:<div className="shaft-preview-error" role="alert">{error||'This section cannot be displayed.'}</div>}
    </div>
    {mine&&<aside className="shaft-inspection-tree"><header className="editor-header">Shaft / tunnel properties</header><div className="shaft-inspection-note"><strong>{mine.project.name}</strong><p>{mine.project.tunnels.length} tunnels · {mine.project.waypoints.length} waypoints · v{mine.project.version}</p><p>Inspection only. Dynamic route assignment and assessed drills are not enabled for custom sections.</p></div><SetupSceneTree mine={mine.project} scenario={scenario} phase="idle" selected={selected?.id??null} onSelect={item=>{setSelected(item);setFrameRequest(n=>n+1)}} open={treeOpen} onToggle={()=>setTreeOpen(v=>!v)}/></aside>}
  </section>
}
