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
  const rotation: [number, number, number] = axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]
  return (
    <group position={start}>
      <mesh rotation={rotation} castShadow>
        <cylinderGeometry args={[0.34, 0.34, length, 18]} />
        <meshStandardMaterial color="#777d80" metalness={0.45} roughness={0.62} />
      </mesh>
      {Array.from({length:Math.max(1,Math.floor(length/1.2))},(_,i)=>{const offset=-length/2+(i+0.5)*length/Math.max(1,Math.floor(length/1.2));return <mesh key={i} position={axis==='x'?[offset,0,0]:[0,0,offset]} rotation={rotation}><torusGeometry args={[.35,.025,6,16]}/><meshStandardMaterial color="#a5a9a7" roughness={.64}/></mesh>})}
      <mesh position={axis === 'x' ? [length / 2, 0, 0] : [0, 0, length / 2]} rotation={rotation}>
        <torusGeometry args={[0.35, 0.035, 8, 18]} />
        <meshStandardMaterial color="#a1a5a6" metalness={0.6} roughness={0.45} />
      </mesh>
    </group>
  )
}

export function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.46, 0.1, 0.18]} />
        <meshStandardMaterial color="#e7d58a" emissive="#e7d58a" emissiveIntensity={3} />
      </mesh>
      <pointLight position={[0, -0.2, 0]} intensity={7} distance={4.5} color="#f1dda0" />
    </group>
  )
}
