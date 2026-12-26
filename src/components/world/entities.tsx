import { Text } from '@react-three/drei'
import type { ViewStyle } from '../../types'
import { LABEL_FONT } from './labelFont'

export function Worker({ position, viewStyle }: { position: [number, number, number]; viewStyle: ViewStyle }) {
  const wireframe = viewStyle === 'wireframe'

  return (
    <group position={position}>
      <mesh position={[0, 1.08, 0]} castShadow>
        <boxGeometry args={[0.48, 0.72, 0.30]} />
        <meshStandardMaterial color="#d5a52f" roughness={0.62} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, 1.17, 0.165]}>
        <boxGeometry args={[0.50, 0.14, 0.025]} />
        <meshStandardMaterial color="#e6e6d8" emissive="#a6a68c" emissiveIntensity={0.18} />
      </mesh>

      <mesh position={[0, 1.58, 0]} castShadow>
        <sphereGeometry args={[0.21, 18, 18]} />
        <meshStandardMaterial color="#8f5b38" roughness={0.8} wireframe={wireframe} />
      </mesh>

      <mesh position={[0, 1.78, 0]}>
        <cylinderGeometry args={[0.28, 0.23, 0.12, 18]} />
        <meshStandardMaterial color="#e7c447" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.81, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.42, 0.08, 0.05]} />
        <meshStandardMaterial color="#e7c447" roughness={0.5} />
      </mesh>

      <mesh position={[-0.15, 0.48, 0]}>
        <boxGeometry args={[0.15, 0.78, 0.18]} />
        <meshStandardMaterial color="#39424a" roughness={0.8} wireframe={wireframe} />
      </mesh>
      <mesh position={[0.15, 0.48, 0]}>
        <boxGeometry args={[0.15, 0.78, 0.18]} />
        <meshStandardMaterial color="#39424a" roughness={0.8} wireframe={wireframe} />
      </mesh>

      <mesh position={[-0.33, 1.12, 0]} rotation={[0, 0, -0.12]}>
        <boxGeometry args={[0.12, 0.68, 0.16]} />
        <meshStandardMaterial color="#8f5b38" roughness={0.8} wireframe={wireframe} />
      </mesh>
      <mesh position={[0.33, 1.12, 0]} rotation={[0, 0, 0.12]}>
        <boxGeometry args={[0.12, 0.68, 0.16]} />
        <meshStandardMaterial color="#8f5b38" roughness={0.8} wireframe={wireframe} />
      </mesh>
    </group>
  )
}

export function Loader({ position, viewStyle }: { position: [number, number, number]; viewStyle: ViewStyle }) {
  const wireframe = viewStyle === 'wireframe'

  return (
    <group position={position}>
      <mesh position={[0, 0.68, 0]} castShadow>
        <boxGeometry args={[2.6, 0.75, 1.2]} />
        <meshStandardMaterial color="#c9902c" roughness={0.62} metalness={0.25} wireframe={wireframe} />
      </mesh>

      <mesh position={[-0.55, 1.22, 0]} castShadow>
        <boxGeometry args={[0.9, 0.9, 1.0]} />
        <meshStandardMaterial color="#a56d1d" roughness={0.58} wireframe={wireframe} />
      </mesh>
      <mesh position={[-0.55, 1.27, 0.48]}>
        <boxGeometry args={[0.62, 0.52, 0.05]} />
        <meshStandardMaterial color="#22292e" metalness={0.2} roughness={0.35} />
      </mesh>

      {[-0.88, 0.85].map((x) =>
        [-0.55, 0.55].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.40, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.28, 18]} />
            <meshStandardMaterial color="#17191b" roughness={0.9} />
          </mesh>
        )),
      )}

      <group position={[1.65, 0.55, 0]}>
        <mesh rotation={[0, 0, -0.22]}>
          <boxGeometry args={[1.55, 0.18, 0.22]} />
          <meshStandardMaterial color="#b67b24" metalness={0.25} roughness={0.6} />
        </mesh>
        <mesh position={[0.95, -0.18, 0]}>
          <boxGeometry args={[0.8, 0.42, 1.25]} />
          <meshStandardMaterial color="#a97025" roughness={0.7} />
        </mesh>
      </group>
    </group>
  )
}

export function Refuge({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[1.7, 2.3, 1.2]} />
        <meshStandardMaterial color="#5a6268" metalness={0.45} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.62]}>
        <boxGeometry args={[1.0, 1.6, 0.05]} />
        <meshStandardMaterial color="#2c3337" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.55, 0.67]}>
        <boxGeometry args={[1.35, 0.32, 0.04]} />
        <meshStandardMaterial color="#2f805d" emissive="#1e5c42" emissiveIntensity={0.4} />
      </mesh>
      <Text font={LABEL_FONT} position={[0, 1.55, 0.72]} fontSize={0.16} color="#e7f5ed" anchorX="center">
        REFUGE 2
      </Text>
    </group>
  )
}
