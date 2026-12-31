import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { readLocalMines } from '../mine/mineLibrary'
import { compileMine } from '../mine/compiler'
import { canInspectSections } from './sectionAccess'
import { CompiledMineScene } from '../mine/CompiledMineScene'
import type { CompiledMine } from '../mine/compiler'
import type { MineProject } from '../mine/project'
import type { WallMode } from '../mine/JoinedMine'
import { SetupSceneTree, findSceneItem, type SceneTreeItem } from './SetupSceneTree'
import { SectionProperties, sectionTabs } from './SectionProperties'
import type { CSSProperties } from 'react'
import { PanelLeft, PanelRight, Maximize2, Minimize2, RotateCcw, ChevronDown, ChevronRight } from 'lucide-react'
import { DockHandle, type DrillDock } from './DrillDock'
import MineScene from '../components/MineScene'
import Icon from '../components/Icon'
import ScenarioGlyph from '../components/ScenarioGlyph'
import type { CameraMode } from '../types'
import { VIEW_OPTIONS, isAxisView, type MineView } from '../components/world/viewMath'
import { useViewportShortcuts } from '../components/world/useViewportShortcuts'
import type { ActionKey, ObservationKey, Participant, Preferences, Scenario, TrainingData, TrainingSession } from './types'
import { ACTION_NAMES, HAZARDS, OBSERVATION_NAMES } from './types'
import { BASELINE_GRAPH, graphForSession, activeTime, duration, edgeBetween, isBlocked, neighbours, nodePoint, playerPosition, replayState, sceneRoutes } from './model'
import { Button, Modal, Panel, RecordSection } from './ui'
import { RunForm } from './ScenarioSetup'
import { RouteInspector } from './RouteInspector'
import { cameraTooltip } from '../components/world/shortcutReference'
import { sceneMatches } from './sceneSearch'

type Props = {
  dock: DrillDock
  data: TrainingData; session: TrainingSession | null; scenario: Scenario; now: number
  onPrepare: (s: Scenario, p: Participant[], instructor: string, automatic: boolean, start: boolean) => void
  onAddTrainee: () => void; onStartPause: () => void; onNext: () => void; onEnd: () => void
  onAction: (action: ActionKey) => void; onMove: (node: string) => void
  onObservation: (key: ObservationKey, checked: boolean) => void
  onPreferences: (preferences: Partial<Preferences>) => void; onAutomatic: (automatic: boolean) => void
  onNewDrill: () => void
}
export function DrillWorkspace(props: Props & {sectionId:string;onSectionChange:(id:string)=>void}) {
  const [library]=useState(readLocalMines)
  const allowed=canInspectSections(props.session),id=allowed?props.sectionId:''
  const recorded=props.session?.customSection===true?props.session.layoutSnapshot:undefined
  const selected=id?library.data.projects.find(p=>p.id===id):recorded
  const preview=useMemo(()=>{
    if(!id&&!recorded)return {mine:null,error:''}
    if(!selected)return {mine:null,error:library.error??'Saved section not found. Select another section.'}
    try{return {mine:compileMine(selected),error:''}}catch(e){return {mine:null,error:e instanceof Error?e.message:'Unable to compile section.'}}
  },[id,selected,recorded,library.error])
  const selector=<label className="shaft-selector" title={!allowed?'Finish the active drill before switching sections.':library.error??'Select a saved shaft or tunnel layout'}>Shaft / tunnel<select aria-label="Select shaft or tunnel" value={id} disabled={!allowed} onChange={e=>props.onSectionChange(e.target.value)}><option value="">{recorded?recorded.name+' · recorded v'+recorded.version:'Training section'}</option>{library.data.projects.map(p=><option key={p.id} value={p.id}>{p.name} · v{p.version}</option>)}{id&&!selected&&<option value={id}>Section unavailable</option>}</select></label>
  return <UnifiedDrillWorkspace key={id || props.session?.id || 'training'} {...props} selector={selector} custom={!!id} compiled={preview.mine} project={selected} previewError={preview.error}/>
}
function UnifiedDrillWorkspace(props: Props & {selector:ReactNode;custom:boolean;compiled:CompiledMine|null;project?:MineProject;previewError:string}) {
  const { data, dock, custom, compiled, project, previewError } = props
  // Inspection must not expose or mutate the previous drill's state.
  const session = custom ? null : props.session
  const assessed=session?.customSection===true
  const graph=useMemo(()=>session?graphForSession(session):BASELINE_GRAPH,[session?.customSection,session?.layoutSnapshot])
  const prefs = data.preferences
  const scenario = session?.scenario ?? props.scenario
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit')
  const [view, setView] = useState<MineView>('perspective')
  const [quality, setQuality] = useState<'performance' | 'detail'>('performance')
  const [inspector, setInspector] = useState(custom ? 'geometry' : 'safety')
  const [wallMode, setWallMode] = useState<WallMode>('full')
  const [treeOpen, setTreeOpen] = useState(true)
  // Scene search and selection V1
  const [searchOpen,setSearchOpen]=useState(false)
  const [sceneQuery,setSceneQuery]=useState('')
  const searching=sceneQuery.trim().length>0
  const [sectionItem, setSectionItem] = useState<SceneTreeItem | null>(null)
  const focusItem = (item: SceneTreeItem) => { setSectionItem(item); setInspector('geometry') }
  const [entity, setEntity] = useState('trainee')
  const [frameRequest, setFrameRequest] = useState(0)
  const [cameraTarget, setCameraTarget] = useState<[number, number, number] | undefined>()
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null)
  const [routeFocus, setRouteFocus] = useState<{ center: [number, number, number]; length: number } | undefined>()
  const [details, setDetails] = useState(false)
  const [follow, setFollow] = useState(false)
  const [sections, setSections] = useState<Record<string, boolean>>({ tree: true, exercise: true, brief: true, source: true, conditions: true, decisions: true, move: true, observations: false, aids: false })
  const time = session ? activeTime(session, props.now) : 0
  const phase = session ? session.status === 'complete' ? replayState(session, session.elapsedMs,graph).phase : session.phase : 'idle'
  const position = session ? playerPosition(session, props.now,graph) : nodePoint(scenario.startingNode,graph)
  const routes = sceneRoutes(scenario, phase,graph)
  const running = session?.status === 'running'
  const destinations = session ? neighbours(session.node,graph) : []
  const waypoints = session && running && !session.movement ? destinations.map(id => ({
    ...graph.nodes.find(n => n.id === id)!, blocked: isBlocked(session, edgeBetween(session.node, id,graph)!.id),
  })) : []
  const trail = session ? [nodePoint(session.scenario.startingNode,graph), ...session.events.filter(e => e.kind === 'movement' && e.success && e.node).map(e => nodePoint(e.node!,graph)), ...(session.movement ? [position] : [])] : []
  const toggle = (name: string) => setSections(current => ({ ...current, [name]: !current[name] }))

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey || !/^Digit[1-4]$/.test(event.code) || !running || session?.movement || (event.target as HTMLElement).closest('input, textarea, select, dialog, [contenteditable=true]') || document.querySelector('dialog[open], [role=dialog][aria-modal=true]')) return
      const index = ['1', '2', '3', '4'].indexOf(event.key)
      if (index >= 0 && destinations[index]) { event.preventDefault(); props.onMove(destinations[index]) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [running, session?.movement, session?.node, destinations.join('|'), props.onMove])

  const accordion = (key: string, title: string, content: React.ReactNode) => <section className="sys-inspector-section">
    <button className="property-heading" aria-expanded={sections[key]} onClick={() => toggle(key)}><Icon name={sections[key] ? 'expand_more' : 'chevron_right'} />{title}</button>
    {sections[key] && <div className="sys-inspector-body">{content}</div>}
  </section>
  const sectionHeading = (key: string, title: string) => <button type="button" className="section-title dock-section-toggle" aria-expanded={sections[key]} onClick={() => toggle(key)}>{sections[key] ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
    <Icon name={key === 'exercise' ? 'fact_check' : key === 'brief' ? 'file' : 'info'} />
    <span>{title}</span></button>
  const changeView = (next: MineView) => { if((custom||assessed) && next==='firstPerson') return; setView(next); setCameraMode(isAxisView(next) ? 'pan' : 'orbit'); setRouteFocus(undefined); setCameraTarget(undefined); setFollow(false); setFrameRequest(value => value + 1) }
  const frame = () => { if (view === 'firstPerson') { setView('perspective'); setCameraMode('orbit'); } setRouteFocus(undefined); setCameraTarget(undefined); setFollow(false); setFrameRequest(value => value + 1) }
  const locateRoute = (id: string) => {
    const edge = graph.edges.find(item => item.id === id)
    if (!edge) return
    const a = nodePoint(edge.from,graph), b = nodePoint(edge.to,graph)
    const center: [number, number, number] = [(a[0] + b[0]) / 2, (a[1]+b[1])/2+.9, (a[2] + b[2]) / 2]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (view === 'firstPerson') { setView('perspective'); setCameraMode('orbit'); } setSelectedRoute(id); setEntity('route'); setFollow(false); setCameraTarget(center); setRouteFocus({ center, length })
  }
  const frameSelected = () => {
    if(custom){if(sectionItem){setRouteFocus({center:sectionItem.center,length:sectionItem.length});setFrameRequest(n=>n+1)}else frame();return}
    if(assessed){
      if(entity==='route'&&selectedRoute){locateRoute(selectedRoute);return}
      const p=entity==='refuge'?nodePoint(scenario.refugeNode,graph):position
      setRouteFocus({center:[p[0],p[1]+.9,p[2]],length:3});setFrameRequest(n=>n+1);return
    }
    if(!entity){frame();return}
    if (entity === 'route' || (inspector === 'routes' && selectedRoute)) { locateRoute(selectedRoute ?? 'route-a1'); return }
    const center: [number, number, number] = entity === 'loader' ? [2.7,0.9,4] : entity === 'refuge' ? [5.4,0.9,-5] : entity === 'fan' ? [0,1.2,-4.8] : [position[0],0.9,position[2]]
    if(view==='firstPerson'){setView('perspective');setCameraMode('orbit')}
    setFollow(false);setCameraTarget(center);setRouteFocus({center,length:entity==='loader'?4:2.8});setFrameRequest(v=>v+1)
  }
  const viewportRef=useViewportShortcuts({view,onView:changeView,onFrameAll:frame,onFrameSelected:frameSelected,onMaximize:dock.toggleFocus})
  const selectEntity = (id: string) => {
    if(custom)return
    setEntity(id)
    if (id === 'route') setSelectedRoute(current=>current??graph.edges[0]?.id??null)
    else setSelectedRoute(null)
    if (id === 'route' || id === 'refuge') setInspector('routes')
    if (id === 'fan') setInspector('environment')
    if (id === 'trainee') setInspector('safety')
  }
  const pickObject=(id:string|null)=>{
    if(custom){
      if(!id){setSectionItem(null);return}
      const item=project&&findSceneItem(project,scenario,'idle',id,true)
      if(item){setTreeOpen(true);setSceneQuery('');focusItem(item)}
      return
    }
    if(!id){setEntity('');setSelectedRoute(null);return}
    const map:Record<string,string>={'trainee':'trainee','equipment:loader':'loader','equipment:refuge':'refuge','equipment:fan':'fan'}
    if(id.startsWith('edge:')){setEntity('route');setSelectedRoute(id.slice(5));setInspector('routes');setSceneQuery('');setSections(s=>({...s,tree:true}))}
    else if(map[id]){selectEntity(map[id]);setSceneQuery('');setSections(s=>({...s,tree:true}))}
  }
  return <section className={'screen-editor-grid sys-drill dock-workspace'  + (!dock.rightOpen ? ' dock-right-closed' : '')}
    style={{ '--dock-left': dock.left + 'px', '--dock-right': dock.right + 'px', '--dock-left-divider': dock.leftOpen ? '6px' : '0px', '--dock-right-divider': dock.rightOpen ? '6px' : '0px' } as CSSProperties}>
    <aside className="tool-rail" aria-label="Workspace layout tools">
      <Button tone="tool" title={dock.leftOpen ? 'Hide scenario panel' : 'Show scenario panel'} aria-label={dock.leftOpen ? 'Hide scenario panel' : 'Show scenario panel'} aria-expanded={dock.leftOpen} aria-controls="drill-outliner" onClick={dock.toggleLeft}><PanelLeft size={18} aria-hidden="true" /></Button>
      <Button tone="tool" title={dock.focus ? 'Restore workspace (Ctrl + Space in 3D)' : 'Focus viewport (Ctrl + Space in 3D)'} aria-label={dock.focus ? 'Restore workspace' : 'Focus viewport'} aria-pressed={dock.focus} className={dock.focus ? 'selected' : ''} onClick={dock.toggleFocus}>{dock.focus ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}</Button>
      <Button tone="tool" title="Reset dock layout" aria-label="Reset dock layout" onClick={dock.reset}><RotateCcw size={18} aria-hidden="true" /></Button>
    </aside>
    <aside className="outliner-panel" id="drill-outliner" hidden={!dock.leftOpen}>
      <header className="editor-header"><span>{custom ? 'Shaft / tunnel' : 'Scenario'}</span><div className="sys-actions">
        <Button tone="tool" icon="search" title="Search scene objects" aria-label="Search scene objects" aria-expanded={searchOpen} aria-controls="drill-scene-search" className={searchOpen?'selected':''} onClick={()=>{setSearchOpen(v=>!v);setSceneQuery('')}} />
        <Button tone="tool" icon="more_vert" title={custom ? 'Section details' : 'Scenario details'} onClick={() => setDetails(true)} /></div></header>
      {searchOpen && <div id="drill-scene-search" className="scene-search-field"><input autoFocus type="search" aria-label="Filter scene objects" placeholder="Search objects..." value={sceneQuery} onChange={e=>setSceneQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setSceneQuery('');setSearchOpen(false)}}}/><button type="button" title="Clear search" aria-label="Clear search" onClick={()=>{setSceneQuery('');setSearchOpen(false)}}>×</button></div>}
      {custom ? <>
        <div className="scenario-name"><div><strong>{project?.name ?? 'Section unavailable'}</strong><span>{project ? project.tunnels.length+' tunnels · v'+project.version : 'Select another section'}</span></div></div>
        {project && <SetupSceneTree key={project.id} mine={project} scenario={scenario} phase="idle" selected={sectionItem?.id??null} onSelect={focusItem} open={treeOpen||searching} onToggle={()=>setTreeOpen(v=>!v)} query={sceneQuery} />}
      </> : <>
      <div className="scenario-name"><div className="scenario-glyph hazard-identity"><ScenarioGlyph hazard={scenario.hazard} size={25} /></div><div><strong>{scenario.title}</strong><span>{scenario.area}</span></div></div>
      <div className="tree-list">
        <button type="button" className="tree-row root" aria-expanded={sections.tree} onClick={() => toggle('tree')}><Icon name={sections.tree ? 'expand_more' : 'chevron_right'} /><Icon name="folder_open" />Training scene</button>
        {(sections.tree || searching) && [
          ['trainee', 'person', session?.participants.map(p => p.name).join(', ') || 'Trainee position'],
          ...(assessed ? [['route','route','Route connections'],['refuge','meeting_room',graph.nodes.find(n=>n.id===scenario.refugeNode)?.name??'Refuge']] : [
            ['loader','precision_manufacturing','Loader bay'],['route','route','Route A'],['refuge','meeting_room','Refuge Chamber 2'],['fan','air','Ventilation district']]),
        ].filter(([, ,name])=>sceneMatches(sceneQuery,name,'Training scene')).map(([id, icon, name]) => <button key={id} className={'tree-row child ' + (entity === id ? 'selected' : '')} onClick={() => selectEntity(id)}><Icon name={icon} /><span>{name}</span></button>)}
      </div>
      <div className="panel-section compact-facts">{sectionHeading('exercise', 'Exercise')}{sections.exercise && <dl>
        <div><dt>Participants</dt><dd>{session?.participants.length ?? 0}</dd></div>
        <div><dt>Instructor</dt><dd>{session?.instructor || 'Not assigned'}</dd></div>
        <div><dt>Active time</dt><dd>{duration(time)}</dd></div>
        <div><dt>Position</dt><dd>{graph.nodes.find(n => n.id === session?.node)?.name ?? 'Work area'}</dd></div>
      </dl>}</div>
      <div className="panel-section brief-section">{sectionHeading('brief', 'Training brief')}{sections.brief && <p>{scenario.brief}</p>}</div>
      {scenario.sourceIncident && <div className="panel-section brief-section">{sectionHeading('source', 'Source incident')}{sections.source && <p>{scenario.sourceIncident.reference} · {scenario.sourceIncident.title}</p>}</div>}
      </>}
    </aside>
    {dock.leftOpen && !dock.compact && <DockHandle className="dock-left-handle" label="Resize scenario panel" axis="x" value={dock.left} min={180} max={dock.leftMax} onChange={dock.resizeLeft} onReset={() => dock.resizeLeft(235)} />}
    <section className="viewport-editor">
      <header className="viewport-header editor-header"><div className="viewport-mode">{props.selector}

        <Button tone="tool" icon="layers" title="Toggle labels (no shortcut assigned)" aria-pressed={prefs.showLabels} className={prefs.showLabels ? 'selected' : ''} onClick={() => props.onPreferences({ showLabels: !prefs.showLabels })} />
        <Button tone="tool" icon="route" title="Toggle routes (no shortcut assigned)" aria-pressed={prefs.showRoutes} className={prefs.showRoutes ? 'selected' : ''} onClick={() => props.onPreferences({ showRoutes: !prefs.showRoutes })} />
        <span className="divider" />
        <select className="world-view-select" aria-label="Camera view" title="Camera view (Numpad 1 / 3 / 7; Numpad 5 toggles projection)" value={view} onChange={e => changeView(e.target.value as MineView)}>{VIEW_OPTIONS.filter(option=>!(custom||assessed)||option.value!=='firstPerson').map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>
        <select className="world-view-select" aria-label="Rendering quality" title="Rendering quality" value={quality} onChange={e=>setQuality(e.target.value as 'performance' | 'detail')}><option value="performance">Performance</option><option value="detail">Detail</option></select>
        {(custom||assessed) && <select className="world-view-select" aria-label="Wall visibility" title="Wall visibility" value={wallMode} onChange={e=>setWallMode(e.target.value as WallMode)}><option value="full">Full walls</option><option value="cutaway">Low cutaway</option></select>}
      </div><div className="viewport-actions">{dock.compact && !dock.rightOpen && <Button tone="tool" title={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-label={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-expanded={dock.rightOpen} aria-controls="drill-inspector" onClick={dock.toggleRight}><PanelRight size={18} aria-hidden="true" /></Button>}
        <Button tone="tool" icon="grid_4x4" title="Toggle grid (no shortcut assigned)" aria-label="Toggle grid" aria-pressed={prefs.showGrid} className={prefs.showGrid ? 'selected' : ''} onClick={() => props.onPreferences({ showGrid: !prefs.showGrid })} />
        <span className="divider" />
        <div className="viewport-render-modes" role="group" aria-label="Rendering mode">
        {(['wireframe', 'solid', 'rendered'] as const).map(style => <Button key={style} tone="tool" icon={style === 'wireframe' ? 'grid_on' : style === 'solid' ? 'circle' : 'view_in_ar'}
          title={style[0].toUpperCase() + style.slice(1) + ' (no shortcut assigned)'} aria-pressed={prefs.viewStyle === style} className={prefs.viewStyle === style ? 'selected' : ''} onClick={() => props.onPreferences({ viewStyle: style })} />)}</div>
      </div></header>
      <div className="viewport-stage drill-world-grid" ref={viewportRef} data-mine-viewport tabIndex={0} aria-label="Drill 3D viewport">
        {custom ? (compiled ? <CompiledMineScene mine={compiled} wallMode={wallMode} view={view} quality={quality} cameraMode={cameraMode} frameRequest={frameRequest} viewStyle={prefs.viewStyle} showGrid={prefs.showGrid} showRoutes={prefs.showRoutes} showLabels={prefs.showLabels} selectedRouteId={sectionItem?.routeId} selectedObjectId={sectionItem?.id} onObjectSelect={pickObject} routeFocus={routeFocus}/> : <div className="unified-section-error" role="alert">{previewError || 'This section cannot be displayed.'}</div>) : assessed ? (compiled ? <CompiledMineScene mine={compiled} wallMode={wallMode} view={view} quality={quality} cameraMode={cameraMode} frameRequest={frameRequest} viewStyle={prefs.viewStyle} showGrid={prefs.showGrid} showRoutes={prefs.showRoutes} showLabels={prefs.showLabels} selectedRouteId={selectedRoute??undefined} onObjectSelect={id=>{if(id?.startsWith('edge:')){setSelectedRoute(id.slice(5));setEntity('route');setInspector('routes')}}} routeFocus={routeFocus}
          replay={{position,trail,playerLabel:session?.participants[0]?.name,phase,hazard:scenario.hazard,routes,selectedHazardId:project?.training?.hazardId}} liveWaypoints={waypoints} onWaypoint={props.onMove}/> : <div className="unified-section-error" role="alert">{previewError||'Recorded section cannot be displayed.'}</div>) : <MineScene view={view} quality={quality} animateHazards={running} frameRequest={frameRequest} showGrid={prefs.showGrid} phase={phase} scenario={scenario.hazard} viewStyle={prefs.viewStyle} showRoutes={prefs.showRoutes} showLabels={prefs.showLabels}
          cameraMode={cameraMode} playerPosition={position} playerLabel={session?.participants[0]?.name}
          trail={trail} waypoints={waypoints} onWaypoint={props.onMove} routeSegments={routes} selectedRouteId={entity === 'route' ? selectedRoute ?? 'route-a1' : null} selectedObjectId={entity === 'trainee' ? 'trainee' : !entity || entity === 'route' ? undefined : 'equipment:'+entity} onObjectSelect={pickObject} routeFocus={routeFocus}
          cameraTarget={follow ? [position[0], 0.9, position[2]] : cameraTarget} />}
        <div className="tool-rail viewport-camera-tools" role="group" aria-label="Camera controls">
          {([['orbit', 'orbit', 'Orbit'], ['pan', 'pan_tool', 'Pan'], ['zoom', 'zoom_in', 'Zoom']] as [CameraMode, string, string][]).map(([id, icon, label]) =>
        <Button key={id} tone="tool" icon={icon} title={cameraTooltip(id,label)} aria-label={label} disabled={(custom && !compiled) || view === 'firstPerson' || (isAxisView(view) && id === 'orbit')} aria-pressed={cameraMode === id} className={cameraMode === id ? 'selected' : ''} onClick={() => setCameraMode(id)} />)}
      <span className="tool-separator" /><Button tone="tool" icon="filter_center_focus" title="Frame scene (Home)" aria-label="Frame scene" onClick={frame} />
      {!assessed && <Button tone="tool" icon="person" title={custom ? 'Follow trainee unavailable in inspection' : 'Follow trainee (no shortcut assigned)'} aria-label="Follow trainee" disabled={custom || view === 'firstPerson'} aria-pressed={follow} className={follow ? 'selected' : ''} onClick={() => { setRouteFocus(undefined); setFollow(!follow) }} />}
        </div>
        <div className="viewport-overlay top-left"><strong>{custom ? project?.name ?? 'Section unavailable' : scenario.area}</strong><span>{custom ? (VIEW_OPTIONS.find(item=>item.value===view)?.label ?? 'Perspective') + ' · Section inspection' : (view === 'firstPerson' ? 'Trainee eye-level view' : VIEW_OPTIONS.find(item=>item.value===view)?.label + ' cutaway') + ' · Simulated hazards'}</span></div>
        {!custom && prefs.showWarnings && phase !== 'idle' && <div className="viewport-hazard-readout">
          <ScenarioGlyph hazard={scenario.hazard} size={28} />
          <div className="viewport-hazard-text">
            <strong>{HAZARDS[scenario.hazard]}</strong>
            <span>Simulated hazard</span>
          </div>
        </div>}
        <div className="viewport-hint"><span><Icon name="mouse" />{view === 'firstPerson' ? 'Drag to look' : cameraMode === 'zoom' ? 'Zoom' : cameraMode === 'pan' || isAxisView(view) ? 'Pan' : 'Orbit'}</span>{!custom && <span><Icon name="walk" />Choose a waypoint to move</span>}</div>
        {session?.movement && <div className="sys-movement-banner"><Icon name="walk" />Moving to {graph.nodes.find(n => n.id === session.movement?.to)?.name}{!running && ' · paused'}</div>}
      </div>
    </section>
    {dock.rightOpen && !dock.compact && <DockHandle className="dock-right-handle" label="Resize inspector" axis="x" sign={-1} value={dock.right} min={310} max={dock.rightMax} onChange={dock.resizeRight} onReset={() => dock.resizeRight(340)} />}
    <aside className="properties-editor">
      <div className="properties-tabs">{!dock.rightOpen && <Button tone="tool" title={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-label={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-expanded={dock.rightOpen} aria-controls="drill-inspector" onClick={dock.toggleRight}><PanelRight size={18} aria-hidden="true" /></Button>}{(custom ? sectionTabs : [['safety', 'health_and_safety', 'Safety'], ['environment', 'air', 'Environment'], ['routes', 'route', 'Routes'], ['observations', 'fact_check', 'Observations']]).map(([id, icon, label]) =>
        <Button key={id} tone="tool" icon={icon} title={label} className={inspector === id ? 'selected' : ''} aria-label={label} aria-pressed={inspector === id && dock.rightOpen} onClick={() => { setInspector(id); dock.openRight() }} />)}</div>
      <div className="properties-content" id="drill-inspector" hidden={!dock.rightOpen}>
        <header className="editor-header properties-titlebar"><span>{custom ? sectionTabs.find(t=>t[0]===inspector)?.[2] ?? 'Section properties' : inspector === 'safety' ? 'Safety' : inspector === 'environment' ? 'Environment' : inspector === 'routes' ? 'Routes' : 'Observations'}</span>
          <div className="sys-actions" style={{ flexWrap: "nowrap", gap: 2 }}><Button tone="tool" title={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-label={dock.rightOpen ? 'Hide inspector' : 'Show inspector'} aria-expanded={dock.rightOpen} aria-controls="drill-inspector" onClick={dock.toggleRight}><PanelRight size={18} aria-hidden="true" /></Button><Button tone="tool" icon="more_horiz" title={custom ? 'Section information' : 'Drill information'} onClick={() => setDetails(true)} /></div></header>
        <div className="dock-inspector-scroll">
        {custom ? <SectionProperties project={project} compiled={compiled} selected={sectionItem} tab={inspector} error={previewError}/> : !session ? <div className="sys-inspector-body"><h3>Prepare a drill</h3><p className="sys-muted">{scenario.title}</p><RunForm scenario={scenario} data={data} onPrepare={props.onPrepare} onAddTrainee={props.onAddTrainee} /></div>
          : <>
            {inspector === 'safety' && <>
              <div className={'risk-readout risk-' + (phase === 'idle' ? 'low' : phase === 'blocked' ? 'critical' : phase === 'alarm' ? 'high' : 'rerouted')}>
                <div><span>Current training risk</span><strong>{phase === 'idle' ? 'Low' : phase === 'blocked' ? 'Critical' : phase === 'alarm' ? 'High' : 'Route changed'}</strong></div><Icon name={phase === 'idle' ? 'shield' : 'warning'} /></div>
              {accordion('conditions', 'Mine conditions', <><div className="property-line"><span>Airflow</span><strong>{phase === 'idle' ? scenario.normalAirflow : scenario.hazardAirflow} m/s</strong></div>
                <div className="meter"><i style={{ width: (phase === 'idle' ? 85 : scenario.hazardAirflow / Math.max(scenario.normalAirflow, 1) * 85) + '%' }} /></div>
                <div className="property-line"><span>Visibility</span><strong>{phase === 'idle' ? 92 : scenario.hazardVisibility}%</strong></div>
                <div className="meter"><i style={{ width: (phase === 'idle' ? 92 : scenario.hazardVisibility) + '%' }} /></div>
                <div className="property-line"><span>Primary route</span><strong className={phase === 'blocked' || phase === 'reroute' ? 'value-danger' : 'value-safe'}>{phase === 'blocked' || phase === 'reroute' ? 'WITHDRAWN' : 'OPEN'}</strong></div></>)}
              {accordion('decisions', 'Trainee decisions', <div className="sys-decision-list">{(['acknowledge', 'report', 'reject'] as ActionKey[]).map(action =>
                <Button key={action} icon={session.decisions[action] === null ? action === 'report' ? 'bell' : action === 'reject' ? 'route' : 'warning' : 'check'}
                  disabled={!running || session.decisions[action] !== null || action === 'reject' && phase === 'alarm'} onClick={() => props.onAction(action)}>
                  <span>{ACTION_NAMES[action]}{session.decisions[action] !== null && <small>Recorded at {duration(session.decisions[action])}</small>}</span></Button>)}
                <p className="sys-muted">These actions are recorded as trainee inputs. Instructor observations are separate.</p></div>)}
              {accordion('move', 'Move trainee', <><p className="sys-muted">Choose a connected waypoint, click its marker{destinations.length>0?`, or use keys 1–${Math.min(4,destinations.length)}`:''}.</p>
                <div className="sys-destinations">{destinations.map((id, index) => <Button key={id} icon={isBlocked(session, edgeBetween(session.node, id,graph)!.id) ? 'warning' : 'walk'}
                  className={isBlocked(session, edgeBetween(session.node, id,graph)!.id) ? 'sys-route-closed' : ''} disabled={!running || Boolean(session.movement)} onClick={() => props.onMove(id)}>
                  <span>{index + 1}. {graph.nodes.find(n => n.id === id)?.name}{isBlocked(session, edgeBetween(session.node, id,graph)!.id) && <small>Withdrawn route · Attempt will be recorded</small>}</span></Button>)}</div>
                {session.node === scenario.refugeNode && session.status !== 'complete' && <div className="sys-inline-note">Refuge reached. Complete the outstanding required actions to finish the drill.</div>}</>)}
              {accordion('aids', 'System aids', <div className="sys-toggle-list">
                <label className="system-switch"><span>Timed scenario events</span><span className="switch-control"><input type="checkbox" role="switch" disabled={session.status === 'complete'} checked={session.autoEvents} onChange={e => props.onAutomatic(e.target.checked)} /><i /></span></label>
                {([['showRoutes', 'Route guidance'], ['showLabels', 'Scene labels'], ['showWarnings', 'Hazard banner'], ['showGrid', 'Viewport grid']] as const).map(([key, label]) =>
                  <label className="system-switch" key={key}><span>{label}</span><span className="switch-control"><input type="checkbox" role="switch" checked={prefs[key]} onChange={e => props.onPreferences({ [key]: e.target.checked })} /><i /></span></label>)}
              </div>)}
            </>}
            {inspector === 'environment' && <div className="sys-inspector-body"><h3>{HAZARDS[scenario.hazard]}</h3><dl className="sys-key-values"><div><dt>Area</dt><dd>{scenario.area}</dd></div><div><dt>Scenario</dt><dd>{scenario.code} · v{scenario.version}</dd></div>
              <div><dt>Route withdrawal</dt><dd>{scenario.routeLossSeconds}s</dd></div><div><dt>Alternate route</dt><dd>{scenario.alternateSeconds}s</dd></div><div><dt>Time limit</dt><dd>{duration(scenario.timeLimitSeconds * 1000)}</dd></div></dl><p className="sys-preserve">{scenario.instructorNotes || scenario.objectives}</p></div>}
            {inspector === 'routes' && <RouteInspector nodes={graph.nodes} edges={graph.edges} node={session.node} blockedIds={routes.filter(edge => edge.blocked).map(edge => edge.id)}
              selected={selectedRoute} onSelect={id=>{setSelectedRoute(id);if(id)setEntity('route')}} onLocate={locateRoute} />}
            {inspector === 'observations' && <div className="sys-inspector-body"><h3>Instructor observations</h3><p className="sys-muted">Mark actions you directly observe. These entries do not award drill points.</p>
              {(Object.entries(OBSERVATION_NAMES) as [ObservationKey, string][]).map(([key, label]) => <label className="sys-check" key={key}><input type="checkbox" checked={session.observations[key] !== null} disabled={!running} onChange={e => props.onObservation(key, e.target.checked)} />
                <span>{label}<small>{duration(session.observations[key])}</small></span></label>)}
              <dl className="sys-key-values"><div><dt>Required actions recorded</dt><dd>{scenario.requiredActions.filter(a => session.decisions[a] !== null).length}/{scenario.requiredActions.length}</dd></div><div><dt>Withdrawn-route attempts</dt><dd>{session.mistakes}</dd></div></dl></div>}
          </>}
        </div>
        {custom && <div className="exercise-controls"><Button tone="primary" className="primary-action" icon="play_arrow" disabled title="Assign a navigation-ready scenario before starting a custom section drill">New drill</Button><Button className="secondary-action" icon="add_alert" disabled>Next event</Button></div>}
        {session && <div className="exercise-controls">
          <Button tone="primary" className="primary-action" icon={running ? 'pause' : 'play_arrow'} onClick={session.status === 'complete' || session.earlierRecord !== null ? props.onNewDrill : props.onStartPause}>{session.status === 'complete' || session.earlierRecord !== null ? 'New drill' : running ? 'Pause drill' : session.status === 'ready' ? 'Start drill' : 'Resume drill'}</Button>
          <Button className="secondary-action" icon="add_alert" disabled={!running || phase === 'reroute'} onClick={props.onNext}>Next event</Button>
          <Button tone="tool" className="icon-action" icon="restart_alt" title="Prepare another drill" onClick={props.onNewDrill} />
        </div>}
      </div>
    </aside>
    {details && custom && <Modal title={project?.name ?? 'Section information'} onClose={()=>setDetails(false)} footer={<Button onClick={()=>setDetails(false)}>Close</Button>}><SectionProperties project={project} compiled={compiled} selected={sectionItem} tab="geometry" error={previewError}/></Modal>}
    {details && !custom && <Modal title={scenario.title} onClose={() => setDetails(false)} footer={<>
      <Button onClick={() => setDetails(false)}>Close</Button>
      {session && <Button disabled={session.status === 'complete' || session.status === 'ready' || session.earlierRecord !== null}
        onClick={() => { setDetails(false); props.onEnd() }}>End current drill</Button>}
    </>}>
      <div className="sys-record-detail">
        <div className="sys-record-heading"><ScenarioGlyph hazard={scenario.hazard} size={28} /><span>Scenario record</span></div>
        <RecordSection title="General information">
          <dl><div><dt>Reference</dt><dd>{scenario.code}</dd></div><div><dt>Version</dt><dd>{scenario.version}</dd></div><div><dt>Area</dt><dd>{scenario.area}</dd></div>
            {scenario.sourceIncident && <div><dt>Source</dt><dd>{scenario.sourceIncident.reference} - {scenario.sourceIncident.title}</dd></div>}
          </dl>
        </RecordSection>
        <RecordSection title="Training brief"><p className="sys-preserve">{scenario.brief}</p></RecordSection>
        <RecordSection title="Learning objectives"><p className="sys-preserve">{scenario.objectives}</p></RecordSection>
        <RecordSection title="Personnel">
          <dl><div><dt>Participants</dt><dd>{session?.participants.map(p => p.name).join(', ') || 'Not assigned'}</dd></div><div><dt>Instructor</dt><dd>{session?.instructor || 'Not assigned'}</dd></div></dl>
        </RecordSection>
      </div>
    </Modal>}
  </section>
}
