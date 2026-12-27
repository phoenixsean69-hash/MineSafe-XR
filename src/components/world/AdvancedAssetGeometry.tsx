import { useEffect,useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { EquipmentMaterial,type EquipmentSurface } from './EquipmentMaterials'
import { loftData,type Ring } from './assetMeshData'
import type { Vec } from './assetParts'
export function loft(rings:readonly Ring[],caps=true){
  const data=loftData(rings,caps),g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));g.setIndex(data.indices);g.computeVertexNormals()
  const n=g.getAttribute('normal'),v=new THREE.Vector3()
  for(const [a,b] of data.seams){v.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  return g
}
export function lathe(profile:readonly (readonly [number,number])[],segments:number){return new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),segments)}
export function tube(points:Vec[],radius:number,detail:boolean){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),detail?24:12,radius,detail?8:5,false)}
// Merge static details into one draw call per finish. Inputs are owned and disposed.
export function batch(parts:THREE.BufferGeometry[]){
  const meshes=parts.map(g=>g.index?g.toNonIndexed():g),result=mergeGeometries(meshes)
  for(const g of new Set([...parts,...meshes]))g.dispose()
  if(!result)throw Error('Unable to batch asset geometry')
  return result
}
export function GeneratedMesh({make,shapeKey,p=[0,0,0],r=[0,0,0],color,surface,wireframe=false,roughness=.76,metalness=.15,side=THREE.FrontSide}:{make:()=>THREE.BufferGeometry;shapeKey:string;p?:Vec;r?:Vec;color:string;surface?:EquipmentSurface;wireframe?:boolean;roughness?:number;metalness?:number;side?:THREE.Side}){
  const geometry=useMemo(make,[shapeKey]);useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh geometry={geometry} position={p} rotation={r} castShadow receiveShadow><EquipmentMaterial surface={surface} color={color} wireframe={wireframe} roughness={roughness} metalness={metalness} side={side}/></mesh>
}
export const placedBox=(s:Vec,p:Vec)=>new THREE.BoxGeometry(...s).translate(...p)
export function boltRing(radius:number,count:number,z:number,head=.027){return batch(Array.from({length:count},(_,i)=>{const a=i*Math.PI*2/count;return new THREE.CylinderGeometry(head,head,.025,6).rotateX(Math.PI/2).translate(radius*Math.cos(a),radius*Math.sin(a),z)}))}
