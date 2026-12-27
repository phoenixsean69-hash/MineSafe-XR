import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { TransformControls } from '@react-three/drei'
import { createPortal, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { TransformMode, TransformTarget, TransformValue } from './sceneTransforms'
import type { Vec3 } from './project'

export type GizmoConfig={mode:TransformMode;snap:boolean;target:TransformTarget;onCommit:(id:string,mode:TransformMode,value:TransformValue)=>boolean;onBusy:(busy:boolean)=>void}
// The transform is imperative while dragging. React state, compilation and persistence run only on release.
export function SceneGizmo({target,config,children,ghost=false,flat=false}:{target:TransformTarget;config?:GizmoConfig;children:ReactNode;ghost?:boolean;flat?:boolean}){
  const scene=useThree(state=>state.scene)
  const pivot=useRef<THREE.Group|null>(null),ghostGroup=useRef<THREE.Group>(null)
  const [pivotObject,setPivotObject]=useState<THREE.Group|null>(null)
  const attachPivot=useCallback((object:THREE.Group|null)=>{pivot.current=object;setPivotObject(object)},[])
  const dragging=useRef(false),cancelled=useRef(false),latest=useRef(config)
  latest.current=config
  const reset=()=>{const p=pivot.current;if(!p)return;p.position.set(...target.position);p.rotation.set(0,target.yaw,0);p.scale.set(...target.scale);p.updateMatrixWorld(true)}
  // M07B stable transform release
  // The mounted pivot is authoritative during a drag. Synchronize to the committed
  // data before paint, including rejected/no-op edits, rather than remounting.
  useLayoutEffect(()=>{if(!dragging.current){reset();if(ghostGroup.current)ghostGroup.current.visible=false}})
  const finish=(commit:boolean)=>{
    if(!dragging.current)return
    dragging.current=false
    const p=pivot.current,c=latest.current
    let accepted=false
    if(p&&c&&commit&&!cancelled.current){
      const value:TransformValue={position:p.position.toArray() as Vec3,yaw:p.rotation.y,scale:p.scale.toArray() as Vec3}
      // Reject free-axis rotations on upright objects, rather than silently tilting a model.
      if(c.mode==='rotate')value.yaw=Math.abs(p.quaternion.x)>1e-5||Math.abs(p.quaternion.z)>1e-5?Number.NaN:Math.atan2(2*p.quaternion.w*p.quaternion.y,1-2*p.quaternion.y*p.quaternion.y)
      accepted=c.onCommit(target.id,c.mode,value)
    }
    if(!accepted){reset();if(ghostGroup.current)ghostGroup.current.visible=false}
    c?.onBusy(false)
  }
  useEffect(()=>{
    if(!config)return
    const cancel=(e:KeyboardEvent)=>{if(e.code==='Escape'&&dragging.current){cancelled.current=true;reset();e.preventDefault()}}
    const blur=()=>{if(dragging.current){cancelled.current=true;finish(false)}}
    window.addEventListener('keydown',cancel,true);window.addEventListener('blur',blur);window.addEventListener('pointercancel',blur)
    return()=>{window.removeEventListener('keydown',cancel,true);window.removeEventListener('blur',blur);window.removeEventListener('pointercancel',blur);if(dragging.current){dragging.current=false;latest.current?.onBusy(false)}}
  // Stable object identity; handlers always read latest config.
  },[!!config,config?.mode,target.id,target.position[0],target.position[1],target.position[2],target.yaw,target.scale[0],target.scale[1],target.scale[2]])
  const mode=config?.mode
  return <>
    <group ref={attachPivot}>
      {ghost?<group ref={ghostGroup} visible={false}>{children}</group>:children}
    </group>
    {config&&mode&&pivotObject&&createPortal(<TransformControls object={pivotObject} mode={mode} space={mode==='scale'?'local':'world'} size={.8}
      showX={mode!=='rotate'} showY={mode==='rotate'||(!flat&&target.kind!=='tunnel')||mode==='scale'} showZ={mode!=='rotate'}
      key={String(config.snap)} translationSnap={config.snap ? .25 : undefined} rotationSnap={config.snap?Math.PI/12:undefined} scaleSnap={config.snap ? .1 : undefined}
      onMouseDown={()=>{dragging.current=true;cancelled.current=false;if(ghostGroup.current)ghostGroup.current.visible=true;latest.current?.onBusy(true)}}
      onObjectChange={()=>{if(cancelled.current)reset()}} onMouseUp={()=>finish(true)}/>,scene)}
  </>
}
