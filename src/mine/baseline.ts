import { TUNNELS } from '../components/world/layout'
import { NODES, EDGES, HAZARDS } from '../system/types'
import { validateMineProject } from './project'
import type { MineProject, Vec3 } from './project'

/** Compatibility adapter. The current renderer and training graph are unchanged. */
export function baselineMine(): MineProject {
  const levelId='level-4'
  return validateMineProject({schemaVersion:1,id:'north-decline-training',name:'Shared underground training layout',version:1,units:'scene',
    levels:[{id:levelId,name:'Training level',elevation:0}],
    tunnels:TUNNELS.map(t=>{
      const from:Vec3=[...t.position],to:Vec3=[...t.position],axis=t.along==='x'?0:2
      from[axis]-=t.scale[axis]/2;to[axis]+=t.scale[axis]/2
      return {id:t.id,name:t.id.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' '),levelId,from,to,width:t.scale[t.along==='x'?2:0],height:t.scale[1],profile:'arched',opening:t.opening}
    }),shafts:[],waypoints:NODES.map(n=>({...n,levelId})),connections:EDGES,
    equipment:[
      {id:'loader',name:'LHD loader',kind:'loader',position:[2.7,0,4],focusSize:4},
      {id:'fan',name:'Ventilation fan',kind:'fan',position:[0,1.2,-4.8],focusSize:2},
      {id:'refuge',name:'Refuge Chamber 2',kind:'refuge',position:[5.4,1.12,-5],focusSize:3},
      {id:'duct-main',name:'Main ventilation duct',kind:'duct',position:[-1.3,2.55,3.45],focusSize:9.8,axis:'x',length:9.8},
      {id:'duct-crosscut',name:'Crosscut ventilation duct',kind:'duct',position:[0.65,2.52,-1],focusSize:5.6,axis:'z',length:5.6},
      ...[-6,-3.5,-1,1.5,4].map((x,i)=>({id:'lamp-main-'+i,name:'Main drift lamp '+(i+1),kind:'lamp',position:[x,2.82,3.55],focusSize:1})),
      ...[-3.5,-1.2,1].map((z,i)=>({id:'lamp-cross-'+i,name:'Crosscut lamp '+(i+1),kind:'lamp',position:[0.55,2.82,z],focusSize:1})),
    ].map(e=>({...e,levelId})),
    hazards:[{id:'fire',kind:'fire',name:HAZARDS.fire,position:[2.7,1.2,4]}, {id:'rockfall',kind:'rockfall',name:HAZARDS.rockfall,position:[2.2,0.9,4]}, {id:'ventilation',kind:'ventilation',name:HAZARDS.ventilation,position:[0,1.2,-4.8]}].map(h=>({...h,levelId,focusSize:3}))})
}
