import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { ElementRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { fitPerspectiveDistance } from '../viewportFrame'
import type { MineSceneProps } from './sceneTypes'

export function useMineCamera(cameraTarget: NonNullable<MineSceneProps['cameraTarget']>, frameRequest: MineSceneProps['frameRequest'], routeFocus: MineSceneProps['routeFocus']) {
  const controls = useRef<ElementRef<typeof OrbitControls>>(null)
  const camera = useThree(state => state.camera)
  const model = useRef<THREE.Group>(null)
  const overviewFog = useRef<THREE.Fog>(null)
  const [targetX, targetY, targetZ] = cameraTarget
  const managedCamera = frameRequest !== undefined

  // Apply explicit entity/follow targets only when their coordinates change.
  // Ordinary drill renders must not overwrite a manually panned or framed target.
  useEffect(() => {
    if (!managedCamera || !controls.current) return
    controls.current.target.set(targetX, targetY, targetZ)
    controls.current.update()
  }, [camera, managedCamera, targetX, targetY, targetZ])
  useEffect(() => {
    if (!routeFocus || !controls.current || !(camera instanceof THREE.PerspectiveCamera)) return
    const center = new THREE.Vector3(...routeFocus.center)
    const halfVertical = THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * Math.max(camera.aspect, 0.1))
    const radius = Math.max(1.4, routeFocus.length / 2 + 0.8)
    const distance = THREE.MathUtils.clamp(radius / Math.sin(Math.min(halfVertical, halfHorizontal)), 6.5, 22)
    const direction = new THREE.Vector3(-11, 10.3, 13.6).normalize()
    controls.current.target.copy(center)
    camera.position.copy(center).addScaledVector(direction, distance)
    controls.current.update()
  }, [camera, routeFocus])

  // Frame the actual model, not the grid or background. The request changes
  // only on an explicit Frame scene command (or initial Drill entry).
  useEffect(() => {
    if (frameRequest === undefined || !model.current || !controls.current || !(camera instanceof THREE.PerspectiveCamera)) return
    model.current.updateWorldMatrix(true, true)
    const bounds = new THREE.Box3().setFromObject(model.current, true)
    if (bounds.isEmpty()) return
    const center = bounds.getCenter(new THREE.Vector3())
    const direction = new THREE.Vector3(-11, 10.3, 13.6).normalize()
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize()
    const up = direction.clone().cross(right).normalize()
    const corners: [number, number, number][] = []
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const offset = new THREE.Vector3(x, y, z).sub(center)
          corners.push([offset.dot(right), offset.dot(up), offset.dot(direction)])
        }
      }
    }
    const distance = fitPerspectiveDistance(corners, camera.getEffectiveFOV(), camera.aspect, camera.near)
    const depth = Math.max(...corners.map(point => Math.abs(point[2])))
    controls.current.maxDistance = Math.max(120, distance + depth + 10)
    if (camera.far < distance + depth + 30) {
      camera.far = distance + depth + 30
      camera.updateProjectionMatrix()
    }
    // Keep the complete model visible at the fitted distance without changing
    // the separate simulated hazard geometry or the exercise's risk values.
    if (overviewFog.current) {
      overviewFog.current.near = Math.max(20, distance + depth + 2)
      overviewFog.current.far = Math.max(48, overviewFog.current.near + 28)
    }
    controls.current.target.copy(center)
    camera.position.copy(center).addScaledVector(direction, distance)
    controls.current.update()
  }, [camera, frameRequest])
  return { controls, model, overviewFog, managedCamera }
}
