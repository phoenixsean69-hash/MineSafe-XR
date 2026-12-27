// M09C equipment detail
import { EquipmentFinish } from './world/EquipmentMaterials'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import type { MineSceneProps } from './world/sceneTypes'
import { MineWorld } from './world/MineWorld'

function SceneReady({ onReady }: { onReady: (ready: boolean) => void }) {
  useEffect(() => onReady(true), [onReady])
  return null
}

const INITIAL_CAMERA = { position: [-11, 11.2, 14.6] as [number, number, number], fov: 47 }

export default function MineScene(props: MineSceneProps) {
  const [ready, setReady] = useState(false)
  return (
    <div className="mine-scene" data-scene-ready={ready}>
      {!ready && <div className="scene-loading" role="status">Loading training view...</div>}
    <Canvas
      onPointerMissed={event=>{if(event.button===0)props.onObjectSelect?.(null)}}
      shadows={props.quality !== 'performance'}
      camera={INITIAL_CAMERA}
      dpr={props.quality === 'performance' ? 1 : [1, 1.5]}
      gl={{ antialias: true }}
      fallback={<div className="scene-loading">The 3D view needs a browser with WebGL enabled.</div>}
    >
      <Suspense fallback={null}>
        <EquipmentFinish viewStyle={props.viewStyle??'solid'} detail={props.quality!=='performance'}><MineWorld {...props}/></EquipmentFinish>
        <SceneReady onReady={setReady} />
      </Suspense>
    </Canvas>
    </div>
  )
}
