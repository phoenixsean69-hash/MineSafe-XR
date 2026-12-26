import type { ViewStyle } from '../../types'

export function Rock({ position, scale = 1, color = '#34383b' }: { position: [number, number, number]; scale?: number; color?: string }) {
  return (
    <mesh position={position} scale={scale} rotation={[0.3, 0.5, 0.2]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

function SupportFrame({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-1.78, 1.5, 0]} castShadow>
        <boxGeometry args={[0.14, 3.0, 0.14]} />
        <meshStandardMaterial color="#555a5d" metalness={0.55} roughness={0.55} />
      </mesh>
      <mesh position={[1.78, 1.5, 0]} castShadow>
        <boxGeometry args={[0.14, 3.0, 0.14]} />
        <meshStandardMaterial color="#555a5d" metalness={0.55} roughness={0.55} />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <boxGeometry args={[3.7, 0.14, 0.14]} />
        <meshStandardMaterial color="#555a5d" metalness={0.55} roughness={0.55} />
      </mesh>
    </group>
  )
}

export function TunnelSection({
  position,
  scale,
  viewStyle,
  along = 'x',
  opening,
}: {
  position: [number, number, number]
  scale: [number, number, number]
  viewStyle: ViewStyle
  along?: 'x' | 'z'
  opening?: { side: -1 | 1; center: number; width: number }
}) {
  const wireframe = viewStyle === 'wireframe'
  const wallColor = viewStyle === 'rendered' ? '#535d63' : '#45515a'
  const floorColor = viewStyle === 'rendered' ? '#50585d' : '#414b53'
  const length = along === 'x' ? scale[0] : scale[2]
  const halfWidth = (along === 'x' ? scale[2] : scale[0]) / 2
  const walls: { side: number; start: number; end: number }[] = []
  for (const side of [-1, 1]) {
    if (opening?.side === side) {
      const from = Math.max(-length / 2, opening.center - opening.width / 2)
      const to = Math.min(length / 2, opening.center + opening.width / 2)
      if (from > -length / 2) walls.push({ side, start: -length / 2, end: from })
      if (to < length / 2) walls.push({ side, start: to, end: length / 2 })
    } else walls.push({ side, start: -length / 2, end: length / 2 })
  }

  const supports = []
  for (let i = -Math.floor(length / 2) + 1; i < Math.floor(length / 2); i += 2.2) {
    supports.push(i)
  }

  return (
    <group position={position}>
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[scale[0], 0.18, scale[2]]} />
        <meshStandardMaterial color={floorColor} roughness={0.98} wireframe={wireframe} />
      </mesh>

      {/* Low cutaway walls expose the drill; openings keep the junctions clear. */}
      {walls.map((wall, index) => <mesh key={index} receiveShadow
        position={along === 'x' ? [(wall.start + wall.end) / 2, 0.34, wall.side * halfWidth]
          : [wall.side * halfWidth, 0.34, (wall.start + wall.end) / 2]}>
        <boxGeometry args={along === 'x' ? [wall.end - wall.start, 0.68, 0.2] : [0.2, 0.68, wall.end - wall.start]} />
        <meshStandardMaterial color={wallColor} roughness={1} wireframe={wireframe} />
      </mesh>)}

      {supports.map((offset) =>
        along === 'x' ? (
          <SupportFrame key={offset} position={[offset, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        ) : (
          <SupportFrame key={offset} position={[0, 0, offset]} />
        ),
      )}
    </group>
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
