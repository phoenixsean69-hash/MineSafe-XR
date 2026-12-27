// M09C equipment detail
import { EquipmentMaterial, EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { LABEL_FONT } from './labelFont'
import { Rock } from './environment'
import { Block, Cylinder } from './assetParts'
export function FireHazard({active,labels,animate=true}:{active:boolean;labels:boolean;animate?:boolean}) {
  const flames=useRef<THREE.Group>(null), smoke=useRef<THREE.Group>(null), time=useRef(0)
  useFrame((_,dt)=>{if(!active)return;if(animate)time.current+=Math.min(dt,.05);const t=time.current;flames.current?.children.forEach((m,i)=>{m.scale.y=.8+.24*Math.sin(t*7+i*1.7);m.rotation.z=.16*Math.sin(t*4+i)});smoke.current?.children.forEach((m,i)=>{const f=(t*.32+i/7)%1;m.position.set(Math.sin(i*2+t*.8)*(.12+f*.35),1.05+f*1.8,Math.cos(i*2+t*.6)*.25);m.scale.setScalar(.35+f*.55);(m as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>).material.opacity=.24*(1-f)})})
  if(!active)return null
  return <group position={[2.7,.45,4]}><group ref={flames}>{Array.from({length:5},(_,i)=><mesh key={i} position={[(i-2)*.13,.35+(i%2)*.12,Math.sin(i)*.16]}><coneGeometry args={[.22,.90+(i%3)*.18,8]}/><meshBasicMaterial color={i%2?'#ffbf53':'#e55c24'} transparent opacity={.86} depthWrite={false}/></mesh>)}</group><group ref={smoke}>{Array.from({length:7},(_,i)=><mesh key={i}><icosahedronGeometry args={[.6,0]}/><meshBasicMaterial color="#60656b" transparent opacity={.12} depthWrite={false}/></mesh>)}</group><pointLight color="#ff8135" intensity={2.5} distance={4}/>{labels&&<Text font={LABEL_FONT} position={[0,2.9,0]} fontSize={.24} color="#f3a18a" anchorX="center">SIMULATED FIRE</Text>}</group>
}
export function RockfallHazard({active,labels}:{active:boolean;labels:boolean}) {
  if(!active)return null
  return <group>{Array.from({length:14},(_,i)=><Rock key={i} position={[1.45+(i%5)*.32,.18+Math.floor(i/5)*.23,4+Math.sin(i*2.4)*.56]} scale={.55+(i%4)*.19} color={i%2?'#4b4743':'#625a50'}/>)}{labels&&<Text font={LABEL_FONT} position={[2.2,1.9,4]} fontSize={.24} color="#e7a17f" anchorX="center">SIMULATED ROCKFALL</Text>}</group>
}
export function VentilationHazard({active,labels,animate=true}:{active:boolean;labels:boolean;animate?:boolean}) {
  const {detail}=useEquipmentFinish()
  const rotor=useRef<THREE.Group>(null)
  useFrame((_,dt)=>{if(rotor.current&&!active&&animate)rotor.current.rotation.z+=Math.min(dt,.05)*9})
  return <group position={[0,1.2,-4.8]}>
    <Block p={[0,-.91,0]} s={[1.65,.23,.8]} c="#737d83" surface="weathered" bevel={.025}/>
    <mesh rotation={[Math.PI/2,0,0]} castShadow receiveShadow><cylinderGeometry args={[.75,.75,.36,detail?36:24,1,true]}/><EquipmentMaterial surface="paint" color={active?'#97574a':'#b28a3c'} roughness={.72} side={THREE.DoubleSide}/></mesh>
    {[-.18,.18].map(z=><mesh key={z} position={[0,0,z]}><torusGeometry args={[.68,.085,8,detail?36:24]}/><EquipmentMaterial surface="weathered" color={active?'#97574a':'#b28a3c'}/></mesh>)}
    <Cylinder p={[0,0,-.15]} radius={.65} length={.20} c="#263038" r={[Math.PI/2,0,0]} sides={24}/>
    <group ref={rotor}>{Array.from({length:7},(_,i)=><group key={i} rotation={[0,0,i*Math.PI*2/7]}><Block p={[.31,0,.02]} s={[.49,.15,.065]} c="#8e979b" surface="steel" bevel={.02} r={[0,0,.34]}/></group>)}</group>
    <Cylinder p={[0,0,.13]} radius={.12} length={.19} c="#89969d" surface="steel" r={[Math.PI/2,0,0]}/>
    <EquipmentDetail>
      {Array.from({length:8},(_,i)=><Cylinder key={i} p={[.695*Math.cos(i*Math.PI/4),.695*Math.sin(i*Math.PI/4),.265]} radius={.035} length={.035} sides={6} c="#a5acb0" surface="steel" r={[Math.PI/2,0,0]}/>)}
      {[-.55,.55].map(x=><Block key={x} p={[x,-.69,0]} s={[.13,.35,.41]} c="#626b71" surface="weathered" bevel={.02}/>)}
    </EquipmentDetail>
    {[-.36,-.18,0,.18,.36].map(y=><Block key={y} p={[0,y,.15]} s={[1.12,.018,.025]} c="#6b7479"/>)}
    {labels&&<Text font={LABEL_FONT} position={[0,1.25,0]} fontSize={.22} color={active?'#e78b75':'#c2cdd6'} anchorX="center">{active?'FAN 03 FAILED':'FAN 03'}</Text>}
  </group>
}
