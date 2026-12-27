import { useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { joinGeometry, tunnelBend, tunnelLength, type CompiledMine } from './compiler'
import type { Vec3 } from './project'
import { SELECTION_ORANGE } from '../components/world/SelectionEdges'

export function TunnelSelection({mine,id}:{mine:CompiledMine;id:string}) {
  const info=useMemo(()=>{
    const tunnel=mine.project.tunnels.find(t=>t.id===id)
    if(!tunnel)return null
    const boundary=joinGeometry({...mine.project,tunnels:[tunnel]}).boundary
    const y=tunnel.from[1]+.045
    const mid=tunnelBend(tunnel)??[(tunnel.from[0]+tunnel.to[0])/2,(tunnel.from[2]+tunnel.to[2])/2]
    const anchor:Vec3=[mid[0],y,mid[1]],label:Vec3=[mid[0],y+tunnel.height+1,mid[1]]
    return {tunnel,anchor,label,lines:boundary.map(e=>[[e.a[0],y,e.a[1]],[e.b[0],y,e.b[1]]] as [Vec3,Vec3])}
  },[mine.project.tunnels,mine.project.levels,id]) // M07B stable transform release
  if(!info)return null
  const {tunnel,anchor,label,lines}=info,unit=mine.project.units==='m'?'m':'su'
  return <group>
    {lines.map((points,i)=><Line key={i} points={points} color={SELECTION_ORANGE} lineWidth={2} depthWrite={false} toneMapped={false} raycast={()=>{}}/>)}
    <Line points={[anchor,label]} color={SELECTION_ORANGE} lineWidth={1.3} depthWrite={false} toneMapped={false} raycast={()=>{}}/>
    <mesh position={anchor} raycast={()=>{}}><sphereGeometry args={[.065,10,8]}/><meshBasicMaterial color={SELECTION_ORANGE} toneMapped={false}/></mesh>
    <Html position={label} style={{pointerEvents:'none'}}><div className="mine-selection-annotation"><strong>{tunnel.name}</strong><span>L: {tunnelLength(tunnel).toFixed(2)} {unit} · W: {tunnel.width.toFixed(2)} {unit} · H: {tunnel.height.toFixed(2)} {unit}</span></div></Html>
  </group>
}
