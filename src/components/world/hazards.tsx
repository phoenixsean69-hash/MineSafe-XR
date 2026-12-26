import { Text } from '@react-three/drei'
import { LABEL_FONT } from './labelFont'
import { Rock } from './environment'

export function FireHazard({ active, labels }: { active: boolean; labels: boolean }) {
  if (!active) return null

  return (
    <group position={[2.7, 0.45, 4]}>
      <mesh position={[0, 0.5, 0]}>
        <coneGeometry args={[0.46, 1.35, 18]} />
        <meshStandardMaterial color="#f06a32" emissive="#f03a18" emissiveIntensity={2.2} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0.08, 0.92, 0]} scale={0.58}>
        <coneGeometry args={[0.42, 1.2, 18]} />
        <meshStandardMaterial color="#ffd05d" emissive="#ff9b32" emissiveIntensity={2.5} transparent opacity={0.8} />
      </mesh>

      {[[-0.4, 1.6, 0.1], [0.2, 1.9, -0.1], [0.55, 2.2, 0.12], [-0.2, 2.45, -0.15]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} scale={0.75 + i * 0.15}>
          <sphereGeometry args={[0.48, 16, 16]} />
          <meshStandardMaterial color="#60666a" transparent opacity={0.2 - i * 0.025} />
        </mesh>
      ))}

      {labels && (
        <Text font={LABEL_FONT} position={[0, 2.9, 0]} fontSize={0.28} color="#ff9b7b" anchorX="center">
          SIMULATED FIRE
        </Text>
      )}
    </group>
  )
}

export function RockfallHazard({ active, labels }: { active: boolean; labels: boolean }) {
  if (!active) return null

  const positions: [number, number, number][] = [
    [1.6, 0.35, 4],
    [2.0, 0.5, 4.15],
    [2.35, 0.3, 3.8],
    [2.65, 0.55, 4.05],
    [1.95, 0.85, 3.95],
    [2.45, 0.92, 4.18],
  ]

  return (
    <group>
      {positions.map((p, index) => <Rock key={index} position={p} scale={0.9 + (index % 3) * 0.22} color="#4a4a46" />)}
      {labels && (
        <Text font={LABEL_FONT} position={[2.2, 1.9, 4]} fontSize={0.28} color="#e7a17f" anchorX="center">
          SIMULATED ROCKFALL
        </Text>
      )}
    </group>
  )
}

export function VentilationHazard({ active, labels }: { active: boolean; labels: boolean }) {
  return (
    <group position={[0, 1.2, -4.8]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.75, 0.75, 0.32, 28]} />
        <meshStandardMaterial color={active ? '#75433b' : '#4c626a'} metalness={0.45} roughness={0.55} />
      </mesh>

      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((rotation, index) => (
        <mesh key={index} rotation={[0, 0, rotation]} position={[0, 0, 0.18]}>
          <boxGeometry args={[0.12, 0.95, 0.08]} />
          <meshStandardMaterial color="#7c8589" metalness={0.55} roughness={0.45} />
        </mesh>
      ))}

      {labels && (
        <Text font={LABEL_FONT} position={[0, 1.25, 0]} fontSize={0.25} color={active ? '#e78b75' : '#9dd2d2'} anchorX="center">
          {active ? 'FAN 03 FAILED' : 'FAN 03'}
        </Text>
      )}
    </group>
  )
}
