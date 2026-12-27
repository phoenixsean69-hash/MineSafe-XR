// M09C equipment detail
import { EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { LABEL_FONT } from './labelFont'
import { Rock } from './environment'
import { Block, Cylinder } from './assetParts'
import { GeneratedMesh,lathe,loft,batch,boltRing,placedBox } from './AdvancedAssetGeometry'
import { airfoilRing } from './assetMeshData'
export function FireHazard({active,labels,animate=true}:{active:boolean;labels:boolean;animate?:boolean}) {
  const flames=useRef<THREE.Group>(null), smoke=useRef<THREE.Group>(null), time=useRef(0)
  useFrame((_,dt)=>{if(!active)return;if(animate)time.current+=Math.min(dt,.05);const t=time.current;flames.current?.children.forEach((m,i)=>{m.scale.y=.8+.24*Math.sin(t*7+i*1.7);m.rotation.z=.16*Math.sin(t*4+i)});smoke.current?.children.forEach((m,i)=>{const f=(t*.32+i/7)%1;m.position.set(Math.sin(i*2+t*.8)*(.12+f*.35),1.05+f*1.8,Math.cos(i*2+t*.6)*.25);m.scale.setScalar(.35+f*.55);(m as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>).material.opacity=.24*(1-f)})})
  if(!active)return null
  return <group position={[2.7,.45,4]}><group ref={flames}>{Array.from({length:5},(_,i)=><mesh key={i} position={[(i-2)*.13,.35+(i%2)*.12,Math.sin(i)*.16]}><latheGeometry args={[[new THREE.Vector2(.03,-.42),new THREE.Vector2(.20,-.27),new THREE.Vector2(.22,-.09),new THREE.Vector2(.13,.20),new THREE.Vector2(.04,.39+(i%3)*.09),new THREE.Vector2(0,.49+(i%3)*.09)],16]}/><meshBasicMaterial color={i%2?'#ffbf53':'#e55c24'} transparent opacity={.86} depthWrite={false}/></mesh>)}</group><group ref={smoke}>{Array.from({length:7},(_,i)=><mesh key={i}><icosahedronGeometry args={[.6,2]}/><meshBasicMaterial color="#60656b" transparent opacity={.12} depthWrite={false}/></mesh>)}</group><pointLight color="#ff8135" intensity={2.5} distance={4}/>{labels&&<Text font={LABEL_FONT} position={[0,2.9,0]} fontSize={.24} color="#f3a18a" anchorX="center">SIMULATED FIRE</Text>}</group>
}
export function RockfallHazard({active,labels}:{active:boolean;labels:boolean}) {
  if(!active)return null
  return <group>{Array.from({length:14},(_,i)=><Rock key={i} position={[1.45+(i%5)*.32,.18+Math.floor(i/5)*.23,4+Math.sin(i*2.4)*.56]} scale={.55+(i%4)*.19} color={i%2?'#4b4743':'#625a50'}/>)}{labels&&<Text font={LABEL_FONT} position={[2.2,1.9,4]} fontSize={.24} color="#e7a17f" anchorX="center">SIMULATED ROCKFALL</Text>}</group>
}
export function VentilationHazard({active,labels,animate=true}:{active:boolean;labels:boolean;animate?:boolean}) {
  const {detail}=useEquipmentFinish(),seg=detail?48:28,q=detail?'d':'p',paint=active?'#97574a':'#b28a3c'
  const rotor=useRef<THREE.Group>(null)
  useFrame((_,dt)=>{if(rotor.current&&!active&&animate)rotor.current.rotation.z+=Math.min(dt,.05)*9})
  const housing=()=>lathe([[.65,-.25],[.75,-.25],[.78,-.21],[.78,-.15],[.75,-.13],[.73,.13],[.78,.15],[.78,.21],[.75,.25],[.65,.25],[.65,-.25]],seg).rotateX(Math.PI/2)
  const impeller=()=>batch(Array.from({length:7},(_,i)=>loft([airfoilRing(.11,.11,.055,.50,0),airfoilRing(.24,.21,.06,.58,.03),airfoilRing(.44,.23,.045,.42,.075),airfoilRing(.61,.15,.027,.30,.11)]).rotateZ(i*Math.PI*2/7)))
  const guard=()=>batch([-.40,-.20,0,.20,.40].flatMap(y=>{const half=Math.sqrt(.64*.64-y*y);return [placedBox([half*2,.017,.024],[0,y,.265]),placedBox([.017,half*2,.024],[y,0,.265])]}))
  return <group position={[0,1.2,-4.8]}>
    <Block p={[0,-.91,0]} s={[1.65,.23,.8]} c="#737d83" surface="weathered" bevel={.025}/>
    {[-.57,.57].map(x=><Block key={x} p={[x,-1.1125,0]} s={[.25,.175,.70]} c="#596168" surface="weathered" bevel={.009}/>)}
    <GeneratedMesh shapeKey={'fan-shell'+q} make={housing} color={paint} surface="paint" side={THREE.DoubleSide}/>
    <Cylinder p={[0,0,-.18]} radius={.235} length={.30} c="#59636a" surface="steel" r={[Math.PI/2,0,0]} sides={seg}/>
    <group ref={rotor}><GeneratedMesh shapeKey="fan-airfoil" make={impeller} color="#a7afb4" surface="steel"/><GeneratedMesh shapeKey={'fan-hub'+q} make={()=>lathe([[0,-.05],[.16,-.05],[.19,0],[.17,.10],[.11,.16],[0,.17]],seg).rotateX(Math.PI/2)} color="#7c878d" surface="steel"/></group>
    <GeneratedMesh shapeKey="fan-guard" make={guard} color="#777f83" surface="steel"/>
    <EquipmentDetail>{[-1,1].map(side=><GeneratedMesh key={side} shapeKey={'fan-bolts'+side} make={()=>boltRing(.713,12,side*.247,.028)} color="#a5acb0" surface="steel"/>)}{[-.55,.55].map(x=><Block key={x} p={[x,-.69,0]} s={[.13,.35,.41]} c="#626b71" surface="weathered" bevel={.02}/>)}</EquipmentDetail>
    {labels&&<Text font={LABEL_FONT} position={[0,1.25,0]} fontSize={.22} color={active?'#e78b75':'#c2cdd6'} anchorX="center">{active?'FAN 03 FAILED':'FAN 03'}</Text>}
  </group>
}
/* M11 wall waypoints and infrastructure */
