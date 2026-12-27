import { useThree, useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { ElementRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { fitPerspectiveDistance } from '../viewportFrame'
import type { MineSceneProps } from './sceneTypes'
import { orthoZoom, viewDirection, isOrtho, isAxisView, type MineView } from './viewMath'
import type { CameraCommand } from './viewportKeys'
import { CAMERA_COMMAND, FREE_ORBIT } from './useViewportShortcuts'
// Blender-style viewport navigation V1

export function useMineCamera(cameraTarget: NonNullable<MineSceneProps['cameraTarget']>, frameRequest: MineSceneProps['frameRequest'], routeFocus: MineSceneProps['routeFocus'], view:MineView='perspective', expansive=false) {
  const controls=useRef<ElementRef<typeof OrbitControls>>(null), model=useRef<THREE.Group>(null), overviewFog=useRef<THREE.Fog>(null)
  const camera=useThree(s=>s.camera), size=useThree(s=>s.size)
  const canvas=useThree(s=>s.gl.domElement)
  const worldBounds=useRef<THREE.Sphere|null>(null)
  useFrame(()=>{
    if(!expansive||!worldBounds.current)return
    if(!(camera instanceof THREE.PerspectiveCamera)&&!(camera instanceof THREE.OrthographicCamera))return
    const sphere=worldBounds.current
    const needed=Math.max(100,(camera.position.distanceTo(sphere.center)+sphere.radius)*1.25+20)
    // Keep the far plane finite and large enough for the complete model, even after panning.
    if(needed>camera.far||needed<camera.far*.5){camera.far=needed;camera.updateProjectionMatrix()}
  })
  const savedPose=useRef<{view:MineView;target:THREE.Vector3;direction:THREE.Vector3;distance:number;height:number}|null>(null)
  useEffect(()=>{
    const stage=canvas.closest('[data-mine-viewport]');if(!stage)return
    const height=(distance:number)=>camera instanceof THREE.OrthographicCamera?Math.abs(camera.top-camera.bottom)/camera.zoom:camera instanceof THREE.PerspectiveCamera?2*distance*Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()/2)):distance
    const capture=(next:MineView)=>{const c=controls.current;if(!c)return;const offset=camera.position.clone().sub(c.target),distance=Math.max(.01,offset.length());savedPose.current={view:next,target:c.target.clone(),direction:offset.normalize(),distance,height:height(distance)}}
    const command=(event:Event)=>{
      const a=(event as CustomEvent<CameraCommand>).detail,c=controls.current
      if(!c||!a||view==='firstPerson')return
      if(a.type==='capture'){capture(a.view);return}
      const offset=camera.position.clone().sub(c.target),distance=Math.max(.01,offset.length())
      if(a.type==='orbit'){
        const sphere=new THREE.Spherical().setFromVector3(offset);sphere.theta+=a.x*Math.PI/12;sphere.phi=THREE.MathUtils.clamp(sphere.phi-a.y*Math.PI/12,.001,Math.PI-.001);camera.position.copy(c.target).add(new THREE.Vector3().setFromSpherical(sphere))
      }else if(a.type==='pan'){
        camera.updateMatrixWorld();const step=height(distance)*.1
        const delta=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(a.x*step).add(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(a.y*step));c.target.add(delta);camera.position.add(delta)
      }else if(a.type==='zoom'){
        if(camera instanceof THREE.OrthographicCamera){camera.zoom=THREE.MathUtils.clamp(camera.zoom*a.factor,expansive?1e-9:.001,expansive?1e6:1000);camera.updateProjectionMatrix()}
        else camera.position.copy(c.target).addScaledVector(offset.normalize(),THREE.MathUtils.clamp(distance/a.factor,c.minDistance,c.maxDistance))
      }
      c.update()
    }
    const mouse=(event:Event)=>{
      const e=event as PointerEvent,c=controls.current
      if(e.button!==1||e.target!==canvas||!c||view==='firstPerson')return
      // Set the mapping before OrbitControls handles the same pointer-down.
      c.mouseButtons.MIDDLE=e.ctrlKey?THREE.MOUSE.DOLLY:e.shiftKey?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE
      if(!e.ctrlKey&&!e.shiftKey&&isAxisView(view)){capture('orthographic');c.enableRotate=true;stage.dispatchEvent(new CustomEvent(FREE_ORBIT))}
    }
    stage.addEventListener(CAMERA_COMMAND,command);stage.addEventListener('pointerdown',mouse,true)
    return()=>{stage.removeEventListener(CAMERA_COMMAND,command);stage.removeEventListener('pointerdown',mouse,true)}
  },[canvas,camera,view,expansive])
  const managedCamera=frameRequest!==undefined
  const [targetX,targetY,targetZ]=cameraTarget
  useEffect(()=>{
    if(!managedCamera||!controls.current||view==='firstPerson')return
    controls.current.target.set(targetX,targetY,targetZ);controls.current.update()
  },[camera,managedCamera,targetX,targetY,targetZ,view])
  useEffect(()=>{
    if(!model.current||!controls.current||view==='firstPerson'||(frameRequest===undefined&&!routeFocus))return
    if(!(camera instanceof THREE.PerspectiveCamera)&&!(camera instanceof THREE.OrthographicCamera))return
    if((camera instanceof THREE.OrthographicCamera)!==isOrtho(view))return
    if(expansive){const full=new THREE.Box3().setFromObject(model.current,true);worldBounds.current=full.isEmpty()?null:full.getBoundingSphere(new THREE.Sphere())}
    const pose=savedPose.current
    if(pose?.view===view){
      savedPose.current=null
      const distance=camera instanceof THREE.PerspectiveCamera?pose.height/(2*Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()/2))):pose.distance
      if(camera instanceof THREE.OrthographicCamera)camera.zoom=THREE.MathUtils.clamp(Math.abs(camera.top-camera.bottom)/Math.max(expansive?1e-9:.001,pose.height),expansive?1e-9:.001,expansive?1e6:1000)
      controls.current.maxDistance=expansive?Infinity:Math.max(120,distance*2);camera.far=Math.max(camera.far,distance*2+30);camera.updateProjectionMatrix()
      if(overviewFog.current){overviewFog.current.near=Math.max(20,distance+10);overviewFog.current.far=Math.max(48,overviewFog.current.near+28)}
      controls.current.target.copy(pose.target);camera.position.copy(pose.target).addScaledVector(pose.direction,Math.max(controls.current.minDistance,distance));controls.current.update();return
    }
    savedPose.current=null
    model.current.updateWorldMatrix(true,true)
    const bounds=routeFocus?new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...routeFocus.center),new THREE.Vector3(Math.max(2.8,routeFocus.length+1.6),2.8,Math.max(2.8,routeFocus.length+1.6))):new THREE.Box3().setFromObject(model.current,true)
    if(bounds.isEmpty())return
    const center=bounds.getCenter(new THREE.Vector3()), direction=new THREE.Vector3(...viewDirection(view)).normalize()
    const right=new THREE.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right).normalize()
    const corners:[number,number,number][]=[]
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const offset=new THREE.Vector3(x,y,z).sub(center);corners.push([offset.dot(right),offset.dot(up),offset.dot(direction)])}
    const depth=Math.max(...corners.map(p=>Math.abs(p[2])))
    const distance=camera instanceof THREE.PerspectiveCamera?fitPerspectiveDistance(corners,camera.getEffectiveFOV(),Math.max(.001,size.width/Math.max(1,size.height)),camera.near):Math.max(25,depth+10)
    if(camera instanceof THREE.OrthographicCamera){camera.zoom=orthoZoom(corners,Math.abs(camera.right-camera.left),Math.abs(camera.top-camera.bottom),1.2,expansive?1e-9:.001,expansive?1e6:Infinity);camera.updateProjectionMatrix()}
    controls.current.maxDistance=expansive?Infinity:Math.max(120,distance+depth+10)
    if(camera.far<distance+depth+30){camera.far=distance+depth+30;camera.updateProjectionMatrix()}
    if(overviewFog.current){overviewFog.current.near=Math.max(20,distance+depth+2);overviewFog.current.far=Math.max(48,overviewFog.current.near+28)}
    controls.current.target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);controls.current.update()
  // Resize alone must not reset a user's manually adjusted camera.
  },[camera,frameRequest,routeFocus,view,expansive])
  return {controls,model,overviewFog,managedCamera}
}
