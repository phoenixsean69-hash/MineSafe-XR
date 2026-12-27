import type { CameraMode, DrillPhase, ScenarioKind, ViewStyle } from '../../types'
import type { MineView } from './viewMath'

export type MineSceneProps = {
  phase: DrillPhase
  scenario: ScenarioKind
  viewStyle?: ViewStyle
  showRoutes?: boolean
  showLabels?: boolean
  cameraMode?: CameraMode
  playerPosition?: [number, number, number]
  playerLabel?: string
  trail?: [number, number, number][]
  waypoints?: { id: string; name: string; position: [number, number, number]; blocked: boolean }[]
  onWaypoint?: (id: string) => void
  cameraTarget?: [number, number, number]
  frameRequest?: number
  showGrid?: boolean
  view?: MineView
  quality?: 'performance' | 'detail'
  animateHazards?: boolean
  selectedObjectId?: string | null
  onObjectSelect?: (id:string|null)=>void
  selectedRouteId?: string | null
  routeFocus?: { center: [number, number, number]; length: number }
  routeSegments?: { id: string; from: [number, number, number]; to: [number, number, number]; alternate: boolean; blocked: boolean }[]
}
