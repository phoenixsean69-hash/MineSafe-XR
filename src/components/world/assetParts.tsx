import { useMemo } from 'react'
import * as THREE from 'three'
export type Vec = [number, number, number]
export function Block({ p, s, c, w = false, r = [0,0,0], metal = 0.15 }: {p:Vec;s:Vec;c:string;w?:boolean;r?:Vec;metal?:number}) {
  return <mesh position={p} rotation={r} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={0.78} metalness={metal} wireframe={w}/></mesh>
}
export function Cylinder({ p, radius, length, c, w=false, r=[0,0,0], top=radius, sides=12 }: {p:Vec;radius:number;length:number;c:string;w?:boolean;r?:Vec;top?:number;sides?:number}) {
  return <mesh position={p} rotation={r} castShadow><cylinderGeometry args={[top,radius,length,sides]}/><meshStandardMaterial color={c} roughness={0.73} wireframe={w}/></mesh>
}
export function Beam({ a,b,radius,c,w=false }: {a:Vec;b:Vec;radius:number;c:string;w?:boolean}) {
  const {p,q,length}=useMemo(()=>{const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);const d=end.clone().sub(start);return {p:start.add(end).multiplyScalar(.5),q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),length:d.length()}},[a[0],a[1],a[2],b[0],b[1],b[2]])
  return <mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[radius,radius,length,8]}/><meshStandardMaterial color={c} roughness={.55} metalness={.4} wireframe={w}/></mesh>
}
