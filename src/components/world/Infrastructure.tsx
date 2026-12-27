import * as THREE from 'three'
import type { Equipment } from '../../mine/project'
import { Block, Cylinder, Beam } from './assetParts'
import { GeneratedMesh, lathe, tube, batch, placedBox } from './AdvancedAssetGeometry'
import { EquipmentDetail, useEquipmentFinish } from './EquipmentMaterials'
import { Text } from '@react-three/drei'
import { LABEL_FONT } from './labelFont'

export type InfrastructureKind = Exclude<Equipment['kind'],'loader'|'fan'|'refuge'|'duct'|'lamp'>
export function Infrastructure({kind}:{kind:InfrastructureKind}){
  const {detail,wireframe:w}=useEquipmentFinish(),seg=detail?32:16
  if(kind==='extinguisher')return <group>
    <GeneratedMesh shapeKey={'extinguisher/'+seg} make={()=>lathe([[0,0],[.105,0],[.125,.045],[.13,.48],[.12,.56],[.07,.61],[.045,.63],[0,.63]],seg)} color="#a93830" surface="paint"/>
    <Cylinder p={[0,.65,0]} radius={.035} length={.08} c="#92999b" surface="steel"/>
    <Block p={[.025,.70,0]} s={[.18,.025,.05]} c="#262e32" bevel={.008}/>
    <GeneratedMesh shapeKey="ext-hose" make={()=>tube([[.03,.64,0],[.17,.61,0],[.19,.43,.04],[.16,.21,.08]],.017,detail)} color="#262c30"/>
    <Block p={[0,.35,.131]} s={[.145,.13,.008]} c="#d5d7d2"/>
    <EquipmentDetail><Cylinder p={[.04,.655,.055]} radius={.025} length={.012} c="#d4d6ce" r={[Math.PI/2,0,0]}/></EquipmentDetail>
  </group>
  if(kind==='pump')return <group>
    <Block p={[0,.055,0]} s={[1.15,.11,.65]} c="#66727a" surface="weathered" bevel={.02}/>
    <GeneratedMesh shapeKey={'pump-volute/'+seg} make={()=>lathe([[0,-.14],[.22,-.14],[.29,-.09],[.30,.09],[.22,.14],[0,.14]],seg).rotateZ(Math.PI/2)} p={[-.28,.39,0]} color="#56717e" surface="paint"/>
    <Cylinder p={[.22,.35,0]} radius={.22} length={.49} c="#627c85" surface="paint" r={[0,0,Math.PI/2]} sides={seg}/>
    <GeneratedMesh shapeKey={'pump-fins/'+seg} make={()=>batch(Array.from({length:detail?16:8},(_,i)=>new THREE.BoxGeometry(.35,.035,.038).translate(.22,.575,0).translate(0,-.35,0).rotateX(i*2*Math.PI/(detail?16:8)).translate(0,.35,0)))} color="#52636b" surface="steel"/>
    <GeneratedMesh shapeKey={'pump-inlet/'+seg} make={()=>lathe([[.09,-.05],[.16,-.05],[.16,.05],[.09,.05],[.09,-.05]],seg).rotateZ(Math.PI/2)} p={[-.47,.39,0]} color="#90999d" surface="steel" side={THREE.DoubleSide}/>
    <Cylinder p={[-.30,.73,0]} radius={.115} length={.26} c="#788b94" surface="steel"/>
    <GeneratedMesh shapeKey={'pump-outlet/'+seg} make={()=>lathe([[.085,-.03],[.17,-.03],[.17,.03],[.085,.03],[.085,-.03]],seg)} p={[-.30,.89,0]} color="#a3aaad" surface="steel" side={THREE.DoubleSide}/>
    <Block p={[.22,.62,0]} s={[.26,.12,.18]} c="#596b74" surface="paint" bevel={.015}/>
  </group>
  if(kind==='electrical')return <group>
    <Block p={[0,.08,0]} s={[.78,.16,.46]} c="#525e65" surface="weathered"/>
    <Block p={[0,.79,0]} s={[.72,1.42,.38]} c="#9ba3a2" surface="paint" bevel={.025}/>
    <Block p={[0,.80,.205]} s={[.65,1.30,.045]} c="#77878b" surface="paint" bevel={.012}/>
    <Block p={[.20,.76,.239]} s={[.035,.16,.035]} c="#c2c5c1" surface="steel"/>
    <Block p={[0,1.10,.239]} s={[.22,.18,.015]} c="#c5ad53"/>
    <mesh position={[0,1.10,.251]}><shapeGeometry args={[(()=>{const s=new THREE.Shape();s.moveTo(-.035,.065);s.lineTo(.025,.065);s.lineTo(-.003,.005);s.lineTo(.045,.005);s.lineTo(-.04,-.075);s.lineTo(-.015,-.015);s.lineTo(-.05,-.015);s.closePath();return s})()]}/><meshStandardMaterial color="#252b2e" wireframe={w}/></mesh>
    {[-.23,.23].map(x=><Cylinder key={x} p={[x,1.30,.24]} radius={.024} length={.018} c={x<0?'#a44d40':'#658777'} r={[Math.PI/2,0,0]}/>)}
    <EquipmentDetail>{[-.53,.53].map(y=><Block key={y} p={[-.32,.80+y,.235]} s={[.04,.10,.035]} c="#a9b0b1" surface="steel"/>)}</EquipmentDetail>
  </group>
  if(kind==='phone')return <group>
    <Block p={[0,.06,0]} s={[.55,.12,.45]} c="#727e85" surface="weathered"/>
    <Cylinder p={[0,.64,0]} radius={.045} length={1.18} c="#8d999d" surface="steel"/>
    <Block p={[0,1.38,0]} s={[.35,.46,.20]} c="#b3a14e" surface="paint" bevel={.025}/>
    <Block p={[.06,1.47,.11]} s={[.15,.095,.018]} c="#2d3b40"/>
    <GeneratedMesh shapeKey="phone-handset" make={()=>tube([[-.10,1.56,.13],[-.13,1.50,.16],[-.13,1.33,.16],[-.10,1.26,.13]],.032,detail)} color="#293135"/>
    <GeneratedMesh shapeKey="phone-cord" make={()=>tube([[-.10,1.26,.13],[-.20,1.13,.13],[-.10,1.04,.15],[.08,1.16,.13]],.009,detail)} color="#303638"/>
    <Text font={LABEL_FONT} position={[0,1.60,.107]} fontSize={.055} color="#293135">EMERGENCY</Text>
  </group>
  if(kind==='barricade')return <group>
    {[-.67,.67].map(x=><group key={x}><Block p={[x,.055,0]} s={[.24,.11,.51]} c="#58646b" surface="weathered"/><Cylinder p={[x,.59,0]} radius={.035} length={1.08} c="#929da2" surface="steel"/></group>)}
    {[.43,.83].map(y=><group key={y}><Block p={[0,y,0]} s={[1.44,.15,.065]} c="#b4a160" surface="paint" bevel={.009}/>{[-.48,-.16,.16,.48].map(x=><Block key={x} p={[x,y,.038]} s={[.13,.15,.01]} c="#343d42" r={[0,0,-.38]}/>)}</group>)}
    <Beam a={[-.67,.2,0]} b={[.67,.2,0]} radius={.025} c="#8c989e"/>
  </group>
  if(kind==='sign')return <group>
    <Block p={[0,.055,0]} s={[.48,.11,.42]} c="#66737a" surface="weathered"/>
    <Cylinder p={[0,.72,0]} radius={.035} length={1.34} c="#909b9f" surface="steel"/>
    <Block p={[0,1.43,0]} s={[.70,.36,.055]} c="#285c48" surface="paint" bevel={.012}/>
    <Text font={LABEL_FONT} position={[0,1.43,.033]} fontSize={.095} color="#e7e9e2">REFUGE</Text>
    <Text font={LABEL_FONT} position={[0,1.32,.033]} fontSize={.055} color="#e7e9e2">ESCAPE ROUTE &gt;</Text>
  </group>
  return null
}
