export const ROUTE_PRIMARY: [number, number, number][] = [
  [-7.5, 0.23, 4],
  [-2.6, 0.23, 4],
  [2.8, 0.23, 4],
]

export const ROUTE_SAFE: [number, number, number][] = [
  [-7.5, 0.25, 4],
  [-2.5, 0.25, 4],
  [0, 0.25, 1.5],
  [0, 0.25, -5],
  [5.6, 0.25, -5],
]

export function RouteMarkers({
  route,
  color,
}: {
  route: [number, number, number][]
  color: string
}) {
  return (
    <>
      {route.slice(1, -1).map((point, index) => (
        <mesh key={`${color}-${index}`} position={[point[0], 0.34, point[2]]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.12, 0.34, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
        </mesh>
      ))}
    </>
  )
}
