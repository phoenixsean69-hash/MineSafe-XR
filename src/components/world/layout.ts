// World coordinates: X/Z horizontal, +Y vertical; the walkable floor is Y=0.
// Scene units are illustrative, not surveyed measurements.
export type TunnelLayout = {
  id: string
  position: [number, number, number]
  scale: [number, number, number]
  along: 'x' | 'z'
  opening?: { side: -1 | 1; center: number; width: number }
}

export const TUNNELS: TunnelLayout[] = [
  {
    "id": "main-drift",
    "position": [
      -1.5,
      0,
      4
    ],
    "scale": [
      14,
      3.2,
      4
    ],
    "along": "x",
    "opening": {
      "side": -1,
      "center": 1.5,
      "width": 4
    }
  },
  {
    "id": "crosscut",
    "position": [
      0,
      0,
      -0.5
    ],
    "scale": [
      4,
      3.2,
      5
    ],
    "along": "z"
  },
  {
    "id": "refuge-drift",
    "position": [
      3.225,
      0,
      -5
    ],
    "scale": [
      10.45,
      3.2,
      4
    ],
    "along": "x",
    "opening": {
      "side": 1,
      "center": -3.225,
      "width": 4
    }
  }
]

export function onTunnelFloor(point: readonly [number, number, number]): boolean {
  return TUNNELS.some(({ position, scale }) => Math.abs(point[0] - position[0]) <= scale[0] / 2 + 1e-8 && Math.abs(point[2] - position[2]) <= scale[2] / 2 + 1e-8 && Math.abs(point[1]) <= 1e-8)
}
