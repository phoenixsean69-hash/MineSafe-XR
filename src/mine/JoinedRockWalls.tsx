import { useEffect, useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import type { ViewStyle } from '../types'
import { MineSurfaceMaterial } from '../components/world/surfaceMaterials'
import { SELECTION_ORANGE } from '../components/world/SelectionEdges'
import { selectionClick } from './selectionMath'
import type { Boundary, PlanXY } from './compiler'
import { buildJoinedWallMesh, joinedWallSelection, nearestWallPoint, type WallQuality } from './joinedWallMesh'

type Props = {
  walls: readonly Boundary[]; elevation: number; quality: WallQuality
  viewStyle: ViewStyle; wallMode: 'full' | 'cutaway'
  selectionRanges: [number,number][][]; onPick?: (point:PlanXY)=>void
}

// M09A: the joined wall shell is independent of camera and selection state.
export function JoinedRockWalls({walls,elevation,quality,viewStyle,wallMode,selectionRanges,onPick}:Props) {
  const data=useMemo(()=>buildJoinedWallMesh(walls,elevation,quality),[walls,elevation,quality])
  const geometries=useMemo(()=>{
    // All bands share position and normal attributes, so there is no shading
    // discontinuity at the inspection cut. Only their index buffers differ.
    const position=new THREE.BufferAttribute(data.positions,3)
    const normal=new THREE.BufferAttribute(data.normals,3)
    const uv=new THREE.BufferAttribute(data.uvs,2)
    return [data.base,data.upper,data.cutCap,data.topCap].map(indices=>{
      const g=new THREE.BufferGeometry()
      g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('uv',uv)
      g.setIndex(new THREE.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere()
      return g
    })
  },[data])
  useEffect(()=>()=>{geometries.forEach(g=>g.dispose())},[geometries])
  const outlines=useMemo(()=>{
    const bands:('base'|'upper')[]=wallMode==='full'?['base','upper']:['base']
    return data.rails.flatMap((r,i)=>bands.flatMap(b=>joinedWallSelection(r[b],selectionRanges[i]??[])))
  },[data,selectionRanges,wallMode])
  const pick=(event:ThreeEvent<MouseEvent>)=>{
    if(!onPick||!selectionClick(event.button,event.delta))return
    event.stopPropagation();onPick(nearestWallPoint(walls,[event.point.x,event.point.z]))
  }
  const wireframe=viewStyle==='wireframe'
  const surface=(index:number)=><mesh key={index} geometry={geometries[index]} receiveShadow>
    {viewStyle==='rendered'?<MineSurfaceMaterial surface="rock"/>:<meshStandardMaterial color="#4e5963" roughness={.98} wireframe={wireframe} side={THREE.DoubleSide}/>}
  </mesh>
  if(!data.positions.length)return null
  return <group onClick={onPick?pick:undefined}>
    {surface(0)}
    {wallMode==='full'?<>{surface(1)}{surface(3)}</>:surface(2)}
    {outlines.map((points,i)=><Line key={i} points={points} color={SELECTION_ORANGE} lineWidth={1.5} depthWrite={false} toneMapped={false} raycast={()=>{}}/>)}
  </group>
}
