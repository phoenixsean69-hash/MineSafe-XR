import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { joinGeometry, type CompiledMine } from './compiler'
import type { Vec3 } from './project'
import { SELECTION_ORANGE } from '../components/world/SelectionEdges'

// The mesh is joined globally; use the selected tunnel's own union boundary.
// Draw at floor level instead of adding an overlapping coplanar surface.
export function TunnelSelection({mine,id}:{mine:CompiledMine;id:string}) {
  const lines=useMemo(()=>{
    const tunnel=mine.project.tunnels.find(t=>t.id===id)
    if(!tunnel)return []
    const boundary=joinGeometry({...mine.project,tunnels:[tunnel]}).boundary
    const y=tunnel.from[1]+.045
    return boundary.map(e=>[[e.a[0],y,e.a[1]],[e.b[0],y,e.b[1]]] as [Vec3,Vec3])
  },[mine,id])
  return <group>{lines.map((points,i)=><Line key={i} points={points} color={SELECTION_ORANGE} lineWidth={2.5} depthWrite={false} toneMapped={false} raycast={()=>{}}/>)}</group>
}
