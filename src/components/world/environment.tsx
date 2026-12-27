// M10 advanced parametric assets
import * as THREE from 'three'
import { EquipmentMaterial,EquipmentDetail,useEquipmentFinish } from './EquipmentMaterials'
import { GeneratedMesh,loft,lathe,batch,boltRing,placedBox,tube } from './AdvancedAssetGeometry'
import { chamferRing } from './assetMeshData'
import { MineSurfaceMaterial,applyProjectedUVs } from './surfaceMaterials'
import { useMemo,useEffect } from 'react'
import type { Vec } from './assetParts'
export { TunnelSection } from './tunnel'

export function Rock({position,scale=1,color='#34383b'}:{position:Vec;scale?:number;color?:string}) {
  const {detail,textures,wireframe}=useEquipmentFinish()
  const seed=position[0]*13.1+position[2]*19.7+position[1]*7.3
  const geometry=useMemo(()=>{const g=new THREE.IcosahedronGeometry(.45,detail?3:1),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.19*Math.sin(x*19+y*13+seed)*Math.cos(z*15-seed)+.11*Math.cos(y*29-z*18+seed);p.setXYZ(i,x*r*1.15,y*r*.78,z*r)}g.computeVertexNormals();applyProjectedUVs(g,.85);return g},[detail,seed])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh geometry={geometry} position={position} scale={scale} rotation={[.3,.5,.2]} castShadow receiveShadow>{textures&&!wireframe?<MineSurfaceMaterial surface="rock"/>:<meshStandardMaterial color={color} roughness={1} wireframe={wireframe}/>}</mesh>
}
export function VentDuct({start,length,axis='x'}:{start:Vec;length:number;axis?:'x'|'z'}) {
  const {detail}=useEquipmentFinish(),s=detail?36:20,n=Math.max(1,Math.min(90,Math.floor(length/1.2))),key=`${length}/${s}`
  const flange=Math.min(.035,length*.2),half=length/2
  const shell=()=>lathe([[.315,-half],[.375,-half],[.375,-half+flange],[.34,-half+flange],[.34,half-flange],[.375,half-flange],[.375,half],[.315,half],[.315,-half]],s).rotateX(Math.PI/2)
  const bands=()=>batch(Array.from({length:n},(_,i)=>new THREE.TorusGeometry(.344,.022,detail?8:5,s).translate(0,0,-half+(i+.5)*length/n)))
  return <group position={start} rotation={axis==='x'?[0,Math.PI/2,0]:[0,0,0]}>
    <GeneratedMesh shapeKey={key} make={shell} color="#a4aaad" surface="steel" side={THREE.DoubleSide}/>
    <GeneratedMesh shapeKey={key} make={bands} color="#92999d" surface="weathered"/>
    <EquipmentDetail>{[-1,1].map(side=><GeneratedMesh key={side} shapeKey={key+'/'+side} make={()=>boltRing(.355,8,side*half,.018)} color="#92999d" surface="steel"/>)}</EquipmentDetail>
  </group>
}
export function Lamp({position}:{position:Vec}) {
  const {wireframe,detail}=useEquipmentFinish()
  return <group position={position}>
    <GeneratedMesh shapeKey="lamp-housing" make={()=>loft([chamferRing(-.255,-.04,.07,.075,.018),chamferRing(-.225,-.055,.088,.112,.025),chamferRing(.225,-.055,.088,.112,.025),chamferRing(.255,-.04,.07,.075,.018)])} color="#858b8c" surface="paint"/>
    <mesh position={[0,-.069,0]}><boxGeometry args={[.42,.026,.15]}/><meshStandardMaterial color="#e7d58a" emissive="#e7d58a" emissiveIntensity={wireframe?0:2.5} wireframe={wireframe}/></mesh>
    <EquipmentDetail>
      <GeneratedMesh shapeKey="lamp-cage" make={()=>batch([-.17,0,.17].map(x=>tube([[x,-.035,-.105],[x,-.098,-.081],[x,-.104,.081],[x,-.035,.105]],.009,true)))} color="#81898e" surface="steel"/>
      <GeneratedMesh shapeKey="lamp-mount" make={()=>batch([-.19,.19].map(x=>placedBox([.055,.09,.20],[x,.13,0])))} color="#969fa5" surface="steel"/>
    </EquipmentDetail>
    {!wireframe&&<pointLight position={[0,-.2,0]} intensity={detail?7:5} distance={4.5} color="#f1dda0"/>}
  </group>
}
