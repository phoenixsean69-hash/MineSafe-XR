import type { Connection, Equipment, HazardPlacement, MineProject, Vec3, Waypoint } from './project'
import { mineFootprints, pointOnJoinedFloor, routeOnJoinedFloors, wallWaypointAnchor } from './compiler'
export type PlaceKind = Equipment['kind'] | HazardPlacement['kind'] | 'waypoint' | 'connection'
export type PointKind = Exclude<PlaceKind,'connection'>
export type SceneObject = {category:'equipment';value:Equipment} | {category:'node';value:Waypoint} | {category:'hazard';value:HazardPlacement} | {category:'edge';value:Connection}
export const PLACE_OPTIONS: readonly {kind:PlaceKind;label:string;group:string}[] = [
  {kind:'loader',label:'LHD loader',group:'Equipment'}, {kind:'fan',label:'Ventilation fan',group:'Equipment'}, {kind:'refuge',label:'Refuge chamber',group:'Equipment'}, {kind:'duct',label:'Ventilation duct',group:'Equipment'}, {kind:'lamp',label:'Mine lamp',group:'Lighting'}, {kind:'extinguisher',label:'Fire extinguisher',group:'Equipment'}, {kind:'pump',label:'Dewatering pump',group:'Equipment'}, {kind:'electrical',label:'Electrical cabinet',group:'Equipment'}, {kind:'phone',label:'Emergency telephone',group:'Equipment'}, {kind:'barricade',label:'Safety barricade',group:'Equipment'}, {kind:'sign',label:'Refuge route sign',group:'Equipment'}, {kind:'waypoint',label:'Waypoint / wall opening',group:'Navigation'}, {kind:'connection',label:'Route connection',group:'Navigation'}, {kind:'fire',label:'Fire placement',group:'Hazards'}, {kind:'rockfall',label:'Fall of ground',group:'Hazards'}, {kind:'ventilation',label:'Ventilation loss',group:'Hazards'},
]
const labelFor=(kind:PlaceKind)=>PLACE_OPTIONS.find(o=>o.kind===kind)?.label??kind
export function numberText(n:number):string {return String(Number(n.toFixed(3)))}
export function readNumber(text:string,original?:number):number {
  if(!text.trim())throw Error('Enter a number in every coordinate and dimension field.')
  if(original!==undefined && text===numberText(original))return original
  const n=Number(text);if(!Number.isFinite(n))throw Error('Enter finite numbers.');return n
}
export function findObject(p:MineProject,id:string|null|undefined):SceneObject|undefined {
  if(!id)return undefined
  const at=id.indexOf(':'),category=id.slice(0,at),key=id.slice(at+1)
  if(category==='equipment'){const value=p.equipment.find(e=>e.id===key);if(value)return {category,value}}
  if(category==='node'){const value=p.waypoints.find(e=>e.id===key);if(value)return {category,value}}
  if(category==='hazard'){const value=p.hazards.find(e=>e.id===key);if(value)return {category,value}}
  if(category==='edge'){const value=p.connections.find(e=>e.id===key);if(value)return {category,value}}
  return undefined
}
const xy=(p:Vec3):[number,number]=>[p[0],p[2]]
function checkPoint(p:MineProject,position:Vec3,levelId:string,waypoint=false) {
  const level=p.levels.find(l=>l.id===levelId)
  if(!level||!position.every(Number.isFinite))throw Error('Invalid object coordinates or level.')
  const matches=mineFootprints(p).filter(f=>pointOnJoinedFloor([f],xy(position)))
  if(!matches.length)throw Error('Place the object inside a tunnel floor.')
  const h=Math.max(...matches.map(f=>f.height))
  if(waypoint?Math.abs(position[1]-level.elevation)>1e-6:position[1]<level.elevation-1e-6||position[1]>level.elevation+h+1e-6)throw Error('Object elevation must be inside the tunnel; waypoints must be on the floor.')
}
function checkRoute(p:MineProject,e:Connection) {
  const a=p.waypoints.find(n=>n.id===e.from),b=p.waypoints.find(n=>n.id===e.to)
  if(!a||!b||a.id===b.id||a.levelId!==b.levelId||Math.hypot(a.position[0]-b.position[0],a.position[2]-b.position[2])<.1)throw Error('Choose two distinct waypoints on the same level.')
  if(p.connections.some(v=>v.id!==e.id&&((v.from===e.from&&v.to===e.to)||(v.to===e.from&&v.from===e.to))))throw Error('These waypoints are already connected.')
  if(!routeOnJoinedFloors(mineFootprints(p),xy(a.position),xy(b.position)))throw Error('Route leaves the tunnel floor. Add intermediate waypoints around bends.')
}
export function addPointObject(p:MineProject,kind:PointKind,id:string,point:[number,number]):string {
  const level=p.levels[0], anchor=kind==='waypoint'?wallWaypointAnchor(p,point):undefined
  if(anchor)point=anchor
  const matches=mineFootprints(p).filter(f=>pointOnJoinedFloor([f],point))
  if(!matches.length)throw Error('Click inside a tunnel floor to place the object.')
  const h=Math.max(...matches.map(f=>f.height)),name=labelFor(kind)
  const at=(offset:number):Vec3=>[point[0],level.elevation+Math.min(offset,h),point[1]]
  if(kind==='waypoint'){
    if(p.waypoints.length>=512)throw Error('Maximum 512 waypoints.')
    p.waypoints.push({id,name:(anchor?'Opening ':'Waypoint ')+(p.waypoints.length+1),levelId:level.id,position:at(0),...(anchor?{openingWidth:1.5}:{})});return 'node:'+id
  }
  if(kind==='fire'||kind==='rockfall'||kind==='ventilation'){
    if(p.hazards.length>=32)throw Error('Maximum 32 hazard placements.')
    p.hazards.push({id,name,kind,levelId:level.id,position:at(.5),focusSize:3});return 'hazard:'+id
  }
  if(p.equipment.length>=64)throw Error('Maximum 64 equipment and lighting objects.')
  const offset=kind==='lamp'?h-.25:kind==='duct'?h-.65:kind==='refuge'?1.12:kind==='fan'?1.2:0
  const e:Equipment={id,name,kind,levelId:level.id,position:at(Math.max(0,offset)),focusSize:kind==='loader'?4:kind==='refuge'?3:kind==='lamp'||kind==='extinguisher'?1:kind==='barricade'?2:2}
  if(kind==='duct'){e.axis='x';e.length=2;e.focusSize=2}
  p.equipment.push(e);return 'equipment:'+id
}
export function addConnection(p:MineProject,id:string,from:string,to:string,route:Connection['route']='primary'):string {
  if(p.connections.length>=1024)throw Error('Maximum 1024 route connections.')
  const e:Connection={id,from,to,route};checkRoute(p,e);p.connections.push(e);return 'edge:'+id
}
export function updateObject(p:MineProject,obj:SceneObject):void {
  const {category,value}=obj
  if(category==='edge'){
    checkRoute(p,value);const i=p.connections.findIndex(e=>e.id===value.id);if(i<0)throw Error('Route not found.');p.connections[i]=value;return
  }
  if(!value.name.trim())throw Error('Enter an object name.')
  if(category==='node'){
    const old=p.waypoints.find(n=>n.id===value.id)
    if(!old)throw Error('Waypoint not found.')
    const moved=old===value||value.position.some((v,i)=>Math.abs(v-old.position[i])>1e-6)
    if(moved||value.openingWidth!==old.openingWidth){
      const width=value.openingWidth??1.5,anchor=wallWaypointAnchor(p,xy(value.position),width)
      if(anchor){value.position=[anchor[0],value.position[1],anchor[1]];value.openingWidth=width}
      else if(moved)delete value.openingWidth
      else if(value.openingWidth!==undefined)throw Error('Move this opening onto a valid wall before resizing it.')
    }
  }
  checkPoint(p,value.position,value.levelId,category==='node')
  if(category==='equipment'){
    if(value.kind==='duct'&&(!Number.isFinite(value.length)||value.length!<.1||value.length!>160))throw Error('Duct length must be between 0.1 and 160 units.')
    const i=p.equipment.findIndex(e=>e.id===value.id);if(i<0)throw Error('Equipment not found.');p.equipment[i]=value
  }else if(category==='hazard'){
    const i=p.hazards.findIndex(e=>e.id===value.id);if(i<0)throw Error('Hazard not found.');p.hazards[i]=value
  }else{
    const i=p.waypoints.findIndex(e=>e.id===value.id);if(i<0)throw Error('Waypoint not found.');p.waypoints[i]=value
    for(const edge of p.connections.filter(e=>e.from===value.id||e.to===value.id))checkRoute(p,edge)
  }
}
export function removeObject(p:MineProject,id:string,cascade=false):void {
  const obj=findObject(p,id);if(!obj)throw Error('Object not found.')
  if(obj.category==='equipment')p.equipment=p.equipment.filter(e=>e.id!==obj.value.id)
  else if(obj.category==='hazard')p.hazards=p.hazards.filter(e=>e.id!==obj.value.id)
  else if(obj.category==='edge')p.connections=p.connections.filter(e=>e.id!==obj.value.id)
  else {
    const linked=p.connections.filter(e=>e.from===obj.value.id||e.to===obj.value.id)
    if(linked.length&&!cascade)throw Error('Waypoint has route connections; confirm their removal first.')
    p.connections=p.connections.filter(e=>e.from!==obj.value.id&&e.to!==obj.value.id)
    p.waypoints=p.waypoints.filter(e=>e.id!==obj.value.id)
  }
}
/* M11 wall waypoints and infrastructure */
