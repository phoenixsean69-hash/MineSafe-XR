import { useState } from 'react'
import type { Connection, MineProject, Vec3 } from './project'
import { numberText, readNumber, type SceneObject } from './authoring'

type Props={object:SceneObject;project:MineProject;onApply:(next:SceneObject)=>boolean;onDelete:()=>void}
export function ObjectProperties({object,project,onApply,onDelete}:Props){
  const [error,setError]=useState('')
  const [name,setName]=useState(object.category==='edge'?'':object.value.name)
  const [position,setPosition]=useState(object.category==='edge'?['0','0','0']:object.value.position.map(numberText))
  const [openingWidth,setOpeningWidth]=useState(object.category==='node'?numberText(object.value.openingWidth??1.5):'1.5')
  const [from,setFrom]=useState(object.category==='edge'?object.value.from:'')
  const [to,setTo]=useState(object.category==='edge'?object.value.to:'')
  const [route,setRoute]=useState<Connection['route']>(object.category==='edge'?object.value.route:'primary')
  const [axis,setAxis]=useState<'x'|'z'>(object.category==='equipment'?object.value.axis??'x':'x')
  const [length,setLength]=useState(object.category==='equipment'?numberText(object.value.length??2):'2')
  const [rotation,setRotation]=useState(object.category==='equipment'?numberText((object.value.yaw??0)*180/Math.PI):'0')
  const [scale,setScale]=useState((object.category==='equipment'?object.value.scale??[1,1,1]:[1,1,1]).map(numberText))
  const [hazardKind,setHazardKind]=useState(object.category==='hazard'?object.value.kind:'fire')
  const unit=project.units==='m'?'m':'su'
  const apply=()=>{try{
    let next:SceneObject
    if(object.category==='edge')next={category:'edge',value:{...object.value,from,to,route}}
    else {
      const pos=position.map((v,i)=>readNumber(v,object.value.position[i])) as Vec3
      if(object.category==='node'){pos[1]=object.value.position[1];next={category:'node',value:{...object.value,name:name.trim(),position:pos,...(object.value.openingWidth===undefined?{}:{openingWidth:readNumber(openingWidth,object.value.openingWidth)})}}}
      else if(object.category==='hazard')next={category:'hazard',value:{...object.value,name:name.trim(),position:pos,kind:hazardKind}}
      else {const oldYaw=object.value.yaw??0,deg=readNumber(rotation,oldYaw*180/Math.PI),yaw=rotation===numberText(oldYaw*180/Math.PI)?oldYaw:Math.atan2(Math.sin(deg*Math.PI/180),Math.cos(deg*Math.PI/180));const oldScale=object.value.scale??[1,1,1],nextScale=scale.map((v,i)=>readNumber(v,oldScale[i])) as Vec3;if(nextScale.some(v=>v<.1||v>10))throw Error('Scale must be between 0.1 and 10.');next={category:'equipment',value:{...object.value,name:name.trim(),position:pos,yaw,scale:nextScale,...(object.value.kind==='duct'?{axis,length:readNumber(length,object.value.length),focusSize:readNumber(length,object.value.length)}:{})}}}
    }
    if(onApply(next))setError('');else setError('Edit rejected. See the section validation message.')
  }catch(e){setError(e instanceof Error?e.message:String(e))}}
  const waypointOptions=project.waypoints.map(n=><option key={n.id} value={n.id}>{n.name}</option>)
  return <form className="mine-plan-properties" onSubmit={e=>{e.preventDefault();apply()}}>
    {object.category==='edge'?<>
      <label>From<select value={from} onChange={e=>setFrom(e.target.value)}>{waypointOptions}</select></label>
      <label>To<select value={to} onChange={e=>setTo(e.target.value)}>{waypointOptions}</select></label>
      <label>Route type<select value={route} onChange={e=>setRoute(e.target.value as Connection['route'])}><option value="approach">Approach</option><option value="primary">Primary</option><option value="alternate">Alternate</option></select></label>
    </>:<>
      <label>Name<input value={name} required maxLength={180} onChange={e=>setName(e.target.value)}/></label>
      <div className="mine-plan-field-pair">{[0,2].map(i=><label key={i}>{i===0?'X':'Z'} ({unit})<input type="number" step="any" required value={position[i]} onChange={e=>setPosition(old=>old.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
      {object.category==='node'&&object.value.openingWidth!==undefined&&<><label>Opening width ({unit})<input type="number" min="0.6" max="6" step="any" required value={openingWidth} onChange={e=>setOpeningWidth(e.target.value)}/></label><p className="sys-muted">Full-height wall opening. Moving the waypoint onto the floor or deleting it restores the wall.</p></>}
      {object.category!=='node'&&<label>Y elevation ({unit})<input type="number" step="any" required value={position[1]} onChange={e=>setPosition(old=>old.map((v,i)=>i===1?e.target.value:v))}/></label>}
      {object.category==='equipment'&&<><label>Rotation Y (degrees)<input type="number" step="any" required value={rotation} onChange={e=>setRotation(e.target.value)}/></label><div className="mine-plan-field-pair">{scale.map((v,i)=><label key={i}>Scale {['X','Y','Z'][i]}<input type="number" required min="0.1" max="10" step="any" value={v} onChange={e=>setScale(old=>old.map((n,j)=>i===j?e.target.value:n))}/></label>)}</div></>}
      {object.category==='equipment'&&object.value.kind==='duct'&&<div className="mine-plan-field-pair"><label>Axis<select value={axis} onChange={e=>setAxis(e.target.value as 'x'|'z')}><option value="x">X</option><option value="z">Z</option></select></label><label>Length ({unit})<input type="number" required min="0.1" max="160" step="any" value={length} onChange={e=>setLength(e.target.value)}/></label></div>}
      {object.category==='hazard'&&<label>Hazard type<select value={hazardKind} onChange={e=>setHazardKind(e.target.value as typeof hazardKind)}><option value="fire">Fire</option><option value="rockfall">Fall of ground</option><option value="ventilation">Ventilation loss</option></select></label>}
    </>}
    {error&&<p className="setup-object-error" role="alert">{error}</p>}
    <div className="mine-plan-tools"><button type="submit">Apply properties</button><button type="button" onClick={onDelete}>Delete object</button></div>
  </form>
}
/* M11 wall waypoints and infrastructure */
