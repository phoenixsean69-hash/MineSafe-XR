// M09C equipment detail
import { EquipmentMaterial, EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import type { ViewStyle } from '../../types'
import { LABEL_FONT } from './labelFont'
import { Block, Cylinder, Beam, type Vec } from './assetParts'

export function Worker({position,viewStyle}: {position:Vec;viewStyle:ViewStyle}) {
  const w=viewStyle==='wireframe', cover='#d87624', boot='#242c32', reflective='#e7e2c8'
  const body=useRef<THREE.Group>(null), left=useRef<THREE.Group>(null), right=useRef<THREE.Group>(null), armL=useRef<THREE.Group>(null), armR=useRef<THREE.Group>(null)
  const last=useRef<Vec>([...position]), gait=useRef(0), idle=useRef(0)
  useFrame((_,dt)=>{const dx=position[0]-last.current[0], dz=position[2]-last.current[2]; const d=Math.hypot(dx,dz); if(d>0.00001){gait.current+=d*9;idle.current=0;if(body.current)body.current.rotation.y=Math.atan2(dx,dz)}else idle.current+=dt;last.current=[...position];const stride=idle.current<.24?Math.sin(gait.current)*.48*Math.max(0,1-idle.current/.24):0;if(left.current)left.current.rotation.x=stride;if(right.current)right.current.rotation.x=-stride;if(armL.current)armL.current.rotation.x=-stride*.72;if(armR.current)armR.current.rotation.x=stride*.72})
  return <group position={position}><group ref={body}>
    <Cylinder p={[0,1.16,0]} radius={.20} top={.245} length={.48} c={cover} w={w}/>
    <Block p={[0,.89,0]} s={[.40,.20,.28]} c={cover} w={w}/>
    <Block p={[0,1.23,.19]} s={[.42,.065,.025]} c={reflective} w={w}/>
    <Block p={[0,1.23,-.19]} s={[.42,.065,.025]} c={reflective} w={w}/>
    <Block p={[0,.99,0]} s={[.43,.06,.34]} c={boot} w={w}/>
    <Block p={[0,1.15,-.24]} s={[.22,.27,.12]} c="#3d4447" w={w}/>
    <mesh position={[0,1.54,0]} castShadow><sphereGeometry args={[.16,12,8]}/><meshStandardMaterial color="#8d6246" roughness={.85} wireframe={w}/></mesh>
    <mesh position={[0,1.65,0]} castShadow><sphereGeometry args={[.225,16,8,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#e8bc47" roughness={.58} wireframe={w}/></mesh>
    <Cylinder p={[0,1.65,.025]} radius={.245} length={.045} c="#e8bc47" w={w}/>
    <Block p={[0,1.73,.195]} s={[.12,.09,.09]} c={boot} w={w}/>
    <Block p={[0,1.73,.244]} s={[.08,.065,.012]} c="#e9e1bc" w={w}/>
    {([-1,1] as const).map(side=><group key={side} ref={side<0?left:right} position={[side*.115,.84,0]}>
      <Cylinder p={[0,-.20,0]} radius={.102} top={.115} length={.37} c={cover} w={w}/>
      <Cylinder p={[0,-.56,0]} radius={.085} top={.10} length={.34} c={cover} w={w}/>
      <Cylinder p={[0,-.48,0]} radius={.103} length={.06} c={reflective} w={w}/>
      <Block p={[0,-.78,.035]} s={[.19,.12,.29]} c={boot} w={w}/>
    </group>)}
    {([-1,1] as const).map(side=><group key={side} ref={side<0?armL:armR} position={[side*.27,1.38,0]} rotation={[0,0,side*.12]}>
      <Cylinder p={[0,-.14,0]} radius={.082} top={.10} length={.28} c={cover} w={w}/>
      <Cylinder p={[0,-.36,.02]} radius={.07} top={.08} length={.22} c={cover} w={w}/>
      <Cylinder p={[0,-.29,.01]} radius={.084} length={.055} c={reflective} w={w}/>
      <Block p={[0,-.49,.02]} s={[.12,.13,.12]} c={boot} w={w}/>
    </group>)}
  </group></group>
}

export function Loader({position,viewStyle}: {position:Vec;viewStyle:ViewStyle}) {
  const {detail}=useEquipmentFinish()
  const w=viewStyle==='wireframe', gold='#c68b28', dark='#263038', steel='#69717a'
  const sideShape=useMemo(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.76,0);s.lineTo(.05,.52);s.lineTo(-.12,.52);s.closePath();return s},[])
  return <group position={position}>
    <Block p={[-.72,.61,0]} s={[1.65,.54,1.25]} c={gold} surface="paint" bevel={.035} w={w}/><Block p={[.74,.59,0]} s={[1.25,.47,1.18]} c={gold} surface="paint" bevel={.035} w={w}/>
    <Cylinder p={[.02,.62,0]} radius={.20} length={.55} c={dark} r={[0,0,Math.PI/2]} w={w}/>
    <Block p={[-1.02,.99,0]} s={[.9,.44,1.16]} c={gold} surface="paint" bevel={.035} w={w}/>
    {Array.from({length:7},(_,i)=><Block key={i} p={[-1.48,.89+i*.045,0]} s={[.02,.019,.84]} c={dark} w={w}/>)}
    <Block p={[-.34,1.05,0]} s={[.78,.20,1.02]} c={gold} surface="paint" bevel={.035} w={w}/>
    <Block p={[-.34,1.46,0]} s={[.85,.08,1.08]} c={gold} surface="paint" bevel={.035} w={w}/>
    {[-.73,.06].flatMap(x=>[-.48,.48].map(z=><Block key={`${x}/${z}`} p={[x,1.25,z]} s={[.07,.38,.07]} c={dark} w={w}/>))}
    <Block p={[-.34,1.25,.46]} s={[.66,.30,.035]} c="#344955" w={w}/><Block p={[.035,1.25,0]} s={[.035,.30,.83]} c="#354b56" w={w}/>
    {[-1.0,.88].flatMap(x=>[-.65,.65].map(z=><group key={`${x}/${z}`} position={[x,.43,z]}>
      <Cylinder p={[0,0,0]} radius={.43} length={.34} c="#1a2024" r={[Math.PI/2,0,0]} sides={detail?28:16} w={w}/>
      <Cylinder p={[0,0,Math.sign(z)*.18]} radius={.23} length={.045} c={steel} surface="steel" r={[Math.PI/2,0,0]} w={w}/>
      <Cylinder p={[0,0,Math.sign(z)*.21]} radius={.10} length={.045} c={dark} r={[Math.PI/2,0,0]} w={w}/>
      {Array.from({length:detail?20:12},(_,i)=><group key={i} rotation={[0,0,i*Math.PI*2/(detail?20:12)]}><Block p={[0,.423,0]} s={[detail ? .09 : .13,.035,.30]} c="#30373b" w={w}/></group>)}
    </group>))}
    <EquipmentDetail>
      {[-1,1].map(side=><group key={side}>
        <Block p={[-1.02,.92,side*.59]} s={[.72,.30,.026]} c={gold} surface="paint" bevel={.012} w={w}/>
        {Array.from({length:5},(_,i)=><Block key={i} p={[-1.02,.81+i*.047,side*.609]} s={[.52,.017,.014]} c={dark} w={w}/>)}
        <Block p={[-.64,.70,side*.71]} s={[.38,.065,.20]} c="#b4b8ba" surface="tread" w={w}/>
        <Beam a={[-.69,.96,side*.53]} b={[-.69,1.36,side*.53]} radius={.022} c={steel} surface="steel" w={w}/>
        <Beam a={[.66,.79,side*.43]} b={[1.12,.53,side*.43]} radius={.077} c={gold} surface="paint" w={w}/>
        <Block p={[-1.48,.69,side*.43]} s={[.045,.105,.16]} c="#893e34" bevel={.015} w={w}/>
      </group>)}
      <Cylinder p={[-1.27,1.24,-.38]} radius={.065} length={.19} c={dark} surface="weathered" w={w}/>
    </EquipmentDetail>
    {[-.46,.46].map(z=><group key={z}><Beam a={[.30,.86,z]} b={[1.59,.37,z]} radius={.105} c={gold} surface="paint" w={w}/><Beam a={[.48,1.00,z]} b={[1.44,.48,z]} radius={.055} c={steel} surface="steel" w={w}/><Block p={[1.1,.88,z]} s={[.18,.12,.14]} c="#f1e1b7" w={w}/></group>)}
    <group position={[1.43,.09,0]}><Block p={[.28,.03,0]} s={[.90,.06,1.32]} c={steel} surface="steel" bevel={.012} w={w}/><Block p={[-.035,.24,0]} s={[.08,.48,1.32]} c={gold} surface="paint" bevel={.035} w={w} r={[0,0,-.10]}/>
      {[-.66,.66].map(z=><mesh key={z} position={[0,0,z]}><shapeGeometry args={[sideShape]}/><EquipmentMaterial surface="paint" color={gold} side={THREE.DoubleSide} wireframe={w}/></mesh>)}
      <EquipmentDetail>{[-.64,.64].map(z=><Beam key={z} a={[.03,.51,z]} b={[.73,.055,z]} radius={.034} c={steel} surface="weathered" w={w}/>)}</EquipmentDetail>
      {Array.from({length:5},(_,i)=><Block key={i} p={[.76,.018,(i-2)*.25]} s={[.19,.07,.13]} c={steel} surface="steel" bevel={.012} w={w}/>)}</group>
  </group>
}

export function Refuge({position,viewStyle='solid',label='REFUGE 2'}:{position:Vec;viewStyle?:ViewStyle;label?:string}) {
  const w=viewStyle==='wireframe'
  return <group position={position}>
    <Block p={[0,-.87,0]} s={[2.25,.20,1.43]} c="#303940" surface="weathered" bevel={.015} w={w}/>
    <Block p={[0,0,0]} s={[2.12,1.93,1.32]} c="#b1b6b6" surface="paint" bevel={.015} w={w}/>
    <Block p={[0,.99,0]} s={[1.96,.14,1.21]} c="#81898e" surface="steel" bevel={.015} w={w}/>
    {[-.96,.96].map(x=><Block key={x} p={[x,0,.69]} s={[.10,1.90,.09]} c="#5b666e" surface="steel" bevel={.015} w={w}/>)}
    <Block p={[-.30,-.08,.69]} s={[.91,1.55,.08]} c="#4b5962" surface="paint" bevel={.015} w={w}/><Block p={[-.30,.18,.74]} s={[.33,.30,.035]} c="#25343d" w={w}/>
    <Block p={[.04,-.15,.77]} s={[.07,.26,.07]} c="#b7c1c4" surface="steel" bevel={.015} w={w}/>
    <Block p={[.63,-.08,.69]} s={[.52,.68,.08]} c="#68747c" surface="steel" bevel={.015} w={w}/>
    {Array.from({length:6},(_,i)=><Block key={i} p={[.63,-.32+i*.095,.74]} s={[.44,.025,.025]} c="#30383c" w={w}/>)}
    <Block p={[0,.81,.69]} s={[1.80,.24,.06]} c="#276149" w={w}/>
    <EquipmentDetail>
      {[-1,1].map(side=><group key={side}>
        {[-.77,0,.77].map(x=><Block key={x} p={[x,0,side*.672]} s={[.035,1.76,.025]} c="#7d8589" surface="steel" w={w}/>)}
        <Block p={[side*1.065,.1,0]} s={[.025,.72,.67]} c="#81898e" surface="steel" bevel={.012} w={w}/>
        {Array.from({length:5},(_,i)=><Block key={i} p={[side*1.083,-.14+i*.105,0]} s={[.02,.025,.52]} c="#343e45" w={w}/>)}
      </group>)}
      {[-.63,-.40,.38].map(y=><Block key={y} p={[-.77,y,.752]} s={[.085,.11,.055]} c="#969fa3" surface="steel" w={w}/>)}
      <Block p={[.80,.56,.736]} s={[.18,.12,.045]} c="#b4b0a0" bevel={.012} w={w}/>
    </EquipmentDetail>
    <Text font={LABEL_FONT} position={[0,.81,.731]} fontSize={.15} color="#f2f4eb" anchorX="center">{label}</Text>
    <Block p={[0,-.86,.90]} s={[1.0,.12,.38]} c="#858e91" surface="tread" bevel={.015} w={w}/>
  </group>
}
