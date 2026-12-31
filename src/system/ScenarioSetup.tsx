import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { PanelLeft, PanelRight, Maximize2, Minimize2, RotateCcw, Move, Undo2, Redo2, Pencil } from 'lucide-react'
import { applySceneTransform, supportsTransform, transformTarget, type TransformMode } from '../mine/sceneTransforms'
import { DockHandle, useDrillDock } from './DrillDock'
import ScenarioGlyph from '../components/ScenarioGlyph'
import { VIEW_OPTIONS, isAxisView, type MineView } from '../components/world/viewMath'
import { useViewportShortcuts } from '../components/world/useViewportShortcuts'
import MineScene from '../components/MineScene'
import type { CameraMode, DrillPhase, ScenarioKind, ViewStyle } from '../types'
import type { Participant, Scenario, TrainingData } from './types'
import { ACTION_NAMES, EDGES, HAZARDS, NODES } from './types'
import { copy, makeScenario, scenarioErrors, sceneRoutes, uid } from './model'
import { Button, Errors, Field, Modal, RecordSection } from './ui'
import { namedSectionCopy, reuseSectionGeometry, sectionSaveCommand } from '../mine/sceneWorkspace'
import { SetupSceneTree, findSceneItem, type SceneTreeItem } from './SetupSceneTree'
import { parseMineProject } from '../mine/project'
import { compileMine, type CompiledMine } from '../mine/compiler'
import { CompiledMineScene } from '../mine/CompiledMineScene'
import type { WallMode } from '../mine/JoinedMine'
import { baselineMine } from '../mine/baseline'
import { serializeMineProject, type MineProject, type Tunnel } from '../mine/project'
import { emptyMine, startHistory, commitHistory, undoHistory, redoHistory, appendTunnel, moveTunnel, type MineHistory } from '../mine/editor'
import { MinePlan, TunnelProperties } from '../mine/MinePlan'
import { ObjectProperties } from '../mine/ObjectProperties'
import { SectionTrainingPanel } from './SectionTrainingPanel'
import { PLACE_OPTIONS, addPointObject, addConnection, findObject, updateObject, removeObject, type PlaceKind, type PointKind } from '../mine/authoring'
import { readLocalMines, saveMineLibrary, upsertMine, importedCopy, type MineLibrary } from '../mine/mineLibrary'
import { cameraTooltip } from '../components/world/shortcutReference'


function SetupNavGlyph({id}: {id:string}) {
  const shapes = (() => {
    switch(id) {
      case 'geometry': return <><path d="M3 21V11a9 9 0 0 1 18 0v10H16V11a4 4 0 0 0-8 0v10Z" fill="#8D9BA4" stroke="#C2CCD2"/><path d="M2 21h20" stroke="#C2CCD2"/></>;
      case 'equipment': return <><path d="M2 12h10l3 4h4v3H3a1 1 0 0 1-1-1Z" fill="#919EA7" stroke="#C0CBD2"/><path d="M6 12V6a2 2 0 0 1 2-2h3l4 8" fill="#919EA7" stroke="#C0CBD2"/><path d="M8 6h3l2 4H8Z" fill="#39454D"/><path d="M15 14l5-5m0 0 2 4v4h-4" stroke="#C0CBD2" fill="#919EA7"/><circle cx="6" cy="19" r="3" fill="#252D34" stroke="#A6B3BC"/><circle cx="15" cy="19" r="3" fill="#252D34" stroke="#A6B3BC"/></>;
      case 'lighting': return <><path d="M8 3h8M12 3v4" stroke="#C2CCD2"/><path d="M8 7h8q1 0 2 2l3 6H3l3-6q1-2 2-2Z" fill="#929FA8" stroke="#C0CBD2"/><path d="M5 15h14" stroke="#CDD5DA" strokeWidth="3"/><path d="M7 19l-1 2m6-2v3m5-3 1 2" stroke="#C0CBD2"/></>;
      case 'waypoints': return <><circle cx="12" cy="12" r="7" stroke="#BDC8CF"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5" stroke="#BDC8CF"/><circle cx="12" cy="12" r="3" fill="#C2CCD2"/></>;
      case 'connections': return <><path d="M5 18V8q0-3 3-3h5q3 0 3 3v8q0 3 3 3" stroke="#AAB8C1" strokeWidth="2"/><circle cx="5" cy="19" r="3" fill="#86949E" stroke="#C0CBD2"/><circle cx="20" cy="19" r="3" fill="#C2CCD2"/><circle cx="12" cy="5" r="2.5" fill="#C0CBD2"/></>;
      case 'hazards': return <><path d="M10 4q2-3 4 0l8 15q1 2-2 2H4q-3 0-2-2Z" fill="#BCA071" stroke="#D2B58A"/><path d="M12 8v6" stroke="#30393F" strokeWidth="2"/><circle cx="12" cy="17.5" r="1.1" fill="#30393F"/></>;
      case 'brief': return <><rect x="4" y="3" width="16" height="19" rx="2" fill="#9CAAB3" stroke="#C6D0D6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#46545E"/><path d="M8 3h5v3H8Z" fill="#C2CCD2"/></>;
      case 'hazard': return <><path d="M9 2h6M12 2v3m6 1 2-2" stroke="#C0CBD2"/><circle cx="12" cy="13" r="9" fill="#909EA8" stroke="#C0CBD2"/><path d="M12 13V6a7 7 0 0 1 7 7Z" fill="#BCA071"/><path d="M12 9v4l3 3" stroke="#39454D"/></>;
      case 'routes': return <><path d="M4 20h3q4 0 4-4V9q0-4 4-4h5" stroke="#A0AFB9" strokeWidth="3"/><circle cx="4" cy="20" r="2.5" fill="#C0CBD2"/><path d="M16 1l5 4-5 4" stroke="#C2CCD2" strokeWidth="2.5"/></>;
      case 'assessment': return <><rect x="4" y="4" width="16" height="18" rx="2" fill="#9CAAB3" stroke="#C0CBD2"/><rect x="8" y="2" width="8" height="5" rx="1.5" fill="#C2CCD2"/><path d="M7 11l2 2 3-4m-5 8 2 2 3-4m2-3h3m-3 6h3" stroke="#46545E"/></>;
      case 'run': return <><circle cx="9" cy="8" r="4" fill="#B1BEC7"/><path d="M4 7a5 5 0 0 1 10 0H4Z" fill="#C2CCD2"/><path d="M2 21v-3a7 7 0 0 1 14 0v3Z" fill="#929FA8"/><path d="M17 12q-1-.5-1 1v8q0 1.5 1 1l6-4q1-1 0-2Z" fill="#C2CCD2"/></>;
      default: return null;
    }
  })();
  return <svg className="setup-nav-glyph" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes}</svg>;
}

type RunProps = {
  scenario: Scenario; data: TrainingData; onPrepare: (scenario: Scenario, participants: Participant[], instructor: string, automatic: boolean, start: boolean) => void
  onAddTrainee: () => void; startImmediately?: boolean
}
export function RunForm({ scenario, data, onPrepare, onAddTrainee, startImmediately = false }: RunProps) {
  const [selected, setSelected] = useState<string[]>(() => data.sessions.find(s => s.id === data.activeSessionId)?.participants.map(p => p.id) ?? [])
  const [instructor, setInstructor] = useState(data.preferences.instructor)
  const [automatic, setAutomatic] = useState(data.preferences.autoEvents)
  const [errors, setErrors] = useState<string[]>([])
  const trainees = data.trainees.filter(t => t.active)
  const prepare = () => {
    const chosen = trainees.filter(t => selected.includes(t.id))
    const messages = []
    if (scenario.status !== 'ready') messages.push('Save this scenario as ready before preparing a drill.')
    if (!chosen.length) messages.push('Select at least one trainee.')
    if (!instructor.trim()) messages.push('Enter the instructor name.')
    if (chosen.length > 50) messages.push('Use a maximum of 50 participants per drill.')
    setErrors(messages)
    if (!messages.length) onPrepare(scenario, chosen.map(({ id, name, employeeNumber, department }) => ({ id, name, employeeNumber, department })), instructor.trim(), automatic, startImmediately)
  }
  return <div className="sys-run-form">
    <Field label="Instructor"><input value={instructor} maxLength={160} onChange={e => setInstructor(e.target.value)} placeholder="Instructor name" /></Field>
    <div className="sys-label-row"><span>Participants</span><Button tone="tool" icon="add" title="Add trainee" onClick={onAddTrainee} /></div>
    {trainees.length ? <div className="sys-participant-picker">{trainees.map(t => <label className="sys-check" key={t.id}><input type="checkbox" checked={selected.includes(t.id)}
      onChange={e => setSelected(e.target.checked ? [...selected, t.id] : selected.filter(id => id !== t.id))} /><span>{t.name}<small>{t.employeeNumber || t.department}</small></span></label>)}</div>
      : <div className="sys-compact-empty"><p>No active trainee records yet.</p><Button icon="add" onClick={onAddTrainee}>Add trainee</Button></div>}
    <label className="sys-check"><input type="checkbox" checked={automatic} onChange={e => setAutomatic(e.target.checked)} />Timed scenario events</label>
    <p className="sys-muted">Manual mode lets the instructor introduce each event. Trainee choices and movement are always recorded from input.</p>
    <Errors messages={errors} />
    <Button tone="primary" icon="play_arrow" onClick={prepare} disabled={scenario.status !== 'ready'}>{startImmediately ? 'Start configured drill' : 'Prepare drill'}</Button>
  </div>
}

type Props = {
  scenario: Scenario; data: TrainingData; onSave: (scenario: Scenario) => void; onSelect: (id: string) => void
  onPrepare: RunProps['onPrepare']; onPrepareCustom: (project:MineProject)=>void; onAddTrainee: () => void; notify: (text: string) => void; onDirty: (dirty: boolean) => void
}
export function ScenarioSetup({ scenario, data, onSave, onSelect, onPrepare, onPrepareCustom, onAddTrainee, notify, onDirty }: Props) {
  const [draft, setDraft] = useState(() => copy(scenario))
  const [section, setSection] = useState('brief')
  const [construction,setConstruction]=useState<string|null>('geometry')
  const [phase, setPhase] = useState<DrillPhase>('idle')
  const [errors, setErrors] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)
  const [showRoutes, setShowRoutes] = useState(true)
  const [showLabels, setShowLabels] = useState(data.preferences.showLabels)
  const [showGrid, setShowGrid] = useState(data.preferences.showGrid)
  const [viewStyle, setViewStyle] = useState<ViewStyle>(data.preferences.viewStyle)
  const [view, setView] = useState<MineView>('perspective')
  const [quality, setQuality] = useState<'performance' | 'detail'>('performance')
  const [wallMode, setWallMode] = useState<WallMode>('full')
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit')
  const [frameRequest, setFrameRequest] = useState(0)
  const dock = useDrillDock('minesafe.setup.dock.v1')
  const [treeOpen, setTreeOpen] = useState(true)
  const [treeHeight, setTreeHeight] = useState(250)
  const [sceneSelection, setSceneSelection] = useState<SceneTreeItem | null>(null)
  const [selectionFrame, setSelectionFrame] = useState<SceneTreeItem | null>(null)
  // M03 compiled mine preview: intentionally separate from scenario persistence.
  const [compiled, setCompiled] = useState<CompiledMine | null>(null)
  // M04 plan authoring: local project history, never assigned to the drill.
  // M11 local mine library: commit storage before accepting an edit.
  const [library, setLibrary] = useState(readLocalMines)
  const [history, setHistory] = useState<MineHistory | null>(()=>{const p=library.data.projects.find(p=>p.id===library.data.activeId);return p?startHistory(p):null})
  const [planOpen, setPlanOpen] = useState(()=>history!==null)
  const [sceneEdit,setSceneEdit]=useState(false),[gizmoMode,setGizmoMode]=useState<TransformMode>('translate'),[gizmoSnap,setGizmoSnap]=useState(true),[gizmoBusy,setGizmoBusy]=useState(false)
  const [selectedTunnel, setSelectedTunnel] = useState<string | null>(null)
  const [selectedPlanObject,setSelectedPlanObject]=useState<string|null>(null)
  const [placement,setPlacement]=useState<PlaceKind|null>(null)
  const [routeStart,setRouteStart]=useState<string|null>(null)
  const cancelPlacement=()=>{setPlacement(null);setRouteStart(null)}
  const planProject = history?.present
  const editing = planOpen && !!planProject
  const activeObjectId=editing?(selectedTunnel?'tunnel:'+selectedTunnel:selectedPlanObject):sceneSelection?.id??null
  const selectedPlanTunnel=planProject?.tunnels.find(t=>'tunnel:'+t.id===activeObjectId)
  const selectedObject=planProject?findObject(planProject,activeObjectId):undefined
  const constructionRows=planProject?[
    ['geometry','Geometry',planProject.tunnels.length],['equipment','Equipment',planProject.equipment.filter(e=>e.kind!=='lamp').length],['lighting','Lighting',planProject.equipment.filter(e=>e.kind==='lamp').length],['waypoints','Waypoints',planProject.waypoints.length],['connections','Route connections',planProject.connections.length],['hazards','Hazard placements',planProject.hazards.length],
  ] as const:[]
  const availableObjects=PLACE_OPTIONS.filter(o=>construction==='geometry'||construction==='equipment'&&o.group==='Equipment'||construction==='lighting'&&o.group==='Lighting'||construction==='waypoints'&&o.kind==='waypoint'||construction==='connections'&&o.kind==='connection'||construction==='hazards'&&o.group==='Hazards')
  const sectionTitle=section==='brief'?'Training brief':section==='hazard'?'Hazards & timing':section==='routes'?'Routes & movement':section==='assessment'?'Assessment':'Assign & run'

  const gizmoTarget=sceneEdit&&!editing&&compiled?transformTarget(compiled.project,sceneSelection?.id):undefined
  const gizmoAllowed=(mode:TransformMode)=>!!compiled&&supportsTransform(compiled.project,gizmoTarget,mode)
  const effectiveMode=gizmoAllowed(gizmoMode)?gizmoMode:'translate'
  const [importError, setImportError] = useState(library.error ?? '')
  const [saveAsOpen,setSaveAsOpen]=useState(false),[saveAsName,setSaveAsName]=useState(''),[saveAsError,setSaveAsError]=useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const importToken = useRef(0)
  const persist = (next:MineLibrary) => {
    const saved=saveMineLibrary(window.localStorage,library,next);setLibrary(saved)
  }
  const showMine = (next:MineHistory,preview:CompiledMine|null=null) => {
    setConstruction('geometry');setSceneEdit(false);setHistory(next);setCompiled(preview);setPlanOpen(!preview);setSelectedTunnel(null);setSelectedPlanObject(null);cancelPlacement();setSceneSelection(null);setSelectionFrame(null);setImportError('');setPhase('idle');setView('perspective');setCameraMode('orbit');setFrameRequest(v=>v+1);dock.openRight()
  }
  const resetPreview = () => {
    importToken.current++
    try {persist({...library.data,activeId:null});setSceneEdit(false);setHistory(null);setPlanOpen(false);setSelectedTunnel(null);setSelectedPlanObject(null);cancelPlacement();setCompiled(null);setImportError('');setSceneSelection(null);setSelectionFrame(null);setPhase('idle');setView('perspective');setCameraMode('orbit');setFrameRequest(v=>v+1)}
    catch(error){setImportError(error instanceof Error?error.message:'Unable to close section.')}
  }
  useEffect(()=>()=>{importToken.current++},[])
  const importMine = async (file: File) => {
    const token=++importToken.current;setImportError('')
    try {
      if(file.size>4_000_000)throw Error('Section JSON exceeds the 4 MB preview limit.')
      const input=parseMineProject(await file.text());if(token!==importToken.current)return
      const project=importedCopy(library.data,input,uid('mine')),next=startHistory(project)
      let preview:CompiledMine|null=null,warning=''
      try {preview=compileMine(project)}catch(error){warning='Opened as editable draft: '+(error instanceof Error?error.message:'Geometry not ready.')}
      persist(upsertMine(library.data,next.present));showMine(next,preview);if(warning)setImportError(warning)
    }catch(error){if(token===importToken.current)setImportError(error instanceof Error?error.message:'Unable to import section.')}
  }
  const openSavedMine=(id:string)=>{
    importToken.current++
    try {const p=library.data.projects.find(p=>p.id===id);if(!p)throw Error('Saved section not found.');const next=startHistory(p);persist({...library.data,activeId:id});showMine(next)}
    catch(error){setImportError(error instanceof Error?error.message:'Unable to open section.')}
  }
  const openEditor = () => {
    importToken.current++
    try {if(history){setSceneEdit(false);setPlanOpen(true);setSelectedTunnel(null);setSelectedPlanObject(null);cancelPlacement();setImportError('');dock.openRight();return}
      const p={...baselineMine(),id:uid('mine'),name:'Training layout (copy)',version:1},next=startHistory(p);persist(upsertMine(library.data,next.present));showMine(next)
    }catch(error){setImportError(error instanceof Error?error.message:'Unable to open editor.')}
  }
  const newPlan = () => {
    importToken.current++
    try {const next=startHistory({...emptyMine(uid('mine')),name:'Untitled shaft / tunnel'});persist(upsertMine(library.data,next.present));showMine(next)}
    catch(error){setImportError(error instanceof Error?error.message:'Unable to create section.')}
  }
  const editMine = (edit: (p: MineProject) => void): boolean => {
    if(!history)return false
    try {const next=commitHistory(history,edit);if(next!==history){
      const preview=!editing&&compiled?reuseSectionGeometry(compiled,compileMine(next.present)):null
      const refreshed=preview&&sceneSelection?findSceneItem(preview.project,draft,phase,sceneSelection.id,true):null
      persist(upsertMine(library.data,next.present));setHistory(next)
      if(preview){setCompiled(preview);setSceneSelection(refreshed??null)}
    }setImportError('');return true}
    catch(error){setImportError(error instanceof Error?error.message:'Section edit rejected.');return false}
  }
  const travelHistory = (direction:'undo'|'redo') => {
    if(!history)return
    try {const next=direction==='undo'?undoHistory(history):redoHistory(history);if(next!==history){const preview=!editing&&compiled?reuseSectionGeometry(compiled,compileMine(next.present)):null;persist(upsertMine(library.data,next.present));setHistory(next);if(preview){setCompiled(preview);setSceneSelection(sceneSelection?findSceneItem(preview.project,draft,phase,sceneSelection.id,true)??null:null)}setSelectedTunnel(null);setSelectedPlanObject(null);cancelPlacement();setImportError('')}}
    catch(error){setImportError(error instanceof Error?error.message:'History change rejected.')}
  }
  const generateMine = () => {
    if(!planProject)return
    cancelPlacement()
    try {const next=compileMine(planProject);setCompiled(next);setPlanOpen(false);setSceneSelection(null);setSelectionFrame(null);setImportError('');setPhase('idle');setView('perspective');setCameraMode('orbit');setFrameRequest(v=>v+1)}
    catch(error){setImportError(error instanceof Error?error.message:'Unable to generate geometry.')}
  }
  const toggleSceneEdit=()=>{
    if(gizmoBusy)return
    if(sceneEdit&&!editing){setSceneEdit(false);return}
    try{
      if(planProject){const next=compileMine(planProject);const id=activeObjectId;cancelPlacement();setCompiled(next);setPlanOpen(false);setSceneSelection(id?findSceneItem(next.project,draft,phase,id,true)??null:null);setSelectionFrame(null);if(editing){setView('perspective');setCameraMode('orbit');setFrameRequest(v=>v+1)}}
      else {const p={...baselineMine(),id:uid('mine'),name:'Training layout (copy)',version:1},next=startHistory(p),preview=compileMine(next.present);persist(upsertMine(library.data,next.present));showMine(next,preview)}
      setSceneEdit(true);setImportError('');dock.openRight()
    }catch(error){setImportError(error instanceof Error?error.message:'Unable to enter scene editing.')}
  }
  // M07B stable transform release
  const saveSection=()=>{
    if(!planProject||gizmoBusy)return
    try {persist(upsertMine(library.data,planProject));setImportError('');notify('Saved "'+planProject.name+'"')}
    catch(error){setImportError(error instanceof Error?error.message:'Section save failed.')}
  }
  const openSaveAs=()=>{
    if(!planProject||gizmoBusy)return
    setSaveAsName(planProject.name.slice(0,170)+' (copy)');setSaveAsError('');setSaveAsOpen(true)
  }
  const saveSectionAs=()=>{
    if(!planProject||gizmoBusy)return
    try {
      const project=namedSectionCopy(library.data,planProject,uid('mine'),saveAsName),next=startHistory(project)
      const preview=!editing&&compiled?reuseSectionGeometry(compiled,compileMine(next.present)):null
      persist(upsertMine(library.data,next.present));setHistory(next);setCompiled(preview)
      if(preview&&sceneSelection)setSceneSelection(findSceneItem(preview.project,draft,phase,sceneSelection.id,true)??null)
      setSaveAsOpen(false);setSaveAsError('');setImportError('');notify('Saved as "'+project.name+'"')
    }catch(error){setSaveAsError(error instanceof Error?error.message:'Save As failed.')}
  }
  // Save shortcuts apply throughout Scenario Setup, including the inspector.
  useEffect(()=>{
    const handler=(e:KeyboardEvent)=>{
      const command=sectionSaveCommand(e)
      if(!planProject||!command||e.isComposing)return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat||gizmoBusy||document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'))return
      if(command==='saveAs')openSaveAs();else saveSection()
    }
    window.addEventListener('keydown',handler,true)
    return()=>window.removeEventListener('keydown',handler,true)
  })
  const exportPlan = () => {
    if(!planProject)return
    try {const url=URL.createObjectURL(new Blob([serializeMineProject(planProject)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=planProject.id+'-v'+planProject.version+'.json';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setImportError('')}
    catch(error){setImportError(error instanceof Error?error.message:'Export failed.')}
  }
  const applyTunnel=(next:Tunnel)=>editMine(p=>{const i=p.tunnels.findIndex(t=>t.id===next.id);if(i<0)throw Error('Tunnel not found');p.tunnels[i]=next})
  const selectPlanObject=(id:string)=>{setSelectedTunnel(null);setSelectedPlanObject(id);setTreeOpen(true)}
  const beginPlacement=(kind:PlaceKind|null)=>{
    cancelPlacement();if(!kind)return
    if(!planProject?.tunnels.length){setImportError('Draw a tunnel before adding objects.');return}
    if(kind==='connection'&&planProject.waypoints.length<2){setImportError('Place at least two waypoints before connecting a route.');return}
    setSceneEdit(false);setPlanOpen(true);setSelectedTunnel(null);setSelectedPlanObject(null);setSceneSelection(null);setSelectionFrame(null);setPlacement(kind);setImportError('');setTreeOpen(true);dock.openRight()
  }
  const placeObject=(kind:PointKind,point:[number,number])=>{
    let id='';if(editMine(p=>{id=addPointObject(p,kind,uid('object'),point)})){cancelPlacement();selectPlanObject(id)}
  }
  const pickRoute=(id:string)=>{
    if(!routeStart){setRouteStart(id);setImportError('');return}
    let key='';if(editMine(p=>{key=addConnection(p,uid('route'),routeStart,id)})){cancelPlacement();selectPlanObject(key)}
  }
  const deleteSelected=()=>{
    if(!activeObjectId||!planProject)return
    const isTunnel=activeObjectId.startsWith('tunnel:')
    const related=selectedObject?.category==='node'?planProject.connections.filter(e=>e.from===selectedObject.value.id||e.to===selectedObject.value.id).length:0
    const message=isTunnel?'Delete this tunnel? Other objects and routes will stay in place.':related?'Delete this waypoint and its '+related+' route connection(s)?':'Delete the selected object?'
    if(!window.confirm(message))return
    if(editMine(p=>{if(isTunnel)p.tunnels=p.tunnels.filter(t=>'tunnel:'+t.id!==activeObjectId);else removeObject(p,activeObjectId,true)})){setSelectedTunnel(null);setSelectedPlanObject(null);setSceneSelection(null);setSelectionFrame(null);cancelPlacement()}
  }
  useEffect(() => { setSceneSelection(null);setSelectionFrame(null) }, [scenario.id, scenario.updatedAt, draft.hazard])
  const focusSceneItem = (item: SceneTreeItem) => {
    if(gizmoBusy)return
    if(editing){cancelPlacement();setSelectedTunnel(item.id.startsWith('tunnel:')?item.id.slice(7):null);setSelectedPlanObject(item.id.startsWith('tunnel:')?null:item.id);return}
    setSceneSelection(item)
  }
  const changeView = (next: MineView) => { setSelectionFrame(null); setView(next); setCameraMode(isAxisView(next) ? 'pan' : 'orbit'); setFrameRequest(v => v + 1) }
  const frame = () => { setSelectionFrame(null); if (view === 'firstPerson') changeView('perspective'); else setFrameRequest(v => v + 1) }
  useEffect(() => { onDirty(dirty) }, [dirty, onDirty])
  useEffect(() => {
    if (!dirty) return
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [dirty])
  useEffect(() => { setDraft(copy(scenario)); setErrors([]); setDirty(false) }, [scenario.id, scenario.updatedAt])
  const patch = (values: Partial<Scenario>) => { setDraft(current => ({ ...current, ...values })); setDirty(true) }
  const save = (status: 'draft' | 'ready') => {
    if (compiled || editing) return
    const messages = scenarioErrors(draft)
    const code = scenario.builtIn && draft.code === scenario.code ? makeScenario(draft.hazard).code : draft.code.trim()
    if (data.scenarios.some(s => s.id !== draft.id && s.code.toLowerCase() === code.toLowerCase())) messages.push('Use a unique scenario code.')
    setErrors(messages)
    if (messages.length) return
    const next = { ...copy(draft), title: draft.title.trim(), area: draft.area.trim(), code, status,
      version: scenario.builtIn ? 1 : scenario.version + 1, builtIn: false,
      id: scenario.builtIn ? uid('scenario') : draft.id, updatedAt: Date.now(), createdAt: scenario.builtIn ? Date.now() : scenario.createdAt }
    onSave(next); onSelect(next.id); setDraft(next); setDirty(false); notify(status === 'ready' ? 'Scenario saved and ready for training' : 'Scenario draft saved')
  }
  const viewportRef=useViewportShortcuts({view,onView:changeView,onFrameAll:frame,onFrameSelected:()=>{if(sceneSelection){if(view==='firstPerson'){setView('perspective');setCameraMode('orbit')}setSelectionFrame(sceneSelection);setFrameRequest(v=>v+1)}else frame()},onMaximize:dock.toggleFocus,onEditorKey:e=>{if(!sceneEdit||editing)return false;if(gizmoBusy)return e.code!=='Escape';if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyZ'){if(!e.repeat)travelHistory(e.shiftKey?'redo':'undo');return true}if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return false;const mode=e.code==='KeyG'?'translate':e.code==='KeyR'?'rotate':e.code==='KeyS'?'scale':null;if(!mode)return false;if(gizmoAllowed(mode))setGizmoMode(mode);return true}})
  const saved = data.scenarios.find(s => s.id === draft.id) ?? scenario
  return <div className={'sys-editor-layout setup-workspace-v1' + (dock.compact ? ' setup-compact' : '')}
    style={{ '--setup-left': (dock.leftOpen ? dock.left : 0) + 'px', '--setup-right': (dock.rightOpen ? dock.right : 0) + 'px', '--setup-left-divider': dock.leftOpen ? '6px' : '0px', '--setup-right-divider': dock.rightOpen ? '6px' : '0px' } as CSSProperties}>
    <aside className="tool-rail setup-layout-tools" aria-label="Setup layout controls">
      <Button tone="tool" title={dock.leftOpen ? 'Hide setup navigation' : 'Show setup navigation'} aria-label={dock.leftOpen ? 'Hide setup navigation' : 'Show setup navigation'} aria-expanded={dock.leftOpen} aria-controls="setup-navigation" onClick={dock.toggleLeft}><PanelLeft size={18} aria-hidden="true" /></Button>
      <Button tone="tool" title={dock.rightOpen ? 'Hide properties' : 'Show properties'} aria-label={dock.rightOpen ? 'Hide properties' : 'Show properties'} aria-expanded={dock.rightOpen} aria-controls="setup-properties" onClick={dock.toggleRight}><PanelRight size={18} aria-hidden="true" /></Button>
      <Button tone="tool" title={dock.focus ? 'Restore workspace (Ctrl + Space in 3D)' : 'Focus viewport (Ctrl + Space in 3D)'} aria-label={dock.focus ? 'Restore workspace' : 'Focus viewport'} aria-pressed={dock.focus} onClick={dock.toggleFocus}>{dock.focus ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}</Button>
      <Button tone="tool" title="Reset setup layout" aria-label="Reset setup layout" onClick={dock.reset}><RotateCcw size={18} aria-hidden="true" /></Button>
    </aside>
    <aside className="sys-editor-tree" id="setup-navigation" hidden={!dock.leftOpen}>
      <div className="editor-header"><span>{planProject?'Scene setup':'Scenario setup'}</span><span className={'setup-status' + (dirty ? ' is-dirty' : '')} role="status">{planProject?'v'+planProject.version:dirty ? 'Unsaved' : saved.status === 'ready' ? 'Ready' : saved.status === 'archived' ? 'Archived' : 'Draft'}</span></div>
      {planProject?<><div className="sys-scenario-summary setup-scenario-identity"><svg viewBox="0 0 32 32" width="30" height="30" fill="none" strokeWidth="1.6" aria-hidden="true"><path stroke="#c2cdd6" d="M3 28V15Q3 4 16 4T29 15V28Z"/><path stroke="#e69537" d="M9 28V16Q9 10 16 10T23 16V28M13 28l2-8m4 8-2-8"/></svg><div><span>Shaft / tunnel</span><h2>{planProject.name}</h2><p>{planProject.units==='m'?'Metres':'Scene units'} / Single level</p></div></div>
      <nav className="sys-section-nav setup-construction-nav" aria-label="Construction"><div className="setup-nav-heading">Construction</div>{constructionRows.map(([id,label,count])=><button type="button" key={id} disabled={gizmoBusy} aria-current={construction===id?'true':undefined} className={construction===id?'selected':''} onClick={()=>{cancelPlacement();setConstruction(id);dock.openRight()}}><SetupNavGlyph id={id}/><span className="setup-nav-label">{label}</span><small>{count}</small></button>)}</nav></>:<div className="sys-scenario-summary setup-scenario-identity"><ScenarioGlyph hazard={draft.hazard} size={30} /><div><span>{draft.code} · v{draft.version}</span><h2>{draft.title}</h2><p>{draft.area}</p></div></div>}
      <nav className="sys-section-nav" aria-label="Scenario configuration"><div className="setup-nav-heading">Configuration</div>{[
        ['brief', 'Training brief'], ['hazard', 'Hazards & timing'], ['routes', 'Routes & movement'],
        ['assessment', 'Assessment'], ['run', 'Assign & run'],
      ].map(([id, label]) => <button type="button" key={id} disabled={gizmoBusy} aria-current={section === id && (!planProject||construction===null) ? 'true' : undefined} className={section === id && (!planProject||construction===null) ? 'selected' : ''} onClick={() => { cancelPlacement();setConstruction(null);setSection(id);dock.openRight() }}><SetupNavGlyph id={id}/><span className="setup-nav-label">{label}</span></button>)}</nav>
      {!planProject&&draft.sourceIncident && <div className="sys-source-note"><span className="section-title">Source incident</span><strong>{draft.sourceIncident.reference}</strong><p>{draft.sourceIncident.title}</p><small>{draft.sourceIncident.occurredOn}</small></div>}
      <div className="sys-source-note"><span className="section-title">{planProject?'Project information':'Version information'}</span><p>{planProject?'Saved locally / v'+planProject.version:(draft.builtIn?'Built-in':'Custom')+' / v'+draft.version}</p></div>
    </aside>
    {dock.leftOpen && !dock.compact && <DockHandle className="setup-left-handle" label="Resize setup navigation" axis="x" value={dock.left} min={180} max={dock.leftMax} onChange={dock.resizeLeft} onReset={() => dock.resizeLeft(235)} />}
    <section className="sys-preview">
      {editing ? <header className="editor-header"><span>Shaft / tunnel editor · Top plan</span><span>{planProject?.name}</span><button className="scene-edit-toggle" type="button" disabled={!planProject?.tunnels.length} onClick={toggleSceneEdit}><Pencil size={14}/>Edit Scene</button></header> : <header className="editor-header setup-viewport-header">
        <div className="setup-view-tools" role="group" aria-label="Preview view controls">
          <button className={"scene-edit-toggle"+(sceneEdit?" is-active":"")} type="button" aria-pressed={sceneEdit} disabled={gizmoBusy} onClick={toggleSceneEdit}><Pencil size={14}/>{sceneEdit?"Exit Edit Scene":"Edit Scene"}</button><span className="setup-tool-divider" />
          <select aria-label="Camera view" title="Camera view (Numpad 1 / 3 / 7; Numpad 5 toggles projection)" value={view} onChange={e => changeView(e.target.value as MineView)}>{VIEW_OPTIONS.filter(option => !compiled || option.value !== 'firstPerson').map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          <select aria-label="Rendering quality" title="Rendering quality" value={quality} onChange={e => setQuality(e.target.value as 'performance' | 'detail')}><option value="performance">Performance</option><option value="detail">Detail</option></select>
          <span className="setup-tool-divider" />
          <Button tone="tool" icon="layers" title="Toggle labels (no shortcut assigned)" aria-label="Toggle labels" aria-pressed={showLabels} onClick={() => setShowLabels(v => !v)} />
          <Button tone="tool" icon="route" title="Toggle route guidance (no shortcut assigned)" aria-label="Toggle route guidance" aria-pressed={showRoutes} onClick={() => setShowRoutes(v => !v)} />
          <Button tone="tool" icon="grid_4x4" title="Toggle grid (no shortcut assigned)" aria-label="Toggle grid" aria-pressed={showGrid} onClick={() => setShowGrid(v => !v)} />
        </div>
        <div className="setup-view-tools setup-render-modes" role="group" aria-label="Rendering mode">{(['wireframe', 'solid', 'rendered'] as const).map(style => <Button key={style} tone="tool" icon={style === 'wireframe' ? 'grid_on' : style === 'solid' ? 'circle' : 'view_in_ar'} title={style[0].toUpperCase()+style.slice(1)+' (no shortcut assigned)'} aria-label={style} aria-pressed={viewStyle === style} onClick={() => setViewStyle(style)} />)}</div>
      </header>}
      {editing && planProject ? <MinePlan key={planProject.id} project={planProject} selected={selectedTunnel} objectSelected={selectedPlanObject} placement={placement} routeStart={routeStart} onSelect={id=>{setSelectedTunnel(id);setSelectedPlanObject(null)}} onObjectSelect={selectPlanObject} onPlace={placeObject} onRoutePick={pickRoute} onCancelPlacement={cancelPlacement} onDraw={(a,b,bend)=>{const id=uid('tunnel');const ok=editMine(p=>{appendTunnel(p,id,a,b,bend)});if(ok){setSelectedTunnel(id);setSelectedPlanObject(null)}return ok}} onMove={(id,dx,dz)=>editMine(p=>{const t=p.tunnels.find(t=>t.id===id);if(!t)throw Error('Tunnel not found');moveTunnel(t,dx,dz)})} onUndo={()=>{cancelPlacement();travelHistory('undo')}} onRedo={()=>{cancelPlacement();travelHistory('redo')}} canUndo={!!history?.past.length} canRedo={!!history?.future.length} /> : <div className="viewport-stage" ref={viewportRef} data-mine-viewport tabIndex={0} aria-label="Section 3D viewport">
        {compiled ? <CompiledMineScene gizmo={gizmoTarget?{target:gizmoTarget,mode:effectiveMode,snap:gizmoSnap,onBusy:setGizmoBusy,onCommit:(id,mode,value)=>editMine(p=>applySceneTransform(p,id,mode,value))}:undefined} mine={compiled} wallMode={wallMode} view={view} quality={quality} cameraMode={cameraMode} frameRequest={frameRequest} viewStyle={viewStyle} showGrid={showGrid} showRoutes={showRoutes} showLabels={showLabels} selectedRouteId={sceneSelection?.routeId} selectedObjectId={sceneSelection?.id} onObjectSelect={id=>{if(!id){setSceneSelection(null);return}const item=findSceneItem(compiled?.project,draft,phase,id,!!compiled);if(item){setTreeOpen(true);focusSceneItem(item)}}} routeFocus={selectionFrame ?? undefined} /> :
        <MineScene phase={phase} scenario={draft.hazard} view={view} quality={quality} animateHazards={phase !== 'idle'} frameRequest={frameRequest} cameraMode={cameraMode} showGrid={showGrid} viewStyle={viewStyle} showRoutes={showRoutes} showLabels={showLabels} playerPosition={NODES.find(n => n.id === draft.startingNode)?.position} routeSegments={sceneRoutes(draft, phase)} selectedRouteId={sceneSelection?.routeId} selectedObjectId={sceneSelection?.id} onObjectSelect={id=>{if(!id){setSceneSelection(null);return}const item=findSceneItem(undefined,draft,phase,id,false);if(item){setTreeOpen(true);focusSceneItem(item)}}} routeFocus={selectionFrame ?? undefined} />}
        {sceneEdit&&compiled&&<div className="scene-gizmo-toolbar" role="toolbar" aria-label="Scene transform tools">
          {([{mode:'translate',label:'Move',key:'G',Glyph:Move},{mode:'rotate',label:'Rotate',key:'R',Glyph:RotateCcw},{mode:'scale',label:'Scale',key:'S',Glyph:Maximize2}] as const).map(({mode,label,key,Glyph})=><button type="button" key={mode} disabled={gizmoBusy||!gizmoAllowed(mode)} aria-pressed={!!gizmoTarget&&effectiveMode===mode} aria-label={label} title={label+' ('+key+')'} onClick={()=>setGizmoMode(mode)}><Glyph size={17}/></button>)}
          <span className="scene-gizmo-divider"/><button type="button" title="Undo (Ctrl + Z)" aria-label="Undo" disabled={gizmoBusy||!history?.past.length} onClick={()=>travelHistory('undo')}><Undo2 size={16}/></button><button type="button" title="Redo (Ctrl + Shift + Z)" aria-label="Redo" disabled={gizmoBusy||!history?.future.length} onClick={()=>travelHistory('redo')}><Redo2 size={16}/></button>
          <span className="scene-gizmo-divider"/><label title="Move 0.25 units; rotate 15 degrees; scale 0.1"><input type="checkbox" checked={gizmoSnap} disabled={gizmoBusy} onChange={e=>setGizmoSnap(e.target.checked)}/>Snap</label>
          <span className="scene-gizmo-hint">{!gizmoTarget?'Select an object':gizmoTarget.kind==='tunnel'&&effectiveMode==='scale'?'Uniform scale: centre handle':gizmoTarget.kind==='tunnel'?'Horizontal tunnel transform':effectiveMode==='rotate'?'Y-axis rotation':gizmoTarget.kind==='point'?'Move point':'Transform object'}</span>
        </div>}
        <div className="tool-rail setup-camera-tools" role="group" aria-label="Camera controls">
          {([['orbit', 'orbit', 'Orbit'], ['pan', 'pan_tool', 'Pan'], ['zoom', 'zoom_in', 'Zoom']] as [CameraMode, string, string][]).map(([id, icon, label]) => <Button key={id} tone="tool" icon={icon} title={cameraTooltip(id,label)} aria-label={label} disabled={view === 'firstPerson' || (isAxisView(view) && id === 'orbit')} aria-pressed={cameraMode === id} onClick={() => setCameraMode(id)} />)}
          <span className="setup-tool-divider" /><Button tone="tool" icon="filter_center_focus" title="Frame scene (Home)" aria-label="Frame scene" onClick={frame} />
        </div>
        <div className="viewport-overlay top-left"><strong>{compiled?.project.name ?? draft.area}</strong><span>{VIEW_OPTIONS.find(option => option.value === view)?.label} · {compiled ? (sceneEdit?'Edit Scene':'Section preview') : 'Scenario preview'}</span></div>
      </div>}
      <div className="setup-m03-bottom">
        {importError && <div className="setup-m03-error" role="alert">{importError}</div>}
        {editing ? <div className="sys-preview-phases"><span>Section editor · Not assigned to a drill</span><small>{planProject?.tunnels.length} tunnels · Saved locally</small></div> : compiled ? <div className="sys-preview-phases"><span>{sceneEdit?"Edit Scene · Saved locally":"Compiled section · Preview only"}</span><label>Walls <select aria-label="Wall visibility" value={wallMode} onChange={e => setWallMode(e.target.value as WallMode)}><option value="full">Full walls</option><option value="cutaway">Low cutaway</option></select></label><small>{compiled.tunnels.length} tunnels · {compiled.routes.length} routes</small></div> :
      <div className="sys-preview-phases" role="group" aria-label="Preview exercise phase"><span>Preview phase</span>{([['idle', 'Baseline'], ['alarm', 'Hazard'], ['blocked', 'Route loss'], ['reroute', 'Alternate']] as [DrillPhase, string][]).map(([value, label]) => <button type="button" key={value} aria-pressed={phase === value} className={phase === value ? 'selected' : ''} onClick={() => setPhase(value)}>{label}</button>)}<small>Preview only</small></div>}
        <div className="setup-m03-actions">
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={e => { const file=e.currentTarget.files?.[0]; e.currentTarget.value=''; if(file) void importMine(file) }} />
          <button type="button" onClick={() => fileInput.current?.click()}>Import JSON</button>
          {!editing && <button type="button" onClick={openEditor}>Edit plan</button>}
          <button type="button" onClick={newPlan}>New shaft / tunnel</button>
          <label>Shafts / tunnels <select aria-label="Saved shafts and tunnels" value={library.data.activeId??''} onChange={e=>{if(e.target.value)openSavedMine(e.target.value);else resetPreview()}}><option value="">Training section</option>{library.data.projects.map(p=><option key={p.id} value={p.id}>{p.name} · v{p.version}</option>)}</select></label>
          {editing && <button type="button" onClick={generateMine} disabled={!planProject?.tunnels.length}>Generate 3D</button>}
          {history && <button type="button" onClick={exportPlan}>Export JSON</button>}
          {(compiled || editing) && <button type="button" onClick={resetPreview}>Training section</button>}
        </div>
      </div>
    </section>
    {dock.rightOpen && !dock.compact && <DockHandle className="setup-right-handle" label="Resize setup properties" axis="x" sign={-1} value={dock.right} min={310} max={dock.rightMax} onChange={dock.resizeRight} onReset={() => dock.resizeRight(340)} />}
    <aside className="sys-editor-properties" id="setup-properties" hidden={!dock.rightOpen} style={{ '--setup-tree-height': treeHeight + 'px' } as CSSProperties}>
      <header className="editor-header"><span>{planProject&&construction!==null?(constructionRows.find(row=>row[0]===construction)?.[1]??'Section properties'):sectionTitle}</span><span className="setup-properties-caption">Properties</span></header>
      <div className="sys-editor-form">
        {planProject&&<div hidden={construction!==null}><SectionTrainingPanel key={planProject.id} project={planProject} section={section} data={data} disabled={gizmoBusy||dirty} onStart={()=>onPrepareCustom(planProject)} onApply={value=>{const ok=editMine(p=>{p.training=value});if(ok)notify('Configuration saved');return ok}}/></div>}
        {planProject ? <div hidden={construction===null}>
          <RecordSection title="Section project"><div className="mine-plan-properties"><label>Project name<input key={planProject.id+":"+planProject.name} defaultValue={planProject.name} maxLength={180} onBlur={e=>{const value=e.currentTarget.value.trim();if(value && value!==planProject.name)editMine(p=>{p.name=value});else e.currentTarget.value=planProject.name}} /></label><p className="sys-muted">Version {planProject.version} · {planProject.units==='m'?'Metres':'Scene units'} · Single level</p></div></RecordSection>
          <RecordSection title="Add object"><div className="mine-plan-properties setup-object-authoring">
            <label>Object type<select aria-label="Add scene object" value={placement??''} onChange={e=>beginPlacement((e.target.value||null) as PlaceKind|null)}><option value="">Choose an object...</option>{['Equipment','Lighting','Navigation','Hazards'].filter(group=>availableObjects.some(o=>o.group===group)).map(group=><optgroup key={group} label={group}>{availableObjects.filter(o=>o.group===group).map(o=><option key={o.kind} value={o.kind}>{o.label}</option>)}</optgroup>)}</select></label>
            {placement&&<div className="setup-placement-instruction"><span>{placement==='connection'?(routeStart?'Click the destination waypoint.':'Click the starting waypoint.'):placement==='waypoint'?'Click a wall to cut an opening or the floor to place a waypoint.':'Click a position inside the tunnel plan.'}</span><button type="button" onClick={cancelPlacement}>Cancel</button></div>}
          </div></RecordSection>
          <RecordSection title={selectedPlanTunnel?'Tunnel properties':'Object properties'}>{selectedPlanTunnel ? <TunnelProperties key={JSON.stringify(selectedPlanTunnel)} tunnel={selectedPlanTunnel} units={planProject.units==='m'?'m':'su'} onApply={applyTunnel} onDelete={deleteSelected}/> : selectedObject ? <ObjectProperties key={JSON.stringify(selectedObject)} object={selectedObject} project={planProject} onApply={next=>editMine(p=>updateObject(p,next))} onDelete={deleteSelected}/> : <p className="sys-muted">Select an object in the Scene Tree or viewport.</p>}</RecordSection>
          <RecordSection title="Geometry validation" defaultOpen={false}><p className="sys-muted">Apply properties saves the edit locally. Edits in the 3D preview also regenerate the compiled scene. Existing equipment and routes stay at their coordinates when a tunnel changes. Routes are checked against the joined floor; this is not a clearance or structural safety test. Custom-section drills remain unavailable.</p></RecordSection>
        </div> : <>
        {section === 'brief' && <>
          <RecordSection title="General information">
          <div className="sys-inline-fields"><Field label="Scenario code"><input maxLength={180} value={draft.code} onChange={e => patch({ code: e.target.value })} /></Field>
            <Field label="Hazard type"><select value={draft.hazard} onChange={e => patch({ hazard: e.target.value as ScenarioKind })}>{Object.entries(HAZARDS).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></Field></div>
          <Field label="Scenario title"><input maxLength={180} value={draft.title} onChange={e => patch({ title: e.target.value })} /></Field>
          <Field label="Mine area"><input maxLength={180} value={draft.area} onChange={e => patch({ area: e.target.value })} /></Field>
          </RecordSection>
          <RecordSection title="Training content">
          <Field label="Training brief"><textarea rows={5} maxLength={20000} value={draft.brief} onChange={e => patch({ brief: e.target.value })} /></Field>
          <Field label="Learning objectives"><textarea rows={3} maxLength={20000} value={draft.objectives} onChange={e => patch({ objectives: e.target.value })} /></Field>
          </RecordSection>
          <RecordSection title="Instructor notes" defaultOpen={false}>
          <Field label="Instructor notes"><textarea rows={4} maxLength={20000} value={draft.instructorNotes} onChange={e => patch({ instructorNotes: e.target.value })} /></Field>
          </RecordSection>
        </>}
        {section === 'hazard' && <>
          <RecordSection title="Event timing">
          <p className="sys-muted">The hazard starts with the drill. These times control route withdrawal and the alternate-route introduction when timed events are enabled.</p>
          <Field label="Withdraw primary route after (seconds)"><input type="number" min={1} max={600} value={draft.routeLossSeconds} onChange={e => patch({ routeLossSeconds: Number(e.target.value) })} /></Field>
          <Field label="Introduce alternate route after (seconds)"><input type="number" min={1} max={900} value={draft.alternateSeconds} onChange={e => patch({ alternateSeconds: Number(e.target.value) })} /></Field>
          <Field label="Drill time limit (seconds)"><input type="number" min={15} max={3600} value={draft.timeLimitSeconds} onChange={e => patch({ timeLimitSeconds: Number(e.target.value) })} /></Field>
          </RecordSection>
          <RecordSection title="Simulated conditions">
            <Field label="Baseline airflow (m/s)"><input type="number" min={0} max={20} step={0.1} value={draft.normalAirflow} onChange={e => patch({ normalAirflow: Number(e.target.value) })} /></Field>
            <Field label="Hazard airflow (m/s)"><input type="number" min={0} max={20} step={0.1} value={draft.hazardAirflow} onChange={e => patch({ hazardAirflow: Number(e.target.value) })} /></Field>
            <Field label="Hazard visibility (%)"><input type="number" min={0} max={100} value={draft.hazardVisibility} onChange={e => patch({ hazardVisibility: Number(e.target.value) })} /></Field>
          </RecordSection>
        </>}
        {section === 'routes' && <>
          <RecordSection title="Trainee movement">
          <Field label="Starting waypoint"><select value={draft.startingNode} onChange={e => patch({ startingNode: e.target.value })}>{NODES.filter(n => n.id !== 'refuge').map(n => <option key={n.id} value={n.id}>{n.name}</option>)}</select></Field>
          <Field label="Refuge destination"><input value="Refuge Chamber 2" readOnly /></Field>
          <Field label="Movement speed (scene m/s)"><input type="number" min={0.5} max={4} step={0.5} value={draft.speed} onChange={e => patch({ speed: Number(e.target.value) })} /></Field>
          </RecordSection>
          <RecordSection title="Route withdrawal">
          {EDGES.filter(e => e.route === 'primary').map(edge => <label className="sys-check" key={edge.id}><input type="checkbox" checked={draft.blockedEdges.includes(edge.id)}
            onChange={e => patch({ blockedEdges: e.target.checked ? [...draft.blockedEdges, edge.id] : draft.blockedEdges.filter(id => id !== edge.id) })} />
            {NODES.find(n => n.id === edge.from)?.name} → {NODES.find(n => n.id === edge.to)?.name}</label>)}
          <p className="sys-muted">The connected refuge route remains open. Waypoint controls move the trainee through this layout and record attempted withdrawn-route entries.</p>
          </RecordSection>
        </>}
        {section === 'assessment' && <>
          <RecordSection title="Required trainee actions">
          {Object.entries(ACTION_NAMES).map(([key, label]) => <label className="sys-check" key={key}><input type="checkbox" checked={draft.requiredActions.includes(key as keyof typeof ACTION_NAMES)}
            disabled={key === 'acknowledge' || key === 'refuge'} onChange={e => patch({ requiredActions: e.target.checked ? [...draft.requiredActions, key as keyof typeof ACTION_NAMES] : draft.requiredActions.filter(action => action !== key) })} />{label}</label>)}
          </RecordSection>
          <RecordSection title="Scoring">
          <Field label="Penalty per withdrawn-route attempt (points)"><input type="number" min={0} max={30} value={draft.mistakePenalty} onChange={e => patch({ mistakePenalty: Number(e.target.value) })} /></Field>
          <p className="sys-muted">The drill score measures these recorded actions and route attempts. Instructor observation checkboxes are kept separately and do not award points.</p>
          </RecordSection>
        </>}
        {section === 'run' && <>
          {dirty && <div className="sys-inline-note">Save your changes before assigning this version.</div>}
          <RecordSection title="Drill assignment">
          <h3>{saved.title}</h3><p className="sys-muted">{saved.code} · v{saved.version} · {saved.status}</p>
          {!dirty && <RunForm key={saved.id + '-' + saved.version} scenario={saved} data={data} onPrepare={onPrepare} onAddTrainee={onAddTrainee} startImmediately />}
          </RecordSection>
        </>}
        <Errors messages={errors} />
        </>}
      </div>
      {treeOpen && <DockHandle className="setup-tree-resize" label="Resize scene tree" axis="y" sign={-1} value={treeHeight} min={120} max={420} onChange={setTreeHeight} onReset={() => setTreeHeight(250)} />}
      <SetupSceneTree mine={editing ? planProject : compiled?.project} scenario={draft} phase={phase} selected={activeObjectId} onSelect={focusSceneItem} open={treeOpen} onToggle={() => setTreeOpen(v => !v)} />
      <footer className="sys-editor-footer">{planProject?<><Button disabled={gizmoBusy} title="Save As (Ctrl + Shift + S)" onClick={openSaveAs}>Save As...</Button><Button tone="primary" disabled={gizmoBusy} title="Save (Ctrl + S)" onClick={saveSection}>Save</Button></>:<><Button onClick={() => save('draft')}>Save draft</Button><Button tone="primary" onClick={() => save('ready')}>{scenario.builtIn ? 'Save custom version' : 'Save as ready'}</Button></>}</footer>
    </aside>
    {saveAsOpen&&planProject&&<Modal title="Save section as" onClose={()=>setSaveAsOpen(false)} footer={<><Button onClick={()=>setSaveAsOpen(false)}>Cancel</Button><Button tone="primary" type="submit" form="section-save-as-form">Save As</Button></>}>
      <form id="section-save-as-form" onSubmit={e=>{e.preventDefault();saveSectionAs()}}>
        <Field label="Section name"><input autoFocus required maxLength={180} value={saveAsName} onChange={e=>setSaveAsName(e.target.value)}/></Field>
        <p className="sys-muted">Creates a new local section from the applied edits. The original section is retained. Use Export JSON for a portable file.</p>
        <Errors messages={saveAsError?[saveAsError]:[]}/>
      </form>
    </Modal>}
  </div>
}
/* M08 context-aware configuration installed */
/* M11 wall waypoints and infrastructure */
