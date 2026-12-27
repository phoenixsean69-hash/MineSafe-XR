// M09C equipment detail
import { EquipmentMaterial, useEquipmentFinish, type EquipmentSurface } from './EquipmentMaterials'
import { useEffect, useMemo } from 'react'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as THREE from 'three'
export type Vec = [number, number, number]
export function Block({ p, s, c, w = false, r = [0,0,0], metal = 0.15, surface, bevel = 0 }: {p:Vec;s:Vec;c:string;w?:boolean;r?:Vec;metal?:number;surface?:EquipmentSurface;bevel?:number}) {
  const {detail}=useEquipmentFinish()
  const rounded=useMemo(()=>detail&&bevel>0?new RoundedBoxGeometry(s[0],s[1],s[2],1,Math.min(bevel,...s.map(v=>v*.24))):null,[detail,bevel,s[0],s[1],s[2]])
  useEffect(()=>()=>rounded?.dispose(),[rounded])
  return <mesh position={p} rotation={r} castShadow receiveShadow>{rounded?<primitive object={rounded} attach="geometry"/>:<boxGeometry args={s}/>}<EquipmentMaterial surface={surface} color={c} roughness={0.78} metalness={metal} wireframe={w}/></mesh>
}
export function Cylinder({ p, radius, length, c, w=false, r=[0,0,0], top=radius, sides=12, surface }: {p:Vec;radius:number;length:number;c:string;w?:boolean;r?:Vec;top?:number;sides?:number;surface?:EquipmentSurface}) {
  return <mesh position={p} rotation={r} castShadow><cylinderGeometry args={[top,radius,length,sides]}/><EquipmentMaterial surface={surface} color={c} roughness={0.73} wireframe={w}/></mesh>
}
export function Beam({ a,b,radius,c,w=false,surface }: {a:Vec;b:Vec;radius:number;c:string;w?:boolean;surface?:EquipmentSurface}) {
  const {p,q,length}=useMemo(()=>{const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);const d=end.clone().sub(start);return {p:start.add(end).multiplyScalar(.5),q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),length:d.length()}},[a[0],a[1],a[2],b[0],b[1],b[2]])
  return <mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[radius,radius,length,8]}/><EquipmentMaterial surface={surface} color={c} roughness={.55} metalness={.4} wireframe={w}/></mesh>
}
