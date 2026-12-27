import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'

// G02B: visual-only planar UVs, approximately one tile per two metres.
// Positions, route graph, selection rails and tunnel boundaries are unchanged.
export function applyProjectedUVs(geometry: THREE.BufferGeometry, metres = 2) {
  const p = geometry.getAttribute('position')
  const n = geometry.getAttribute('normal')
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i))
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x / metres
      uv[i * 2 + 1] = -z / metres
    } else if (nx >= nz) {
      uv[i * 2] = z / metres
      uv[i * 2 + 1] = y / metres
    } else {
      uv[i * 2] = x / metres
      uv[i * 2 + 1] = y / metres
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geometry
}

const ROOT = '/assets/materials/'
const URLS = {
  rock: ['rock/diff.jpg', 'rock/nor_gl.png', 'rock/rough.png'],
  gravel: ['gravel/diff.jpg', 'gravel/nor_gl.png', 'gravel/rough.jpg'],
}
const normalScale = new THREE.Vector2(0.8, 0.8)
export function MineSurfaceMaterial({ surface, flatShading = false }: {
  surface: keyof typeof URLS; flatShading?: boolean
}) {
  const urls = useMemo(() => URLS[surface].map(file => ROOT + file), [surface])
  const [map, normalMap, roughnessMap] = useLoader(THREE.TextureLoader, urls)
  useMemo(() => {
    for (const texture of [map, normalMap, roughnessMap]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.colorSpace = texture === map ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.needsUpdate = true
    }
  }, [map, normalMap, roughnessMap])
  return <meshStandardMaterial map={map} normalMap={normalMap} normalScale={normalScale}
    roughnessMap={roughnessMap} roughness={1} metalness={0} flatShading={flatShading}
    side={THREE.DoubleSide} />
}

export function ProjectedBoxGeometry({size}: {size: [number,number,number]}) {
  const [x,y,z] = size
  const geometry = useMemo(() => applyProjectedUVs(new THREE.BoxGeometry(x,y,z)), [x,y,z])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive object={geometry} attach="geometry" />
}
