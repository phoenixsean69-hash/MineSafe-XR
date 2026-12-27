import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import type { ViewStyle } from '../../types'

export type EquipmentSurface = 'paint' | 'steel' | 'weathered' | 'tread'
const names = ['steel-color.jpg','steel-normal.jpg','steel-rough.jpg','steel-metal.jpg','paint-color.jpg','weather-color.jpg','tread-color.jpg','tread-normal.jpg','tread-rough.jpg','tread-metal.jpg']
const root = '/assets/materials/equipment/'
const urls = names.map(n => root+n)
type FinishState = { textures: THREE.Texture[] | null; detail: boolean; wireframe: boolean }
const FinishContext = createContext<FinishState>({ textures:null,detail:false,wireframe:false })
export const useEquipmentFinish = () => useContext(FinishContext)
export function EquipmentFinish({viewStyle,detail,children}:{viewStyle:ViewStyle;detail:boolean;children:ReactNode}) {
  const textures = useLoader(THREE.TextureLoader, urls)
  const prepared=useMemo(() => {
    textures.forEach((t,i) => {
      t.wrapS=t.wrapT=THREE.RepeatWrapping
      t.colorSpace=[0,4,5,6].includes(i)?THREE.SRGBColorSpace:THREE.NoColorSpace
      t.anisotropy=4
      t.needsUpdate=true
    })
    return textures
  },[textures])
  const value=useMemo(()=>({textures:viewStyle==='rendered'?prepared:null,detail,wireframe:viewStyle==='wireframe'}),[prepared,viewStyle,detail])
  return <FinishContext.Provider value={value}>{children}</FinishContext.Provider>
}
export function EquipmentDetail({children}:{children:ReactNode}) {
  return useEquipmentFinish().detail?<>{children}</>:null
}
const scale = new THREE.Vector2(.48,.48)
const plateScale = new THREE.Vector2(.75,.75)
export function EquipmentMaterial({surface,color,roughness=.78,metalness=.15,wireframe=false,side=THREE.FrontSide}:{surface?:EquipmentSurface;color:string;roughness?:number;metalness?:number;wireframe?:boolean;side?:THREE.Side}) {
  const state=useEquipmentFinish(),t=state.textures,w=wireframe||state.wireframe
  if(!surface||!t||w)return <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} wireframe={w} side={side}/>
  const tread=surface==='tread',paint=surface==='paint',weather=surface==='weathered'
  return <meshStandardMaterial color={color} map={t[tread?6:paint?4:weather?5:0]} normalMap={t[tread?7:1]} normalScale={tread?plateScale:scale} roughnessMap={t[tread?8:2]} roughness={1} metalness={paint ? .12 : weather ? .25 : .58} metalnessMap={paint||weather?null:t[tread?9:3]} side={side}/>
}
