import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'

const urls = [
  '/assets/materials/rock/diff.jpg', '/assets/materials/rock/nor_gl.png',
  '/assets/materials/rock/rough.png', '/assets/materials/rock-mix/diff.jpg',
  '/assets/materials/rock-mix/rough.jpg',
]
const normalScale = new THREE.Vector2(.95,.95)
const vertexCommon = 'varying vec3 mxRockPosition;\n'
const fragmentCommon = `
varying vec3 mxRockPosition;
uniform sampler2D mxRockColour;
uniform sampler2D mxRockRoughness;
float mxHash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float mxNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(mix(mxHash(i),mxHash(i+vec3(1,0,0)),f.x),
                 mix(mxHash(i+vec3(0,1,0)),mxHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(mxHash(i+vec3(0,0,1)),mxHash(i+vec3(1,0,1)),f.x),
                 mix(mxHash(i+vec3(0,1,1)),mxHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`
// M09B: preserve Three's standard lighting, normal map and roughness pipeline.
// World-space noise drives the blend; existing continuous UVs sample both maps.
export function ProceduralRockMaterial() {
  const [map,normalMap,roughnessMap,coarseMap,coarseRoughness]=useLoader(THREE.TextureLoader,urls)
  const compile=useMemo<THREE.MeshStandardMaterial['onBeforeCompile']>(()=>{
    for(const texture of [map,normalMap,roughnessMap,coarseMap,coarseRoughness]){
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping
      texture.colorSpace=texture===map||texture===coarseMap?THREE.SRGBColorSpace:THREE.NoColorSpace
      texture.needsUpdate=true
    }
    return shader=>{
      shader.uniforms.mxRockColour={value:coarseMap}
      shader.uniforms.mxRockRoughness={value:coarseRoughness}
      shader.vertexShader=vertexCommon+shader.vertexShader.replace('#include <project_vertex>',
        'mxRockPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>')
      shader.fragmentShader=fragmentCommon+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          float mxBroad=mxNoise(mxRockPosition*.46);
          float mxFine=mxNoise(mxRockPosition*2.3);
          float mxBlend=.08+.35*smoothstep(.28,.76,mxBroad*.72+mxFine*.28);
          vec2 mxCoarseUv=vMapUv*1.65;
          vec3 mxCoarse=texture2D(mxRockColour,mxCoarseUv).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,mxCoarse,mxBlend);
          diffuseColor.rgb*=mix(.79,1.12,mxBroad);
        `)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(mix(roughnessFactor,texture2D(mxRockRoughness,mxCoarseUv).g,mxBlend)+.07*(mxFine-.5),.55,1.0);
        `)
    }
  },[map,normalMap,roughnessMap,coarseMap,coarseRoughness])
  return <meshStandardMaterial map={map} normalMap={normalMap} normalScale={normalScale}
    roughnessMap={roughnessMap} roughness={1} metalness={0} side={THREE.DoubleSide}
    onBeforeCompile={compile} customProgramCacheKey={()=>'mx-rock-m09b-v1'} />
}
