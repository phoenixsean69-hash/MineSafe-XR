/** Versioned authoring data. Coordinates are X/Y/Z, +Y up, in project units. */
export type Vec3 = [number, number, number]
export type MineLevel = { id: string; name: string; elevation: number }
export type Tunnel = { id: string; name: string; levelId: string; from: Vec3; to: Vec3; width: number; height: number; profile: 'arched' | 'rectangular'; control?: Vec3; opening?: { side: -1 | 1; center: number; width: number } }
export type Shaft = { id: string; name: string; fromLevelId: string; toLevelId: string; from: Vec3; to: Vec3; diameter: number }
export type Waypoint = { id: string; name: string; levelId: string; position: Vec3; openingWidth?: number }
export type Connection = { id: string; from: string; to: string; route: 'approach' | 'primary' | 'alternate' }
export type Equipment = { id: string; name: string; levelId: string; kind: 'loader' | 'fan' | 'refuge' | 'duct' | 'lamp' | 'extinguisher' | 'pump' | 'electrical' | 'phone' | 'barricade' | 'sign'; position: Vec3; focusSize: number; axis?: 'x' | 'z'; length?: number; yaw?: number; scale?: Vec3 }
export type HazardPlacement = { id: string; name: string; levelId: string; kind: 'fire' | 'rockfall' | 'ventilation'; position: Vec3; focusSize: number }
export type SectionAction = 'acknowledge' | 'report' | 'reject' | 'refuge'
export type SectionTraining = {
  code:string; title:string; brief:string; objectives:string; instructorNotes:string;
  hazardId:string; routeLossSeconds:number; alternateSeconds:number; timeLimitSeconds:number;
  normalAirflow:number; hazardAirflow:number; hazardVisibility:number; speed:number;
  startingNode:string; refugeNode:string; blockedEdges:string[]; requiredActions:SectionAction[];
  mistakePenalty:number; instructor:string; participantIds:string[]; automatic:boolean;
}
export type MineProject = { schemaVersion: 1; id: string; name: string; version: number; units: 'scene' | 'm'; levels: MineLevel[]; tunnels: Tunnel[]; shafts: Shaft[]; waypoints: Waypoint[]; connections: Connection[]; equipment: Equipment[]; hazards: HazardPlacement[]; training?: SectionTraining }
const MAX_ITEMS = 2000
const MAX_JSON = 4_000_000
const EPS = 1e-6
function requireValue(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message) }
function obj(value: unknown): Record<string, unknown> { requireValue(value !== null && typeof value === 'object' && !Array.isArray(value), 'Expected object'); return value as Record<string, unknown> }
function str(value: unknown, label: string): string { requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= 180, 'Invalid ' + label); return value }
function num(value: unknown, label: string, min = -100000, max = 100000): number { requireValue(typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max, 'Invalid ' + label); return value }
function vector(value: unknown, label: string): Vec3 { requireValue(Array.isArray(value) && value.length === 3, 'Invalid ' + label); return value.map(v => num(v, label)) as Vec3 }
function choice<T extends string>(value: unknown, options: readonly T[], label: string): T { requireValue(typeof value === 'string' && options.includes(value as T), 'Invalid ' + label); return value as T }
function rows(value: unknown, label: string): Record<string, unknown>[] { requireValue(Array.isArray(value) && value.length <= MAX_ITEMS, 'Invalid ' + label); return value.map(obj) }
function unique<T extends {id:string}>(items: T[], label: string): T[] { requireValue(new Set(items.map(item => item.id)).size === items.length, 'Duplicate ' + label + ' ID'); return items }
function named(row: Record<string, unknown>) { return { id: str(row.id, 'ID'), name: str(row.name, 'name') } }
function distance(a: Vec3, b: Vec3) { return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]) }
function trainingText(value:unknown,label:string,max:number):string {
  requireValue(typeof value==='string' && value.length<=max,'Invalid '+label);return value
}
function trainingIds(value:unknown,label:string,max:number):string[] {
  requireValue(Array.isArray(value)&&value.length<=max,'Invalid '+label)
  const ids=value.map(v=>str(v,label));requireValue(new Set(ids).size===ids.length,'Duplicate '+label);return ids
}
export function validateSectionTraining(value:unknown):SectionTraining {
  const r=obj(value),requiredActions=trainingIds(r.requiredActions,'assessment action',4).map(v=>choice(v,['acknowledge','report','reject','refuge'] as const,'assessment action'))
  requireValue(requiredActions.includes('acknowledge')&&requiredActions.includes('refuge'),'Hazard identification and refuge arrival are required')
  requireValue(typeof r.automatic==='boolean','Invalid event mode')
  return {code:trainingText(r.code,'scenario code',180),title:trainingText(r.title,'scenario title',180),brief:trainingText(r.brief,'training brief',20000),objectives:trainingText(r.objectives,'objectives',20000),instructorNotes:trainingText(r.instructorNotes,'instructor notes',20000),hazardId:trainingText(r.hazardId,'hazard ID',180),
    routeLossSeconds:num(r.routeLossSeconds,'route loss time',1,600),alternateSeconds:num(r.alternateSeconds,'alternate time',1,900),timeLimitSeconds:num(r.timeLimitSeconds,'time limit',15,3600),normalAirflow:num(r.normalAirflow,'baseline airflow',0,20),hazardAirflow:num(r.hazardAirflow,'hazard airflow',0,20),hazardVisibility:num(r.hazardVisibility,'visibility',0,100),speed:num(r.speed,'speed',.5,4),startingNode:trainingText(r.startingNode,'start ID',180),refugeNode:trainingText(r.refugeNode,'refuge ID',180),blockedEdges:trainingIds(r.blockedEdges,'blocked route ID',300),requiredActions,mistakePenalty:num(r.mistakePenalty,'penalty',0,30),instructor:trainingText(r.instructor,'instructor',160),participantIds:trainingIds(r.participantIds,'participant ID',50),automatic:r.automatic}
}
/** Return a fresh, validated, normalized project; unknown fields are not persisted. */
export function validateMineProject(value: unknown): MineProject {
  const p = obj(value)
  requireValue(p.schemaVersion === 1, 'Unsupported mine schema')
  const version = num(p.version, 'version', 1, 1000000)
  requireValue(Number.isInteger(version), 'Version must be an integer')
  const levels = unique(rows(p.levels, 'levels').map(r => ({ ...named(r), elevation: num(r.elevation, 'elevation') })), 'level')
  requireValue(levels.length > 0, 'At least one level is required')
  const level = (id: unknown) => { const l = levels.find(l => l.id === id); requireValue(l, 'Unknown level: ' + String(id)); return l }
  const tunnels = unique(rows(p.tunnels, 'tunnels').map(r => {
    const l = level(r.levelId), from = vector(r.from, 'tunnel start'), to = vector(r.to, 'tunnel end')
    const length = distance(from,to)
    const control = r.control === undefined ? undefined : vector(r.control, 'curve control')
    if (control) requireValue(Math.abs(control[1]-from[1])<EPS && Math.abs(to[1]-from[1])<EPS, 'Curves must be horizontal')
    requireValue(!control || r.opening === undefined, 'Manual side openings on curved tunnels are not supported')
    requireValue(length >= 0.1, 'Zero-length tunnel')
    requireValue(Math.abs(from[1]-l.elevation)<EPS, 'Tunnel start does not match level elevation')
    const opening = r.opening === undefined ? undefined : (() => {
      const o = obj(r.opening), side = o.side
      requireValue(side === -1 || side === 1, 'Invalid opening side')
      const center = num(o.center, 'opening center', -length/2, length/2), width = num(o.width, 'opening width', 0.1, length)
      requireValue(Math.abs(center) + width/2 <= length/2 + EPS, 'Opening extends beyond tunnel')
      return { side: side as -1 | 1, center, width }
    })()
    return { ...named(r), levelId: l.id, from, to, width: num(r.width,'tunnel width',0.1,1000), height: num(r.height,'tunnel height',0.1,1000), profile: choice(r.profile,['arched','rectangular'] as const,'profile'), ...(control ? {control} : {}), ...(opening ? {opening} : {}) }
  }), 'tunnel')
  const shafts = unique(rows(p.shafts, 'shafts').map(r => {
    const a = level(r.fromLevelId), b = level(r.toLevelId), from = vector(r.from,'shaft start'), to = vector(r.to,'shaft end')
    requireValue(a.id !== b.id && Math.abs(from[1]-to[1])>=0.1 && Math.hypot(from[0]-to[0],from[2]-to[2])<EPS, 'Shaft must connect distinct elevations vertically')
    requireValue(Math.abs(from[1]-a.elevation)<EPS && Math.abs(to[1]-b.elevation)<EPS, 'Shaft elevations do not match levels')
    return {...named(r), fromLevelId:a.id, toLevelId:b.id, from, to, diameter:num(r.diameter,'shaft diameter',0.1,1000)}
  }), 'shaft')
  const waypoints = unique(rows(p.waypoints,'waypoints').map(r => ({...named(r),levelId:level(r.levelId).id,position:vector(r.position,'waypoint position'),...(r.openingWidth===undefined?{}:{openingWidth:num(r.openingWidth,'wall opening width',.6,6)})})), 'waypoint')
  const nodeIds = new Set(waypoints.map(n=>n.id)), pairs = new Set<string>()
  const connections = unique(rows(p.connections,'connections').map(r => {
    const from=str(r.from,'route start'),to=str(r.to,'route end')
    requireValue(from!==to && nodeIds.has(from) && nodeIds.has(to),'Invalid route endpoints')
    const key=JSON.stringify([from,to].sort()); requireValue(!pairs.has(key),'Duplicate route connection'); pairs.add(key)
    requireValue(distance(waypoints.find(n=>n.id===from)!.position,waypoints.find(n=>n.id===to)!.position)>=0.1,'Zero-length route')
    return {id:str(r.id,'connection ID'),from,to,route:choice(r.route,['approach','primary','alternate'] as const,'route type')}
  }), 'connection')
  const equipment = unique(rows(p.equipment,'equipment').map(r => {
    const kind=choice(r.kind,['loader','fan','refuge','duct','lamp','extinguisher','pump','electrical','phone','barricade','sign'] as const,'equipment kind')
    const extra=kind==='duct'?{axis:choice(r.axis,['x','z'] as const,'duct axis'),length:num(r.length,'duct length',0.1,1000)}:{}
    const transform = {...(r.yaw===undefined?{}:{yaw:num(r.yaw,'equipment yaw',-Math.PI,Math.PI)}),...(r.scale===undefined?{}:{scale:vector(r.scale,'equipment scale').map(v=>num(v,'equipment scale',.1,10)) as Vec3})}
    return {...named(r),levelId:level(r.levelId).id,kind,position:vector(r.position,'equipment position'),focusSize:num(r.focusSize,'focus size',0.1,1000),...extra,...transform}
  }), 'equipment')
  const hazards = unique(rows(p.hazards,'hazards').map(r => ({...named(r),levelId:level(r.levelId).id,kind:choice(r.kind,['fire','rockfall','ventilation'] as const,'hazard kind'),position:vector(r.position,'hazard position'),focusSize:num(r.focusSize,'focus size',0.1,1000)})), 'hazard')
  return {schemaVersion:1,...named(p),version,units:choice(p.units,['scene','m'] as const,'units'),levels,tunnels,shafts,waypoints,connections,equipment,hazards,...(p.training===undefined?{}:{training:validateSectionTraining(p.training)})}
}
export function parseMineProject(json: string): MineProject {
  requireValue(json.length <= MAX_JSON, 'Mine project exceeds size limit')
  return validateMineProject(JSON.parse(json))
}
export function serializeMineProject(project: MineProject): string { const json=JSON.stringify(validateMineProject(project),null,2); requireValue(json.length<=MAX_JSON,'Mine project exceeds size limit'); return json+'\n' }
export function snapshotMine(project: MineProject): MineProject { return validateMineProject(project) }
export function reviseMine(project: MineProject, edit: (draft: MineProject)=>void): MineProject {
  const draft=snapshotMine(project); edit(draft)
  requireValue(draft.id===project.id && draft.schemaVersion===project.schemaVersion,'Revision cannot change project identity or schema')
  draft.version=project.version+1; return validateMineProject(draft)
}
/** Graph reachability only; not proof that the geometry is walkable or safe. */
export function reachableWaypoints(project: MineProject, start: string, closed: readonly string[]=[]): Set<string> {
  const graph=validateMineProject(project)
  requireValue(graph.waypoints.some(n=>n.id===start),'Unknown starting waypoint')
  const blocked=new Set(closed), seen=new Set([start]), queue=[start]
  for(let i=0;i<queue.length;i++) for(const e of graph.connections) {
    if(blocked.has(e.id)) continue
    const next=e.from===queue[i]?e.to:e.to===queue[i]?e.from:undefined
    if(next && !seen.has(next)){seen.add(next);queue.push(next)}
  }
  return seen
}
/* M08 context-aware configuration installed */
/* M11 wall waypoints and infrastructure */
