// M09C equipment detail
import { EquipmentMaterial, EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import type { ViewStyle } from '../../types'
import { LABEL_FONT } from './labelFont'
import { Block, Cylinder, Beam, type Vec } from './assetParts'
import { GeneratedMesh,loft,lathe,batch,placedBox,boltRing,tube } from './AdvancedAssetGeometry'
import { chamferRing } from './assetMeshData'

export function Worker({position,viewStyle}: {position:Vec;viewStyle:ViewStyle}) {
  const w=viewStyle==='wireframe', cover='#d87624', boot='#242c32', reflective='#e7e2c8'
  const body=useRef<THREE.Group>(null), left=useRef<THREE.Group>(null), right=useRef<THREE.Group>(null), armL=useRef<THREE.Group>(null), armR=useRef<THREE.Group>(null)
  const last=useRef<Vec>([...position]), gait=useRef(0), idle=useRef(0)
  useFrame((_,dt)=>{const dx=position[0]-last.current[0], dz=position[2]-last.current[2]; const d=Math.hypot(dx,dz); if(d>0.00001){gait.current+=d*9;idle.current=0;if(body.current)body.current.rotation.y=Math.atan2(dx,dz)}else idle.current+=dt;last.current=[...position];const stride=idle.current<.24?Math.sin(gait.current)*.48*Math.max(0,1-idle.current/.24):0;if(left.current)left.current.rotation.x=stride;if(right.current)right.current.rotation.x=-stride;if(armL.current)armL.current.rotation.x=-stride*.72;if(armR.current)armR.current.rotation.x=stride*.72})
  return <group position={position}><group ref={body}>
    <GeneratedMesh shapeKey="worker-torso" make={()=>loft([chamferRing(.95,-.14,.14,.19,.065),chamferRing(1.13,-.155,.155,.21,.07),chamferRing(1.36,-.145,.145,.255,.07),chamferRing(1.42,-.09,.10,.16,.055)]).rotateZ(Math.PI/2).rotateY(Math.PI/2)} color={cover} wireframe={w}/>
    <Block p={[0,.89,0]} s={[.40,.20,.28]} c={cover} w={w}/>
    <Block p={[0,1.23,.19]} s={[.42,.065,.025]} c={reflective} w={w}/>
    <Block p={[0,1.23,-.19]} s={[.42,.065,.025]} c={reflective} w={w}/>
    <Block p={[0,.99,0]} s={[.43,.06,.34]} c={boot} w={w}/>
    <Block p={[0,1.15,-.24]} s={[.22,.27,.12]} c="#3d4447" w={w}/>
    <mesh position={[0,1.54,0]} castShadow><sphereGeometry args={[.16,24,16]}/><meshStandardMaterial color="#8d6246" roughness={.85} wireframe={w}/></mesh>
    <mesh position={[0,1.65,0]} castShadow><sphereGeometry args={[.225,28,14,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#e8bc47" roughness={.58} wireframe={w}/></mesh>
    <Cylinder p={[0,1.65,.025]} radius={.245} length={.045} c="#e8bc47" w={w}/>
    <Block p={[0,1.73,.195]} s={[.12,.09,.09]} c={boot} w={w}/>
    <Block p={[0,1.73,.244]} s={[.08,.065,.012]} c="#e9e1bc" w={w}/>
    {([-1,1] as const).map(side=><group key={side} ref={side<0?left:right} position={[side*.115,.84,0]}>
      <GeneratedMesh shapeKey="worker-thigh" make={()=>lathe([[0,-.385],[.087,-.385],[.103,-.30],[.112,-.16],[.115,-.05],[.093,.015],[0,.015]],18)} color={cover} wireframe={w}/>
      <GeneratedMesh shapeKey="worker-shin" make={()=>lathe([[0,-.735],[.084,-.735],[.092,-.66],[.105,-.52],[.100,-.40],[0,-.385]],18)} color={cover} wireframe={w}/>
      <Cylinder p={[0,-.48,0]} radius={.103} length={.06} c={reflective} w={w}/>
      <Block p={[0,-.78,.035]} s={[.19,.12,.29]} c={boot} bevel={.025} w={w}/>
    </group>)}
    {([-1,1] as const).map(side=><group key={side} ref={side<0?armL:armR} position={[side*.27,1.38,0]} rotation={[0,0,side*.12]}>
      <GeneratedMesh shapeKey="worker-upper-arm" make={()=>lathe([[0,-.285],[.075,-.285],[.095,-.17],[.105,-.07],[.083,.02],[0,.02]],16)} color={cover} wireframe={w}/>
      <GeneratedMesh shapeKey="worker-forearm" make={()=>lathe([[0,-.46],[.064,-.46],[.073,-.39],[.083,-.28],[0,-.28]],16)} p={[0,0,.02]} color={cover} wireframe={w}/>
      <Cylinder p={[0,-.29,.01]} radius={.084} length={.055} c={reflective} w={w}/>
      <Block p={[0,-.49,.02]} s={[.12,.13,.12]} c={boot} w={w}/>
    </group>)}
  </group></group>
}

export function Loader({position,viewStyle}: {position:Vec;viewStyle:ViewStyle}) {
  const {detail}=useEquipmentFinish(),w=viewStyle==='wireframe',gold='#c68b28',dark='#263038',steel='#9ba3a7',q=detail?'d':'p',seg=detail?40:24
  const hull=(front:boolean)=>loft((front?[[.15,.43,.77,.43,.06],[.26,.31,.82,.55,.08],[1.07,.31,.82,.58,.09],[1.28,.40,.70,.46,.08]]:[[-1.55,.49,.91,.50,.09],[-1.43,.33,1.10,.61,.09],[-.83,.31,1.10,.61,.10],[-.40,.34,.87,.57,.08],[-.13,.43,.76,.42,.06]]).map(a=>chamferRing(a[0],a[1],a[2],a[3],a[4])))
  const tyre=()=>lathe([[.23,-.19],[.31,-.19],[.40,-.155],[.43,-.095],[.43,.095],[.40,.155],[.31,.19],[.23,.19],[.23,-.19]],seg).rotateX(Math.PI/2)
  const rim=()=>lathe([[0,-.025],[.10,-.025],[.12,-.045],[.205,-.045],[.23,-.025],[.23,.024],[.15,.024],[.12,.045],[0,.045]],seg).rotateX(Math.PI/2)
  const treads=()=>batch(Array.from({length:(detail?24:16)*2},(_,i)=>{const n=detail?24:16,side=i%2?1:-1,a=Math.floor(i/2)*2*Math.PI/n+side*.04;return new THREE.BoxGeometry(detail?.085:.125,.045,.155).rotateY(side*.33).translate(0,.426,side*.082).rotateZ(a)}))
  const bucket=()=>{const s=new THREE.Shape();s.moveTo(-.08,.49);s.quadraticCurveTo(-.16,.12,.06,.035);s.quadraticCurveTo(.28,-.015,.82,.02);s.lineTo(.82,.075);s.quadraticCurveTo(.28,.047,.10,.10);s.quadraticCurveTo(-.08,.18,-.025,.49);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:1.27,bevelEnabled:false,curveSegments:detail?16:8}).translate(0,0,-.635)}
  const cheek=()=>{const s=new THREE.Shape();s.moveTo(-.08,.49);s.quadraticCurveTo(-.16,.12,.06,.035);s.lineTo(.82,.02);s.quadraticCurveTo(.56,.13,.27,.32);s.lineTo(.04,.49);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.045,bevelEnabled:false,curveSegments:detail?12:6}).translate(0,0,-.0225)}
  return <group position={position}>
    <GeneratedMesh shapeKey="rear" make={()=>hull(false)} color={gold} surface="paint" wireframe={w}/>
    <GeneratedMesh shapeKey="front" make={()=>hull(true)} color={gold} surface="paint" wireframe={w}/>
    <Cylinder p={[0,.61,0]} radius={.19} length={.44} c={dark} surface="steel" r={[0,0,Math.PI/2]} sides={seg} w={w}/>
    <Block p={[-.36,.92,0]} s={[.73,.12,1.04]} c={gold} surface="paint" bevel={.025} w={w}/>
    <GeneratedMesh shapeKey="roof" make={()=>loft([chamferRing(-.80,1.40,1.48,.49,.025),chamferRing(-.72,1.38,1.50,.54,.035),chamferRing(.03,1.38,1.50,.54,.035),chamferRing(.10,1.40,1.48,.49,.025)])} color={gold} surface="paint" wireframe={w}/>
    {[-1,1].map(side=><group key={side}>
      <Beam a={[-.71,.96,side*.46]} b={[-.72,1.40,side*.46]} radius={.034} c={dark} w={w}/><Beam a={[.02,.96,side*.46]} b={[-.06,1.40,side*.46]} radius={.036} c={dark} w={w}/>
      <Block p={[-.37,1.13,side*.465]} s={[.59,.28,.018]} c="#425765" metal={.3} w={w}/>
      <GeneratedMesh shapeKey={'grille'+side} make={()=>batch(Array.from({length:9},(_,i)=>placedBox([.63,.022,.024],[-1.02,.62+i*.045,side*.616])))} color={dark} wireframe={w}/>
      <Block p={[-.55,.66,side*.68]} s={[.36,.06,.16]} c={steel} surface="tread" w={w}/>
      <GeneratedMesh shapeKey={'arm'+side} make={()=>loft([chamferRing(.26,.72,.98,.075,.025),chamferRing(.57,.67,.94,.085,.025),chamferRing(1.32,.30,.54,.075,.02),chamferRing(1.58,.27,.43,.065,.02)])} p={[0,0,side*.46]} color={gold} surface="paint" wireframe={w}/>
      <Beam a={[.34,.91,side*.36]} b={[.96,.67,side*.36]} radius={.08} c={gold} surface="paint" w={w}/><Beam a={[.96,.67,side*.36]} b={[1.45,.43,side*.36]} radius={.045} c={steel} surface="steel" w={w}/>
      <Cylinder p={[1.5,.37,side*.46]} radius={.096} length={.20} c={steel} surface="steel" r={[Math.PI/2,0,0]} sides={seg} w={w}/>
      <Block p={[1.16,.80,side*.42]} s={[.12,.10,.17]} c="#dedbc4" bevel={.014} w={w}/>
      <EquipmentDetail><GeneratedMesh shapeKey={'hose'+side} make={()=>tube([[-.18,.78,side*.25],[.03,.93,side*.28],[.27,.88,side*.32],[.45,.78,side*.36]],.026,true)} color="#20282b" wireframe={w}/><Block p={[-1.49,.79,side*.42]} s={[.045,.08,.14]} c="#973f32" bevel={.014} w={w}/></EquipmentDetail>
    </group>)}
    <Block p={[.002,1.15,0]} s={[.025,.28,.80]} c="#405663" metal={.3} w={w}/><Block p={[-.52,1.04,0]} s={[.26,.16,.36]} c={dark} bevel={.035} w={w}/>
    {[-1,.88].flatMap(x=>[-.65,.65].map(z=><group key={`${x}/${z}`} position={[x,.43,z]}>
      <GeneratedMesh shapeKey={'tyre'+q} make={tyre} color="#202528" roughness={.94} wireframe={w}/>
      <GeneratedMesh shapeKey={'tread'+q} make={treads} color="#30373a" roughness={.95} wireframe={w}/>
      <GeneratedMesh shapeKey={'rim'+q} make={rim} p={[0,0,Math.sign(z)*.18]} color={steel} surface="steel" wireframe={w}/>
      <EquipmentDetail><GeneratedMesh shapeKey={'lug'+Math.sign(z)} make={()=>boltRing(.15,8,Math.sign(z)*.22,.023)} color={steel} surface="steel" wireframe={w}/></EquipmentDetail>
    </group>))}
    <group position={[1.43,.045,0]}>
      <GeneratedMesh shapeKey={'bucket'+q} make={bucket} color="#9a9b96" surface="weathered" wireframe={w}/>
      {[-.65,.65].map(z=><GeneratedMesh key={z} shapeKey={'cheek'+q} make={cheek} p={[0,0,z]} color={gold} surface="paint" wireframe={w}/>)}
      <GeneratedMesh shapeKey="teeth" make={()=>batch(Array.from({length:6},(_,i)=>{const g=loft([chamferRing(.70,.02,.085,.065,.012),chamferRing(.92,.023,.055,.043,.009)]);return g.translate(0,0,(i-2.5)*.205)}))} color={steel} surface="steel" wireframe={w}/>
    </group>
  </group>
}

export function Refuge({position,viewStyle='solid',label='REFUGE 2'}:{position:Vec;viewStyle?:ViewStyle;label?:string}) {
  const w=viewStyle==='wireframe'
  return <group position={position}>
    <Block p={[0,-.87,0]} s={[2.25,.20,1.43]} c="#303940" surface="weathered" bevel={.015} w={w}/>
    {[-.47,.47].map(z=><Block key={z} p={[0,-1.045,z]} s={[2.10,.15,.23]} c="#596168" surface="weathered" bevel={.009} w={w}/>)}
    <GeneratedMesh shapeKey="refuge-shell" make={()=>loft([chamferRing(-1.06,-.88,.87,.59,.08),chamferRing(-.98,-.965,.965,.66,.09),chamferRing(.98,-.965,.965,.66,.09),chamferRing(1.06,-.88,.87,.59,.08)])} color="#b1b6b6" surface="paint" wireframe={w}/>
    <Block p={[0,.99,0]} s={[1.96,.14,1.21]} c="#81898e" surface="steel" bevel={.015} w={w}/>
    {[-.96,.96].map(x=><Block key={x} p={[x,0,.69]} s={[.10,1.90,.09]} c="#5b666e" surface="steel" bevel={.015} w={w}/>)}
    <Block p={[-.30,-.08,.69]} s={[.91,1.55,.08]} c="#4b5962" surface="paint" bevel={.015} w={w}/><Block p={[-.30,.18,.74]} s={[.33,.30,.035]} c="#25343d" w={w}/>
    <GeneratedMesh shapeKey="refuge-handle" make={()=>tube([[.04,-.27,.745],[.04,-.24,.82],[.04,-.06,.82],[.04,-.03,.745]],.022,true)} color="#b7c1c4" surface="steel" wireframe={w}/>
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
    <GeneratedMesh shapeKey="refuge-door-seal" make={()=>tube([[-.77,-.82,.745],[-.77,.69,.745],[.17,.69,.745],[.17,-.82,.745],[-.77,-.82,.745]],.017,true)} color="#273238" wireframe={w}/>
    <Text font={LABEL_FONT} position={[0,.81,.731]} fontSize={.15} color="#f2f4eb" anchorX="center">{label}</Text>
    <Block p={[0,-.86,.90]} s={[1.0,.12,.38]} c="#858e91" surface="tread" bevel={.015} w={w}/>
  </group>
}
/* M11 wall waypoints and infrastructure */
