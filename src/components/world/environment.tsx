// M09C equipment detail
import { EquipmentMaterial, EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
export { TunnelSection } from './tunnel'

export function Rock({ position, scale = 1, color = '#34383b' }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <mesh position={position} scale={scale} rotation={[0.3, 0.5, 0.2]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

export function VentDuct({ start, length, axis = 'x' }: { start: [number, number, number]; length: number; axis?: 'x' | 'z' }) {
  const {detail}=useEquipmentFinish()
  const tubeRotation: [number,number,number]=axis==='x'?[0,0,Math.PI/2]:[Math.PI/2,0,0]
  const ringRotation: [number,number,number]=axis==='x'?[0,Math.PI/2,0]:[0,0,0]
  const at=(offset:number):[number,number,number]=>axis==='x'?[offset,0,0]:[0,0,offset]
  const sides=detail?28:18, rings=Math.max(1,Math.min(90,Math.floor(length/1.2)))
  return <group position={start}>
    <mesh rotation={tubeRotation} castShadow receiveShadow>
      <cylinderGeometry args={[.34,.34,length,sides,1,true]}/>
      <EquipmentMaterial surface="steel" color="#a4aaad" metalness={.45} roughness={.62} side={2}/>
    </mesh>
    <mesh rotation={tubeRotation}>
      <cylinderGeometry args={[.315,.315,length,sides,1,true]}/>
      <EquipmentMaterial color="#343a3e" roughness={.92} side={2}/>
    </mesh>
    {Array.from({length:rings},(_,i)=><mesh key={i} position={at(-length/2+(i+.5)*length/rings)} rotation={ringRotation}>
      <torusGeometry args={[.346,.024,6,sides]}/><EquipmentMaterial surface="weathered" color="#a5a9a7" roughness={.64}/>
    </mesh>)}
    {[-1,1].map(side=><group key={side} position={at(side*length/2)} rotation={ringRotation}>
      <mesh><ringGeometry args={[.314,.377,sides]}/><EquipmentMaterial surface="steel" color="#b0b6b8" side={2}/></mesh>
      <mesh><torusGeometry args={[.355,.028,8,sides]}/><EquipmentMaterial surface="steel" color="#a1a5a6" metalness={.6} roughness={.45}/></mesh>
      <EquipmentDetail>{Array.from({length:6},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/3)*.357,Math.sin(i*Math.PI/3)*.357,side*.022]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.018,.018,.025,6]}/><EquipmentMaterial surface="steel" color="#7d8589"/></mesh>)}</EquipmentDetail>
    </group>)}
  </group>
}

export function Lamp({ position }: { position: [number, number, number] }) {
  const {wireframe}=useEquipmentFinish()
  return <group position={position}>
    <mesh position={[0,.032,0]} castShadow><boxGeometry args={[.49,.12,.21]}/><EquipmentMaterial surface="paint" color="#797f81"/></mesh>
    <mesh position={[0,-.046,0]}><boxGeometry args={[.42,.035,.155]}/><meshStandardMaterial color="#e7d58a" emissive="#e7d58a" emissiveIntensity={wireframe?0:3} wireframe={wireframe}/></mesh>
    <EquipmentDetail>
      {[-.19,.19].map(x=><mesh key={x} position={[x,.13,0]}><boxGeometry args={[.055,.09,.22]}/><EquipmentMaterial surface="steel" color="#a0a6a9"/></mesh>)}
      {[-.14,0,.14].map(x=><mesh key={x} position={[x,-.07,0]}><boxGeometry args={[.012,.016,.18]}/><EquipmentMaterial surface="steel" color="#737b81"/></mesh>)}
    </EquipmentDetail>
    <pointLight position={[0,-.2,0]} intensity={7} distance={4.5} color="#f1dda0"/>
  </group>
}
