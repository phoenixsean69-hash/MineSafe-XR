import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { ElementRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { fitPerspectiveDistance } from '../viewportFrame'
import type { MineSceneProps } from './sceneTypes'
import { orthoZoom, viewDirection, type MineView } from './viewMath'

export function useMineCamera(cameraTarget: NonNullable<MineSceneProps['cameraTarget']>, frameRequest: MineSceneProps['frameRequest'], routeFocus: MineSceneProps['routeFocus'], view:MineView='perspective') {
  const controls=useRef<ElementRef<typeof OrbitControls>>(null), model=useRef<THREE.Group>(null), overviewFog=useRef<THREE.Fog>(null)
  const camera=useThree(s=>s.camera), size=useThree(s=>s.size)
  const managedCamera=frameRequest!==undefined
  const [targetX,targetY,targetZ]=cameraTarget
  useEffect(()=>{
    if(!managedCamera||!controls.current||view==='firstPerson')return
    controls.current.target.set(targetX,targetY,targetZ);controls.current.update()
  },[camera,managedCamera,targetX,targetY,targetZ,view])
  useEffect(()=>{
    if(!model.current||!controls.current||view==='firstPerson'||(frameRequest===undefined&&!routeFocus))return
    if(!(camera instanceof THREE.PerspectiveCamera)&&!(camera instanceof THREE.OrthographicCamera))return
    model.current.updateWorldMatrix(true,true)
    const bounds=routeFocus?new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...routeFocus.center),new THREE.Vector3(Math.max(2.8,routeFocus.length+1.6),2.8,Math.max(2.8,routeFocus.length+1.6))):new THREE.Box3().setFromObject(model.current,true)
    if(bounds.isEmpty())return
    const center=bounds.getCenter(new THREE.Vector3()), direction=new THREE.Vector3(...viewDirection(view)).normalize()
    const right=new THREE.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right).normalize()
    const corners:[number,number,number][]=[]
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const offset=new THREE.Vector3(x,y,z).sub(center);corners.push([offset.dot(right),offset.dot(up),offset.dot(direction)])}
    const depth=Math.max(...corners.map(p=>Math.abs(p[2])))
    const distance=camera instanceof THREE.PerspectiveCamera?fitPerspectiveDistance(corners,camera.getEffectiveFOV(),Math.max(.001,size.width/Math.max(1,size.height)),camera.near):Math.max(25,depth+10)
    if(camera instanceof THREE.OrthographicCamera){camera.zoom=orthoZoom(corners,Math.abs(camera.right-camera.left),Math.abs(camera.top-camera.bottom));camera.updateProjectionMatrix()}
    controls.current.maxDistance=Math.max(120,distance+depth+10)
    if(camera.far<distance+depth+30){camera.far=distance+depth+30;camera.updateProjectionMatrix()}
    if(overviewFog.current){overviewFog.current.near=Math.max(20,distance+depth+2);overviewFog.current.far=Math.max(48,overviewFog.current.near+28)}
    controls.current.target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);controls.current.update()
  // Resize alone must not reset a user's manually adjusted camera.
  },[camera,frameRequest,routeFocus,view])
  return {controls,model,overviewFog,managedCamera}
}
