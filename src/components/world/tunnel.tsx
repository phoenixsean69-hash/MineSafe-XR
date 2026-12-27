import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MineSurfaceMaterial, ProjectedBoxGeometry } from './surfaceMaterials'
import type { ViewStyle } from '../../types'
import { rockBand, wallSpans, supportStations, showUpperWall } from './geology'
import type { WallSpan, RockBand, Opening } from './geology'

export function RockWall({ span, halfWidth, height, along, band, viewStyle }: {
  span: WallSpan; halfWidth: number; height: number; along: 'x' | 'z'; band: RockBand; viewStyle: ViewStyle
}) {
  const geometry = useMemo(() => {
    const data = rockBand(span, halfWidth, height, along, band)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3))
    const colors: number[] = []
    const base = new THREE.Color(viewStyle === 'rendered' ? '#55504a' : '#4e5963')
    data.shades.forEach(shade => {
      const c = base.clone().multiplyScalar(shade)
      for (let i=0;i<3;i++) colors.push(c.r,c.g,c.b)
    })
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2))
    geo.computeBoundingBox()
    return geo
  }, [span.side, span.start, span.end, halfWidth, height, along, band, viewStyle])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} receiveShadow>
    {viewStyle === 'rendered' ? <MineSurfaceMaterial surface="rock" /> : <meshStandardMaterial vertexColors roughness={0.98} side={THREE.DoubleSide} wireframe={viewStyle === 'wireframe'} />}
  </mesh>
}

export function SteelArch({ halfWidth, height, wireframe, profile }: { halfWidth: number; height: number; wireframe: boolean; profile: 'arched'|'rectangular' }) {
  const geometry = useMemo(() => {
    const w = halfWidth - 0.055, h = height - 0.12, t = 0.13
    const shape = new THREE.Shape()
    const points = profile === 'rectangular' ? [[-w,0],[-w,h],[w,h],[w,0],[w-t,0],[w-t,h-t],[-w+t,h-t],[-w+t,0]] : [[-w,0],[-w,h*0.70],[-w*0.72,h*0.91],[-w*0.35,h],[w*0.35,h],[w*0.72,h*0.91],[w,h*0.70],[w,0],[w-t,0],[w-t,h*0.70-t*0.3],[w*0.72-t*0.2,h*0.91-t],[w*0.35,h-t],[-w*0.35,h-t],[-w*0.72+t*0.2,h*0.91-t],[-w+t,h*0.70-t*0.3],[-w+t,0]]
    points.forEach(([x,y],i)=>i===0?shape.moveTo(x,y):shape.lineTo(x,y))
    shape.closePath()
    const result = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false, steps: 1, curveSegments: 1 })
    result.translate(0,0,-0.08)
    return result
  },[halfWidth,height,profile])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <group>
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#56616a" roughness={0.57} metalness={0.58} wireframe={wireframe} />
    </mesh>
    {[-1,1].map(side => <mesh key={side} position={[side*(halfWidth-0.13),0.075,0]} receiveShadow>
      <boxGeometry args={[0.27,0.15,0.34]} />
      <meshStandardMaterial color="#6c7070" roughness={0.93} wireframe={wireframe} />
    </mesh>)}
  </group>
}

export function TunnelSection({ position, scale, viewStyle, along = 'x', opening, immersive = false, yaw = 0, profile = 'arched' }: {
  position: [number,number,number]; scale: [number,number,number]; viewStyle: ViewStyle; along?: 'x'|'z'; opening?: Opening; immersive?: boolean; yaw?: number; profile?: 'arched'|'rectangular'
}) {
  const length = along === 'x' ? scale[0] : scale[2]
  const halfWidth = (along === 'x' ? scale[2] : scale[0]) / 2
  const spans = useMemo(() => wallSpans(length, opening), [length, opening?.side, opening?.center, opening?.width])
  const stations = useMemo(() => supportStations(length, opening), [length, opening?.side, opening?.center, opening?.width])
  const west = useRef<THREE.Group>(null), east = useRef<THREE.Group>(null)
  useFrame(({camera}) => {
    const dx = camera.position.x-position[0], dz = camera.position.z-position[2]
    // M03 oriented tunnel support: inverse rotate the camera into tunnel coordinates.
    const localX = Math.cos(yaw)*dx-Math.sin(yaw)*dz, localZ = Math.sin(yaw)*dx+Math.cos(yaw)*dz
    const lateral = along === 'x' ? localZ : localX
    const vertical = camera.position.y-position[1]
    const horizontal = Math.hypot(dx,dz)
    if (west.current) west.current.visible = immersive || showUpperWall(-1,lateral,vertical,horizontal)
    if (east.current) east.current.visible = immersive || showUpperWall(1,lateral,vertical,horizontal)
  })
  const wireframe = viewStyle === 'wireframe'
  return <group position={position} rotation={[0,yaw,0]}>
    {/* Exactly Y=0 at the walking surface; never move the exercise graph. */}
    <mesh position={[0,-0.34,0]} receiveShadow>
      <ProjectedBoxGeometry size={[scale[0],0.68,scale[2]]} />
      {viewStyle === 'rendered' ? <MineSurfaceMaterial surface="gravel" /> : <meshStandardMaterial color="#56636c" roughness={0.96} wireframe={wireframe}/>}
    </mesh>
    {spans.map((span,i) => <RockWall key={i} span={span} halfWidth={halfWidth} height={scale[1]} along={along} band="base" viewStyle={viewStyle} />)}
    {([-1,1] as const).map(side => <group key={side} ref={side === -1 ? west : east}>
      {spans.filter(span=>span.side===side).map((span,i)=><RockWall key={i} span={span} halfWidth={halfWidth} height={scale[1]} along={along} band="upper" viewStyle={viewStyle} />)}
    </group>)}
    {immersive && <mesh position={[0,scale[1]+0.13,0]} receiveShadow><ProjectedBoxGeometry size={[scale[0],0.26,scale[2]]}/>{viewStyle === 'rendered' ? <MineSurfaceMaterial surface="rock" /> : <meshStandardMaterial color="#4b4843" roughness={0.98} wireframe={wireframe}/>}</mesh>}
    {stations.map(s => <group key={s} position={along === 'x' ? [s,0,0] : [0,0,s]} rotation={[0,along === 'x' ? Math.PI/2 : 0,0]}>
      <SteelArch halfWidth={halfWidth} height={scale[1]} wireframe={wireframe} profile={profile} />
    </group>)}
  </group>
}
