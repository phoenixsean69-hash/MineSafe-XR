// M09C equipment detail
import { EquipmentFinish } from '../components/world/EquipmentMaterials'
import { Canvas, useThree } from '@react-three/fiber'
import { Html, Line, OrbitControls, OrthographicCamera } from '@react-three/drei'
import { Suspense, useRef, useMemo } from 'react'
import * as THREE from 'three'
import type { CameraMode, ViewStyle, DrillPhase, ScenarioKind } from '../types'
import { VentDuct, Lamp } from '../components/world/environment'
import { Loader, Refuge, Worker } from '../components/world/entities'
import { Infrastructure } from '../components/world/Infrastructure'
import { VentilationHazard, FireHazard, RockfallHazard } from '../components/world/hazards'
import { useMineCamera } from '../components/world/useMineCamera'
import { isAxisView, isOrtho, type MineView } from '../components/world/viewMath'
import type { Vec3 } from './project'
import { joinGeometry, type CompiledMine } from './compiler'
import { SceneGizmo, type GizmoConfig } from './SceneGizmo'
import type { TransformTarget } from './sceneTransforms'
import { JoinedMine, type WallMode } from './JoinedMine'
import { SelectionEdges, SELECTION_ORANGE } from '../components/world/SelectionEdges'
import { TunnelSelection } from './TunnelSelection'
import { selectionClick } from './selectionMath'

type ReplayOverlay = { position:Vec3; trail:Vec3[]; playerLabel?:string; phase:DrillPhase; hazard:ScenarioKind; selectedHazardId?:string; routes:{id:string;blocked:boolean;alternate:boolean}[] }
type Props = { mine: CompiledMine; replay?:ReplayOverlay; liveWaypoints?:readonly {id:string;name:string;position:Vec3;blocked:boolean}[]; onWaypoint?:(id:string)=>void; wallMode?: WallMode; view: MineView; quality: 'performance'|'detail'; cameraMode: CameraMode; frameRequest: number; viewStyle: ViewStyle; showGrid: boolean; showRoutes: boolean; showLabels: boolean; selectedRouteId?: string; selectedObjectId?: string; onObjectSelect?: (id:string|null)=>void; routeFocus?: {center:Vec3;length:number}; gizmo?: GizmoConfig }
const target:Vec3=[0,0.9,1]
const initialCamera = {position:[-11,11.2,14.6] as Vec3,fov:47,far:5000}
function MineGeometry({mine,wallMode,view,quality,cameraMode,frameRequest,viewStyle,showGrid,showRoutes,showLabels,selectedRouteId,selectedObjectId,onObjectSelect,routeFocus,gizmo,replay,liveWaypoints,onWaypoint}:Props){
  const {controls,model}=useMineCamera(target,frameRequest,routeFocus,view,true)
  const wireframe=viewStyle==='wireframe'
  const incidentActive=!!replay&&replay.phase!=='idle'
  const replayHazard=replay?mine.project.hazards.find(h=>replay.selectedHazardId?h.id===replay.selectedHazardId:h.kind===replay.hazard):undefined
  const alternateVisible=replay?.phase==='reroute'||replay?.phase==='complete'
  const routeState=new Map<string,ReplayOverlay['routes'][number]>(replay?.routes.map(r=>[r.id,r])??[])
  // M07B stable transform release
  const camera=useThree(state=>state.camera)
  const pose=useRef<{camera:THREE.PerspectiveCamera|THREE.OrthographicCamera;position:THREE.Vector3;quaternion:THREE.Quaternion;target:THREE.Vector3;zoom:number}|null>(null)
  const stableGizmo=gizmo?{...gizmo,onBusy:(busy:boolean)=>{
    const orbit=controls.current
    if(busy){
      if(orbit&&(camera instanceof THREE.PerspectiveCamera||camera instanceof THREE.OrthographicCamera))pose.current={camera,position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:orbit.target.clone(),zoom:camera.zoom}
    }else{
      const saved=pose.current;pose.current=null
      if(saved&&saved.camera===camera&&orbit){camera.position.copy(saved.position);camera.quaternion.copy(saved.quaternion);saved.camera.zoom=saved.zoom;orbit.target.copy(saved.target);saved.camera.updateProjectionMatrix();camera.updateMatrixWorld(true);orbit.update()}
    }
    gizmo.onBusy(busy)
  }}:undefined
  const activeGizmo=(id:string)=>stableGizmo?.target.id===id?stableGizmo:undefined
  const tunnelGizmo=stableGizmo?.target.kind==='tunnel'?stableGizmo:undefined
  return <>
    {isOrtho(view)&&<OrthographicCamera makeDefault near={.1} far={5000} position={[0,25,15]}/>}
    <color attach="background" args={['#0b0d0e']}/>
    <ambientLight intensity={1.05}/><hemisphereLight args={['#becbd4','#3b3530',.55]}/><directionalLight position={[4,9,6]} intensity={viewStyle==='rendered'?2.1:1.65} castShadow={quality==='detail'}/>
    <EquipmentFinish viewStyle={viewStyle} detail={quality==='detail'}><group ref={model}>
      <JoinedMine mine={mine} viewStyle={viewStyle} wallMode={wallMode} quality={quality} selectedTunnelId={selectedObjectId?.startsWith('tunnel:')?selectedObjectId.slice(7):undefined} onPick={onObjectSelect?id=>onObjectSelect('tunnel:'+id):undefined}/>
      {selectedObjectId?.startsWith('tunnel:') && <TunnelSelection mine={mine} id={selectedObjectId.slice(7)}/>}
      {tunnelGizmo&&<TunnelGhost key={tunnelGizmo.target.id} mine={mine} config={tunnelGizmo}/>}
      {mine.project.equipment.map(e=><SceneGizmo key={'equipment:'+e.id} target={{id:'equipment:'+e.id,kind:'equipment',position:e.position,yaw:e.yaw??0,scale:e.scale??[1,1,1],length:e.focusSize}} config={activeGizmo('equipment:'+e.id)}><SelectionEdges key={e.id} active={selectedObjectId==='equipment:'+e.id} revision={viewStyle+':'+e.kind+':'+(e.length??'')+':'+(e.axis??'')} onPick={onObjectSelect?()=>onObjectSelect('equipment:'+e.id):undefined}>
        {e.kind==='loader'&&<Loader position={[0,0,0]} viewStyle={viewStyle}/>}
        {e.kind==='refuge'&&<Refuge position={[0,0,0]} viewStyle={viewStyle} label={replay?"REFUGE 2":"REFUGE"}/>}
        {e.kind==='lamp'&&<Lamp position={[0,0,0]}/>}
        {e.kind==='duct'&&<VentDuct start={[0,0,0]} length={e.length!} axis={e.axis}/>}
        {e.kind==='fan'&&<group position={[0,-1.2,4.8]}><VentilationHazard active={incidentActive&&!replay?.selectedHazardId&&replay?.hazard==='ventilation'} labels={!!replay&&showLabels} animate={false}/></group>}
        {e.kind!=='loader'&&e.kind!=='refuge'&&e.kind!=='lamp'&&e.kind!=='duct'&&e.kind!=='fan'&&<Infrastructure kind={e.kind}/>}
        </SelectionEdges></SceneGizmo>)}
      {!replay&&mine.project.waypoints.map(n=><SceneGizmo key={'node:'+n.id} target={{id:'node:'+n.id,kind:'point',position:n.position,yaw:0,scale:[1,1,1],length:1}} config={activeGizmo('node:'+n.id)} flat><SelectionEdges key={n.id} active={selectedObjectId==='node:'+n.id} revision={viewStyle} onPick={onObjectSelect?()=>onObjectSelect('node:'+n.id):undefined}>
        <mesh position={[0,.15,0]}><cylinderGeometry args={[.13,.13,.12,16]}/><meshBasicMaterial color={n.openingWidth===undefined?"#8db9dc":"#b8ac86"} wireframe={wireframe}/></mesh>
        {showLabels&&<Html position={[0,.5,0]} center><span className="sys-world-label">{n.name}</span></Html>}
      </SelectionEdges></SceneGizmo>)}
      {mine.routes.filter(e=>(showRoutes||e.id===selectedRouteId)&&(!replay||e.route!=='alternate'||alternateVisible||e.id===selectedRouteId)).map(e=><Line key={e.id} points={[e.from,e.to].map(p=>[p[0],p[1]+.27,p[2]] as Vec3)} color={e.id===selectedRouteId?SELECTION_ORANGE:routeState.get(e.id)?.blocked?'#bc5b4a':e.route==='alternate'?(replay?'#62c99c':'#8db9dc'):'#d4b75f'} dashed={!!routeState.get(e.id)?.blocked} dashScale={.7} lineWidth={e.id===selectedRouteId?5:2} onClick={onObjectSelect?event=>{if(!selectionClick(event.button,event.delta))return;event.stopPropagation();onObjectSelect('edge:'+e.id)}:undefined}/>)}
      {!replay&&mine.project.hazards.map(h=><SceneGizmo key={'hazard:'+h.id} target={{id:'hazard:'+h.id,kind:'point',position:h.position,yaw:0,scale:[1,1,1],length:1}} config={activeGizmo('hazard:'+h.id)}><SelectionEdges key={h.id} active={selectedObjectId==='hazard:'+h.id} revision={viewStyle} onPick={onObjectSelect?()=>onObjectSelect('hazard:'+h.id):undefined}>
        <mesh><octahedronGeometry args={[.23]}/><meshBasicMaterial color="#e69537" wireframe/></mesh>
        {showLabels&&<Html position={[0,.55,0]} center><span className="sys-world-label">{h.name} (placement)</span></Html>}
      </SelectionEdges></SceneGizmo>)}
      {replay&&<>
        <Worker position={replay.position} viewStyle={viewStyle}/>
        {liveWaypoints?.map(n=><group key={'live:'+n.id} position={n.position}>
          <mesh position={[0,.18,0]} onClick={event=>{if(!selectionClick(event.button,event.delta))return;event.stopPropagation();onWaypoint?.(n.id)}}><cylinderGeometry args={[.28,.28,.18,16]}/><meshBasicMaterial color={n.blocked?'#bc5b4a':'#8db9dc'}/></mesh>
          {showLabels&&<Html position={[0,.65,0]} center><span className="sys-world-label" style={{pointerEvents:'none'}}>{n.name}</span></Html>}
        </group>)}
        {incidentActive&&replay.selectedHazardId&&replayHazard&&<group position={replayHazard.position}>
          <mesh position={[0,.4,0]}><octahedronGeometry args={[.4]}/><meshBasicMaterial color="#e69537" wireframe/></mesh>
          {showLabels&&<Html position={[0,1,0]} center><span className="sys-world-label">{replayHazard.name} · Active hazard</span></Html>}
        </group>}
        {showLabels&&replay.playerLabel&&<Html position={[replay.position[0],replay.position[1]+2.2,replay.position[2]]} center><span className="sys-world-label">{replay.playerLabel}</span></Html>}
        {showRoutes&&replay.trail.length>1&&<Line points={replay.trail.map(p=>[p[0],p[1]+.30,p[2]] as Vec3)} color="#79b8e8" lineWidth={3}/>}
        {incidentActive&&!replay.selectedHazardId&&replayHazard?.kind==='fire'&&<group position={[replayHazard.position[0]-2.7,replayHazard.position[1]-1.2,replayHazard.position[2]-4]}><FireHazard active labels={showLabels} animate={false}/></group>}
        {incidentActive&&!replay.selectedHazardId&&replayHazard?.kind==='rockfall'&&<group position={[replayHazard.position[0]-2.2,replayHazard.position[1]-.9,replayHazard.position[2]-4]}><RockfallHazard active labels={showLabels}/></group>}
      </>}
    </group></EquipmentFinish>
    {showGrid&&<gridHelper args={[mine.grid.size,mine.grid.divisions,'#637787','#44545f']} position={mine.grid.center}><lineBasicMaterial vertexColors fog={false} toneMapped={false} depthWrite={false}/></gridHelper>}
    <OrbitControls ref={controls} makeDefault enableDamping={!gizmo} enableRotate={view !== 'firstPerson'} mouseButtons={{LEFT:cameraMode==='zoom'?THREE.MOUSE.DOLLY:cameraMode==='pan'||isAxisView(view)?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.PAN}} minDistance={.15} maxDistance={Infinity} minZoom={1e-9} maxZoom={1e6} maxPolarAngle={Math.PI-.001}/>
  </>
}
function TunnelGhost({mine,config}:{mine:CompiledMine;config:GizmoConfig}){
  const target:TransformTarget=config.target
  const lines=useMemo(()=>{const t=mine.project.tunnels.find(t=>t.id===target.id.slice(7));if(!t)return []
    const b=joinGeometry({...mine.project,tunnels:[t]}).boundary,p=target.position
    return b.flatMap(e=>{const a:Vec3=[e.a[0]-p[0],.08,e.a[1]-p[2]],c:Vec3=[e.b[0]-p[0],.08,e.b[1]-p[2]],top=(v:Vec3):Vec3=>[v[0],t.height,v[2]];return [[a,c],[top(a),top(c)]] as [Vec3,Vec3][]})
  },[mine.project.tunnels,mine.project.levels,target.id,target.position[0],target.position[1],target.position[2]])
  return <SceneGizmo target={target} config={config} ghost flat>{lines.map((points,i)=><Line key={i} points={points} color="#8db9dc" lineWidth={2} depthTest={false} depthWrite={false} raycast={()=>{}}/>)}</SceneGizmo>
}
export function CompiledMineScene(props:Props){
  const busy=useRef(false),lastEnd=useRef(-1000)
  const pick=props.onObjectSelect?(id:string|null)=>{if(!busy.current&&performance.now()-lastEnd.current>180)props.onObjectSelect?.(id)}:undefined
  const gizmo=props.gizmo?{...props.gizmo,onBusy:(value:boolean)=>{busy.current=value;if(!value)lastEnd.current=performance.now();props.gizmo?.onBusy(value)}}:undefined
  return <div className="mine-scene"><Canvas onPointerMissed={event=>{if(event.button===0)pick?.(null)}} camera={initialCamera} shadows={props.quality==='detail'} dpr={props.quality==='performance'?1:[1,1.5]} gl={{antialias:true}} fallback={<div className="scene-loading">The 3D preview requires WebGL.</div>}><Suspense fallback={null}><MineGeometry {...props} onObjectSelect={pick} gizmo={gizmo}/></Suspense></Canvas></div>
}
/* M11 wall waypoints and infrastructure */
