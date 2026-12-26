/** Each point is projected onto camera right, up, and backward axes. */
export function fitPerspectiveDistance(
  corners: readonly (readonly [number, number, number])[],
  verticalFovDegrees: number,
  aspect: number,
  near: number,
  margin = 1.2,
): number {
  const tanY = Math.tan(verticalFovDegrees * Math.PI / 360)
  const tanX = tanY * Math.max(aspect, 0.001)
  let distance = 6.5
  for (const [x, y, depth] of corners) {
    distance = Math.max(distance,
      depth + margin * Math.abs(x) / tanX,
      depth + margin * Math.abs(y) / tanY,
      depth + near + 0.1)
  }
  return distance
}
