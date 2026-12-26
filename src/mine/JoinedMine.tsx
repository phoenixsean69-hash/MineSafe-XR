import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ViewStyle } from '../types'
import { RockWall, SteelArch } from '../components/world/tunnel'
import { showUpperWall } from '../components/world/geology'
import { tunnelPath, type Boundary, type CompiledMine, type PlanXY } from './compiler'
import type { Vec3, Tunnel } from './project'

const distance=(a:PlanXY,b:PlanXY)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function distanceToEdge(p:PlanXY,e:Boundary){const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],v=Math.max(0,Math.min(1,((p[0]-e.a[0])*dx+(p[1]-e.a[1])*dz)/(dx*dx+dz*dz)));return distance(p,[e.a[0]+v*dx,e.a[1]+v*dz])}
function supports(t:Tunnel,walls:Boundary[]){
  const p=tunnelPath(t),result:{position:Vec3;yaw:number}[]=[];let at=.8,travel=0
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],length=distance(a,b),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;while(at<=travel+length){const x=a[0]+dx*(at-travel),z=a[1]+dz*(at-travel),h=t.width/2;const feet:PlanXY[]=[[x-dz*h,z+dx*h],[x+dz*h,z-dx*h]];if(feet.every(f=>walls.some(e=>distanceToEdge(f,e)<.18)))result.push({position:[x,t.from[1],z],yaw:Math.PI/2-Math.atan2(dz,dx)});at+=2.2}travel+=length}
  return result
}
function boundaryTransform(e:Boundary,y:number){const length=distance(e.a,e.b),yaw=-Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);const position:Vec3=[(e.a[0]+e.b[0])/2,y,(e.a[1]+e.b[1])/2];return {length,yaw,position}}
export function JoinedMine({mine,viewStyle}:{mine:CompiledMine;viewStyle:ViewStyle}){
  const upper=useRef<THREE.Group>(null),y=mine.project.levels[0].elevation,wireframe=viewStyle==='wireframe'
  const walls=useMemo(()=>mine.joined.walls.filter(e=>distance(e.a,e.b)>.001).map(e=>({...e,...boundaryTransform(e,y)})),[mine,y])
  const arches=useMemo(()=>mine.project.tunnels.flatMap(t=>supports(t,mine.joined.walls).map((s,i)=>({...s,id:t.id+':'+i,t}))),[mine])
  const floor=useMemo(()=>{
    const g=new THREE.BufferGeometry(),positions=[...mine.joined.floor];for(const e of mine.joined.boundary){const a=[e.a[0],y,e.a[1]],b=[e.b[0],y,e.b[1]],c=[e.b[0],y-.68,e.b[1]],d=[e.a[0],y-.68,e.a[1]];positions.push(...a,...c,...b,...a,...d,...c)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingBox();return g
  },[mine,y])
  useEffect(()=>()=>floor.dispose(),[floor])
  useFrame(({camera})=>{upper.current?.children.forEach((group,i)=>{const e=walls[i];if(!e)return;const dx=camera.position.x-e.position[0],dz=camera.position.z-e.position[2];const lateral=Math.sin(e.yaw)*dx+Math.cos(e.yaw)*dz;group.visible=showUpperWall(-1,lateral,camera.position.y-y,Math.hypot(dx,dz))})})
  const wall=(e:typeof walls[number],band:'base'|'upper',i:number)=><group key={i} position={e.position} rotation={[0,e.yaw,0]}><RockWall span={{side:-1,start:-e.length/2,end:e.length/2}} halfWidth={0} height={e.height} along="x" band={band} viewStyle={viewStyle}/></group>
  return <group>
    <mesh geometry={floor} receiveShadow><meshStandardMaterial color={viewStyle==='rendered'?'#77736c':'#56636c'} roughness={.96} wireframe={wireframe} side={THREE.DoubleSide}/></mesh>
    {walls.map((e,i)=>wall(e,'base',i))}
    <group ref={upper}>{walls.map((e,i)=>wall(e,'upper',i))}</group>
    {arches.map(s=><group key={s.id} position={s.position} rotation={[0,s.yaw,0]}><SteelArch halfWidth={s.t.width/2} height={s.t.height} profile={s.t.profile} wireframe={wireframe}/></group>)}
  </group>
}
