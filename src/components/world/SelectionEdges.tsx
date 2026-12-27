// M09C equipment detail
import { useEquipmentFinish } from './EquipmentMaterials'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { selectionClick } from '../../mine/selectionMath'

export const SELECTION_ORANGE = '#ff9f32'
// Edge overlays follow the original mesh transforms and never replace materials.
export function SelectionEdges({active,revision,children,onPick}:{active:boolean;revision?:string;children:ReactNode;onPick?:()=>void}) {
  const {detail}=useEquipmentFinish()
  const group=useRef<THREE.Group>(null)
  useLayoutEffect(()=>{
    if(!active || !group.current)return
    const meshes:THREE.Mesh[]=[]
    group.current.traverse(o=>{if(o instanceof THREE.Mesh && o.geometry?.attributes.position)meshes.push(o)})
    const material=new THREE.LineBasicMaterial({color:SELECTION_ORANGE,depthTest:true,depthWrite:false,toneMapped:false,fog:false})
    const lines=meshes.map(mesh=>{
      const geometry=new THREE.EdgesGeometry(mesh.geometry,25)
      const line=new THREE.LineSegments(geometry,material)
      line.renderOrder=10
      line.raycast=()=>{}
      mesh.add(line)
      return line
    })
    return ()=>{for(const line of lines){line.removeFromParent();line.geometry.dispose()}material.dispose()}
  },[active,revision,detail])
  return <group ref={group} onClick={onPick?event=>{if(!selectionClick(event.button,event.delta))return;event.stopPropagation();onPick()}:undefined}>{children}</group>
}
