import { Environment, Html, Lightformer, Line, OrbitControls, OrthographicCamera, Text } from '@react-three/drei'
import * as THREE from 'three'
import type { MineSceneProps } from './sceneTypes'
import { LABEL_FONT } from './labelFont'
import { Rock, TunnelSection, VentDuct, Lamp } from './environment'
import { Worker, Loader, Refuge } from './entities'
import { FireHazard, RockfallHazard, VentilationHazard } from './hazards'
import { ROUTE_PRIMARY, ROUTE_SAFE, RouteMarkers } from './routes'
import { TUNNELS } from './layout'
import { useMineCamera } from './useMineCamera'
import { isAxisView, isOrtho } from './viewMath'
import { FirstPerson } from './FirstPerson'
import { SelectionEdges, SELECTION_ORANGE } from './SelectionEdges'
import { selectionClick } from '../../mine/selectionMath'

export function MineWorld({
  phase,
  scenario,
  viewStyle = 'solid',
  showRoutes = true,
  showLabels = true,
  cameraMode = 'orbit',
  playerPosition = [-6.3, 0, 4],
  playerLabel,
  trail = [],
  waypoints = [],
  onWaypoint,
  cameraTarget = [0, 0.9, 1],
  routeSegments,
  selectedRouteId,
  selectedObjectId,
  onObjectSelect,
  routeFocus,
  frameRequest,
  showGrid = false,
  view = 'perspective',
  quality = 'detail',
  animateHazards = true,
}: MineSceneProps) {
  const incidentActive = phase !== 'idle'
  const routeBlocked = phase === 'blocked' || phase === 'reroute' || phase === 'complete'
  const safeRouteVisible = phase === 'reroute' || phase === 'complete'
  const rendered = viewStyle === 'rendered'
  const selectedSegment = routeSegments?.find(segment => segment.id === selectedRouteId)
  const { controls, model, overviewFog, managedCamera } = useMineCamera(cameraTarget, frameRequest, routeFocus, view)

  return (
    <>
      {isOrtho(view) && <OrthographicCamera makeDefault near={0.1} far={250} position={[0,25,15]} />}
      {view === 'firstPerson' && <FirstPerson position={playerPosition} />}
      <color attach="background" args={[rendered ? '#080a0b' : '#0b0d0e']} />
      <fog ref={overviewFog} attach="fog" args={[rendered ? '#080a0b' : '#0b0d0e', 20, 48]} />
      <ambientLight intensity={rendered ? 0.85 : 1.05} />
      <directionalLight position={[4, 9, 6]} intensity={rendered ? 2.1 : 1.65} castShadow={quality === 'detail'} />
      <hemisphereLight args={['#becbd4', '#3b3530', 0.55]} />

      <group ref={model}>
      {TUNNELS.map(({ id, ...tunnel }) => <SelectionEdges key={id} active={selectedObjectId==='tunnel:'+id} onPick={onObjectSelect?()=>onObjectSelect('tunnel:'+id):undefined} revision={viewStyle+view}><TunnelSection {...tunnel} viewStyle={viewStyle} immersive={view === 'firstPerson'} /></SelectionEdges>)}

      <SelectionEdges active={selectedObjectId==='equipment:duct-main'} onPick={onObjectSelect?()=>onObjectSelect('equipment:duct-main'):undefined} revision={viewStyle}><VentDuct start={[-1.3, 2.55, 3.45]} length={9.8} axis="x" /></SelectionEdges>
      <SelectionEdges active={selectedObjectId==='equipment:duct-crosscut'} onPick={onObjectSelect?()=>onObjectSelect('equipment:duct-crosscut'):undefined} revision={viewStyle}><VentDuct start={[0.65, 2.52, -1]} length={5.6} axis="z" /></SelectionEdges>

      {[-6, -3.5, -1, 1.5, 4].map((x,i) => <SelectionEdges key={x} active={selectedObjectId==='equipment:lamp-main-'+i} onPick={onObjectSelect?()=>onObjectSelect('equipment:lamp-main-'+i):undefined}><Lamp position={[x, 2.82, 3.55]} /></SelectionEdges>)}
      {[-3.5, -1.2, 1.0].map((z,i) => <SelectionEdges key={`z-${z}`} active={selectedObjectId==='equipment:lamp-cross-'+i} onPick={onObjectSelect?()=>onObjectSelect('equipment:lamp-cross-'+i):undefined}><Lamp position={[0.55, 2.82, z]} /></SelectionEdges>)}

      <mesh position={[-0.1, 2.72, 3.72]}>
        <boxGeometry args={[11.5, 0.05, 0.06]} />
        <meshStandardMaterial color="#3b464e" metalness={0.45} roughness={0.5} />
      </mesh>

      {view !== 'firstPerson' && <SelectionEdges active={selectedObjectId==='trainee'} onPick={onObjectSelect?()=>onObjectSelect('trainee'):undefined} revision={viewStyle}><Worker position={playerPosition} viewStyle={viewStyle} /></SelectionEdges>}
      {view !== 'firstPerson' && playerLabel && showLabels && <Html position={[playerPosition[0], 2.2, playerPosition[2]]} center><span className="sys-world-label">{playerLabel}</span></Html>}
      {trail.length > 1 && <Line points={trail.map(p => [p[0], p[1] + 0.3, p[2]])} color="#79b8e8" lineWidth={3} />}
      {waypoints.map(point => <group key={point.id} position={point.position}>
        <mesh position={[0, 0.16, 0]} onClick={event => { event.stopPropagation(); onWaypoint?.(point.id) }}>
          <cylinderGeometry args={[0.28, 0.28, 0.1, 16]} />
          <meshStandardMaterial color={point.blocked ? '#d66b54' : '#78bada'} emissive={point.blocked ? '#8d392a' : '#1c526e'} emissiveIntensity={0.5} />
        </mesh>
        {showLabels && <Html position={[0, 0.65, 0]} center><button className={'sys-world-waypoint ' + (point.blocked ? 'blocked' : '')}
          onClick={event => { event.stopPropagation(); onWaypoint?.(point.id) }}>{point.name}</button></Html>}
      </group>)}
      <SelectionEdges active={selectedObjectId==='equipment:loader'} onPick={onObjectSelect?()=>onObjectSelect('equipment:loader'):undefined} revision={viewStyle}><Loader position={[2.7, 0, 4]} viewStyle={viewStyle} /></SelectionEdges>
      <SelectionEdges active={selectedObjectId==='equipment:refuge'} onPick={onObjectSelect?()=>onObjectSelect('equipment:refuge'):undefined} revision={viewStyle}><Refuge position={[5.4, 1.12, -5]} viewStyle={viewStyle} /></SelectionEdges>

      <Rock position={[-4.9, 0.22, 2.5]} scale={0.55} />
      <Rock position={[-3.8, 0.15, 5.45]} scale={0.42} />
      <Rock position={[1.6, 0.16, -2.5]} scale={0.48} />

      <SelectionEdges active={selectedObjectId==='hazard:fire'} onPick={onObjectSelect?()=>onObjectSelect('hazard:fire'):undefined} revision={phase}><FireHazard active={scenario === 'fire' && incidentActive} labels={showLabels} animate={animateHazards} /></SelectionEdges>
      <SelectionEdges active={selectedObjectId==='hazard:rockfall'} onPick={onObjectSelect?()=>onObjectSelect('hazard:rockfall'):undefined} revision={phase}><RockfallHazard active={scenario === 'rockfall' && incidentActive} labels={showLabels} /></SelectionEdges>
      <SelectionEdges active={selectedObjectId==='equipment:fan'||selectedObjectId==='hazard:ventilation'} onPick={onObjectSelect?()=>onObjectSelect('equipment:fan'):undefined} revision={phase+viewStyle}><VentilationHazard active={scenario === 'ventilation' && incidentActive} labels={showLabels} animate={animateHazards} /></SelectionEdges>

      {showRoutes && routeSegments?.filter(segment => !segment.alternate || safeRouteVisible).map(segment => (
        <group key={segment.id} onClick={onObjectSelect?event=>{if(!selectionClick(event.button,event.delta))return;event.stopPropagation();onObjectSelect('edge:'+segment.id)}:undefined}>
          <Line points={[segment.from, segment.to].map(point => [point[0], 0.25, point[2]] as [number, number, number])}
            color={segment.blocked ? '#bc5b4a' : segment.alternate ? '#62c99c' : '#d4b75f'} lineWidth={segment.blocked ? 2 : 3}
            dashed={segment.blocked} dashScale={0.7} />
          {segment.blocked && <group position={[(segment.from[0] + segment.to[0]) / 2, 0.75, (segment.from[2] + segment.to[2]) / 2]}>
            {[Math.PI / 4, -Math.PI / 4].map(angle => <mesh key={angle} rotation={[0, 0, angle]}>
              <boxGeometry args={[1.6, 0.12, 0.12]} /><meshStandardMaterial color="#d85b49" emissive="#a23628" emissiveIntensity={0.8} />
            </mesh>)}
          </group>}
        </group>
      ))}
      {showRoutes && !routeSegments && (
        <>
          <Line
            points={ROUTE_PRIMARY}
            color={routeBlocked ? '#bc5b4a' : '#d4b75f'}
            lineWidth={routeBlocked ? 2 : 3}
            dashed={routeBlocked}
            dashScale={0.7}
          />
          <RouteMarkers route={ROUTE_PRIMARY} color={routeBlocked ? '#bc5b4a' : '#d4b75f'} />
        </>
      )}

      {showRoutes && !routeSegments && safeRouteVisible && (
        <>
          <Line points={ROUTE_SAFE} color="#62c99c" lineWidth={4} />
          <RouteMarkers route={ROUTE_SAFE} color="#62c99c" />
        </>
      )}

      {routeBlocked && showRoutes && !routeSegments && (
        <group position={[1.65, 0.75, 4]}>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[2.2, 0.12, 0.12]} />
            <meshStandardMaterial color="#d85b49" emissive="#a23628" emissiveIntensity={0.8} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[2.2, 0.12, 0.12]} />
            <meshStandardMaterial color="#d85b49" emissive="#a23628" emissiveIntensity={0.8} />
          </mesh>
          {showLabels && (
            <Text font={LABEL_FONT} position={[0, 1.45, 0]} fontSize={0.25} color="#ef8371" anchorX="center">
              ROUTE BLOCKED
            </Text>
          )}
        </group>
      )}

      {/* Explicit instructor selection is independent of the normal route guidance layer. */}
      {selectedSegment && <group>
        <Line points={[selectedSegment.from, selectedSegment.to].map(point => [point[0], 0.34, point[2]] as [number, number, number])}
          color={SELECTION_ORANGE} lineWidth={5} dashed={selectedSegment.blocked} dashScale={0.7} />
        {[selectedSegment.from, selectedSegment.to].map((point, index) => <mesh key={index} position={[point[0], 0.38, point[2]]}>
          <sphereGeometry args={[0.11, 12, 8]} /><meshBasicMaterial color={SELECTION_ORANGE} />
        </mesh>)}
      </group>}

      </group>

      {/* The reference grid is not part of the fitted mine geometry. */}
      {showGrid && view !== 'firstPerson' && <group name="Mine reference grid">
        <gridHelper
          args={[40, 40, '#637787', '#44545f']}
          position={[0, -0.76, 0]}>
          <lineBasicMaterial
            vertexColors
            fog={false}
            toneMapped={false}
            depthTest={true}
            depthWrite={false}
          />
        </gridHelper>
        <gridHelper
          args={[40, 8, '#8d9da9', '#667985']}
          position={[0, -0.755, 0]}>
          <lineBasicMaterial
            vertexColors
            fog={false}
            toneMapped={false}
            depthTest={true}
            depthWrite={false}
          />
        </gridHelper>
      </group>}

      <OrbitControls
        ref={controls}
        makeDefault
        enabled={view !== 'firstPerson'}
        enableRotate={view !== 'firstPerson'}
        mouseButtons={{ LEFT: cameraMode === 'zoom' ? THREE.MOUSE.DOLLY : cameraMode === 'pan' || isAxisView(view) ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN }}
        target={managedCamera ? undefined : cameraTarget}
        minDistance={6.5}
        maxDistance={frameRequest === undefined ? 22 : 120}
        maxPolarAngle={Math.PI - 0.001}
      />

      {rendered && quality === 'detail' && <Environment resolution={64}>
        <Lightformer intensity={2} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
        <Lightformer intensity={1} position={[-8, 4, 0]} rotation={[0, Math.PI / 2, 0]} scale={[8, 5, 1]} />
      </Environment>}
    </>
  )
}
