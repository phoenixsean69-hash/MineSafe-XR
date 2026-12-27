import { Canvas } from '@react-three/fiber'
import { Html, Line, OrbitControls, OrthographicCamera } from '@react-three/drei'
import { Suspense } from 'react'
import * as THREE from 'three'
import type { CameraMode, ViewStyle } from '../types'
import { VentDuct, Lamp } from '../components/world/environment'
import { Loader, Refuge } from '../components/world/entities'
import { VentilationHazard } from '../components/world/hazards'
import { useMineCamera } from '../components/world/useMineCamera'
import { isAxisView, isOrtho, type MineView } from '../components/world/viewMath'
import type { Vec3 } from './project'
import type { CompiledMine } from './compiler'
import { JoinedMine, type WallMode } from './JoinedMine'
import { SelectionEdges, SELECTION_ORANGE } from '../components/world/SelectionEdges'
import { TunnelSelection } from './TunnelSelection'
import { selectionClick } from './selectionMath'

type Props = { mine: CompiledMine; wallMode?: WallMode; view: MineView; quality: 'performance'|'detail'; cameraMode: CameraMode; frameRequest: number; viewStyle: ViewStyle; showGrid: boolean; showRoutes: boolean; showLabels: boolean; selectedRouteId?: string; selectedObjectId?: string; onObjectSelect?: (id:string|null)=>void; routeFocus?: {center:Vec3;length:number} }
const target:Vec3=[0,0.9,1]
const initialCamera = {position:[-11,11.2,14.6] as Vec3,fov:47,far:5000}
function MineGeometry({mine,wallMode,view,quality,cameraMode,frameRequest,viewStyle,showGrid,showRoutes,showLabels,selectedRouteId,selectedObjectId,onObjectSelect,routeFocus}:Props){
  const {controls,model,overviewFog}=useMineCamera(target,frameRequest,routeFocus,view)
  const wireframe=viewStyle==='wireframe'
  return <>
    {isOrtho(view)&&<OrthographicCamera makeDefault near={.1} far={5000} position={[0,25,15]}/>}
    <color attach="background" args={['#0b0d0e']}/>
    <fog ref={overviewFog} attach="fog" args={['#0b0d0e',20,48]}/>
    <ambientLight intensity={1.05}/><hemisphereLight args={['#becbd4','#3b3530',.55]}/><directionalLight position={[4,9,6]} intensity={viewStyle==='rendered'?2.1:1.65} castShadow={quality==='detail'}/>
    <group ref={model}>
      <JoinedMine mine={mine} viewStyle={viewStyle} wallMode={wallMode} selectedTunnelId={selectedObjectId?.startsWith('tunnel:')?selectedObjectId.slice(7):undefined} onPick={onObjectSelect?id=>onObjectSelect('tunnel:'+id):undefined}/>
      {selectedObjectId?.startsWith('tunnel:') && <TunnelSelection mine={mine} id={selectedObjectId.slice(7)}/>}
      {mine.project.equipment.map(e=><SelectionEdges key={e.id} active={selectedObjectId==='equipment:'+e.id} revision={viewStyle+":"+mine.project.version} onPick={onObjectSelect?()=>onObjectSelect('equipment:'+e.id):undefined}>
        {e.kind==='loader'&&<Loader position={e.position} viewStyle={viewStyle}/>}
        {e.kind==='refuge'&&<Refuge position={e.position} viewStyle={viewStyle} label="REFUGE"/>}
        {e.kind==='lamp'&&<Lamp position={e.position}/>}
        {e.kind==='duct'&&<VentDuct start={e.position} length={e.length!} axis={e.axis}/>}
        {e.kind==='fan'&&<group position={[e.position[0],e.position[1]-1.2,e.position[2]+4.8]}><VentilationHazard active={false} labels={false} animate={false}/></group>}
      </SelectionEdges>)}
      {mine.project.waypoints.map(n=><SelectionEdges key={n.id} active={selectedObjectId==='node:'+n.id} revision={viewStyle+":"+mine.project.version} onPick={onObjectSelect?()=>onObjectSelect('node:'+n.id):undefined}><group position={n.position}>
        <mesh position={[0,.15,0]}><cylinderGeometry args={[.13,.13,.12,12]}/><meshBasicMaterial color="#8db9dc" wireframe={wireframe}/></mesh>
        {showLabels&&<Html position={[0,.5,0]} center><span className="sys-world-label">{n.name}</span></Html>}
      </group></SelectionEdges>)}
      {mine.routes.filter(e=>showRoutes||e.id===selectedRouteId).map(e=><Line key={e.id} points={[e.from,e.to].map(p=>[p[0],p[1]+.27,p[2]] as Vec3)} color={e.id===selectedRouteId?SELECTION_ORANGE:e.route==='alternate'?'#8db9dc':'#d4b75f'} lineWidth={e.id===selectedRouteId?5:2} onClick={onObjectSelect?event=>{if(!selectionClick(event.button,event.delta))return;event.stopPropagation();onObjectSelect('edge:'+e.id)}:undefined}/>)}
      {mine.project.hazards.map(h=><SelectionEdges key={h.id} active={selectedObjectId==='hazard:'+h.id} revision={viewStyle+":"+mine.project.version} onPick={onObjectSelect?()=>onObjectSelect('hazard:'+h.id):undefined}><group position={h.position}>
        <mesh><octahedronGeometry args={[.23]}/><meshBasicMaterial color="#e69537" wireframe/></mesh>
        {showLabels&&<Html position={[0,.55,0]} center><span className="sys-world-label">{h.name} (placement)</span></Html>}
      </group></SelectionEdges>)}
    </group>
    {showGrid&&<gridHelper args={[mine.grid.size,mine.grid.divisions,'#637787','#44545f']} position={mine.grid.center}><lineBasicMaterial vertexColors fog={false} toneMapped={false} depthWrite={false}/></gridHelper>}
    <OrbitControls ref={controls} makeDefault enableRotate={view !== 'firstPerson'} mouseButtons={{LEFT:cameraMode==='zoom'?THREE.MOUSE.DOLLY:cameraMode==='pan'||isAxisView(view)?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.ROTATE,RIGHT:THREE.MOUSE.PAN}} minDistance={6.5} maxDistance={3000} maxPolarAngle={Math.PI-.001}/>
  </>
}
export function CompiledMineScene(props:Props){return <div className="mine-scene"><Canvas onPointerMissed={event=>{if(event.button===0)props.onObjectSelect?.(null)}} camera={initialCamera} shadows={props.quality==='detail'} dpr={props.quality==='performance'?1:[1,1.5]} gl={{antialias:true}} fallback={<div className="scene-loading">The 3D preview requires WebGL.</div>}><Suspense fallback={null}><MineGeometry {...props}/></Suspense></Canvas></div>}
