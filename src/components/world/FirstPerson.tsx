import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { Vec } from './assetParts'
// Inspection camera only: trainee movement still comes from the drill model.
export function FirstPerson({position}:{position:Vec}) {
  const canvas=useThree(s=>s.gl.domElement)
  const angles=useRef({yaw:Math.PI/2,pitch:0}), last=useRef<Vec>([...position])
  useEffect(()=>{
    let pointer:number|null=null, x=0,y=0
    const down=(e:PointerEvent)=>{if(e.button!==0)return;pointer=e.pointerId;x=e.clientX;y=e.clientY}
    const move=(e:PointerEvent)=>{if(pointer!==e.pointerId)return;angles.current.yaw-=(e.clientX-x)*.004;angles.current.pitch=Math.max(-1.25,Math.min(1.25,angles.current.pitch-(e.clientY-y)*.004));x=e.clientX;y=e.clientY}
    const up=()=>{pointer=null}
    canvas.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);window.addEventListener('blur',up)
    return()=>{canvas.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);window.removeEventListener('blur',up)}
  },[canvas])
  useFrame(({camera})=>{
    const dx=position[0]-last.current[0],dz=position[2]-last.current[2]
    if(Math.hypot(dx,dz)>.0001)angles.current.yaw=Math.atan2(dx,dz)
    last.current=[...position]
    const {yaw,pitch}=angles.current
    camera.position.set(position[0],position[1]+1.62,position[2]);camera.lookAt(position[0]+Math.sin(yaw)*Math.cos(pitch),position[1]+1.62+Math.sin(pitch),position[2]+Math.cos(yaw)*Math.cos(pitch))
  })
  return null
}
