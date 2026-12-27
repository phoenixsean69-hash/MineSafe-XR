import type { MineProject, Vec3 } from './project'
import { findObject, updateObject } from './authoring'
import { tunnelBend, tunnelLength } from './compiler'

export type TransformMode = 'translate' | 'rotate' | 'scale'
export type TransformValue = { position: Vec3; yaw: number; scale: Vec3 }
export type TransformTarget = TransformValue & { id: string; kind: 'tunnel' | 'equipment' | 'point'; length: number }
const one = (): Vec3 => [1,1,1]
export function transformTarget(project: MineProject,id: string | null | undefined): TransformTarget | undefined {
  if (!id) return
  if (id.startsWith('tunnel:')) {
    const t=project.tunnels.find(t=>t.id===id.slice(7));if(!t)return
    const bend=tunnelBend(t)??[(t.from[0]+t.to[0])/2,(t.from[2]+t.to[2])/2]
    return {id,kind:'tunnel',position:[bend[0],t.from[1],bend[1]],yaw:0,scale:one(),length:tunnelLength(t)}
  }
  const object=findObject(project,id)
  if(!object||object.category==='edge')return
  const e=object.value
  if(object.category==='equipment')return {id,kind:'equipment',position:e.position,yaw:object.value.yaw??0,scale:object.value.scale??one(),length:object.value.focusSize}
  return {id,kind:'point',position:e.position,yaw:0,scale:one(),length:1}
}
const near=(a:number,b:number)=>Math.abs(a-b)<1e-5
export function supportsTransform(project:MineProject,target:TransformTarget|undefined,mode:TransformMode):boolean {
  if(!target)return false
  if(mode==='translate')return true
  if(target.kind==='point')return false
  if(target.kind==='tunnel'&&mode==='rotate'&&project.tunnels.find(t=>t.id===target.id.slice(7))?.opening)return false
  return true
}
export function applySceneTransform(project:MineProject,id:string,mode:TransformMode,next:TransformValue):void {
  const target=transformTarget(project,id)
  if(!target||!supportsTransform(project,target,mode))throw Error('This object does not support that transform.')
  if(![...next.position,next.yaw,...next.scale].every(Number.isFinite))throw Error('Invalid transformation.')
  if(mode==='translate'&&next.position.every((v,i)=>near(v,target.position[i])))return
  if(mode==='rotate'&&near(next.yaw,target.yaw))return
  if(mode==='scale'&&next.scale.every((v,i)=>near(v,target.scale[i])))return
  if(target.kind==='tunnel'){
    const t=project.tunnels.find(t=>t.id===id.slice(7))!
    const factor=mode==='scale'?next.scale[0]:1
    if(mode==='scale'&&(!near(next.scale[0],next.scale[1])||!near(next.scale[0],next.scale[2])||factor<=0))throw Error('Use the centre scale handle for uniform tunnel scaling. Width and height can also be changed in Properties.')
    const yaw=mode==='rotate'?next.yaw:0,c=Math.cos(yaw),s=Math.sin(yaw)
    const dest=mode==='translate'?next.position:target.position
    const point=(v:Vec3):Vec3=>{const x=(v[0]-target.position[0])*factor,z=(v[2]-target.position[2])*factor;return [dest[0]+x*c+z*s,v[1],dest[2]-x*s+z*c]}
    t.from=point(t.from);t.to=point(t.to);if(t.control)t.control=point(t.control)
    if(mode==='scale'){t.width*=factor;t.height*=factor;if(t.opening){t.opening.center*=factor;t.opening.width*=factor}}
    return
  }
  const object=findObject(project,id)
  if(!object||object.category==='edge')throw Error('Object not found.')
  if(mode==='translate'){
    const pos:Vec3=[...next.position]
    if(object.category==='node')pos[1]=object.value.position[1]
    if(object.category==='node')object.value={...object.value,position:pos}
    else if(object.category==='hazard')object.value={...object.value,position:pos}
    else object.value={...object.value,position:pos}
  }else if(object.category==='equipment'){
    if(mode==='rotate')object.value={...object.value,yaw:Math.atan2(Math.sin(next.yaw),Math.cos(next.yaw))}
    if(mode==='scale'){
      if(next.scale.some(v=>v<.1||v>10))throw Error('Equipment scale must stay between 0.1 and 10.')
      object.value={...object.value,scale:[...next.scale]}
    }
  }
  updateObject(project,object)
}
