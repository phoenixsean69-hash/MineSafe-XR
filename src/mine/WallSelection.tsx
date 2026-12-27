import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { rockBand } from '../components/world/geology'
import { SELECTION_ORANGE } from '../components/world/SelectionEdges'
import type { Vec3 } from './project'

// Use the same deterministic rock vertices as the real wall. Clip only the
// selected longitudinal spans; do not draw the triangulation or other tunnels.
export function WallSelection({length,height,band,ranges}:{length:number;height:number;band:'base'|'upper';ranges:[number,number][]}){
  const lines=useMemo(()=>{
    if(!ranges.length)return []
    const {selectionRails}=rockBand({side:-1,start:-length/2,end:length/2},0,height,'x',band)
    const n=selectionRails[0].length-1
    const sample=(rail:Vec3[],t:number):Vec3=>{const q=Math.max(0,Math.min(n,t*n)),i=Math.min(n-1,Math.floor(q)),f=q-i;const a=rail[i],b=rail[i+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}
    const result:Vec3[][]=[]
    for(const [a,b] of ranges){
      for(const rail of selectionRails){const points=[sample(rail,a)];for(let i=1;i<n;i++)if(i/n>a&&i/n<b)points.push(rail[i]);points.push(sample(rail,b));result.push(points)}
      for(const t of [a,b]){const p=selectionRails.map(r=>sample(r,t));result.push([p[0],p[1],p[3],p[2],p[0]])}
    }
    return result
  },[length,height,band,ranges])
  return <group>{lines.map((points,i)=><Line key={i} points={points} color={SELECTION_ORANGE} lineWidth={1.5} depthWrite={false} toneMapped={false} raycast={()=>{}}/>)}</group>
}
