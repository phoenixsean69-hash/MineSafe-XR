import type { TrainingEvent, TrainingSession } from './types'
import type { ReplayTrack } from './replayAnalysis'

export function eventCounts(events:readonly TrainingEvent[],time:number){
  return {total:events.length,atCursor:events.filter(e=>e.atMs<=time).length,unsuccessful:events.filter(e=>e.success===false).length}
}
export function responseEvidence(session:TrainingSession,time:number){
  const rows=session.scenario.requiredActions.map(action=>{
    const at=session.decisions[action]
    return {action,at,state:at===null?'unrecorded':at<=time?'recorded':'later'} as const
  })
  return {rows,total:rows.length,recorded:rows.filter(r=>r.at!==null).length,atCursor:rows.filter(r=>r.state==='recorded').length}
}
export function motionTiming(track:ReplayTrack|undefined,time:number){
  if(!track?.available)return null
  const stop=Math.max(0,Math.min(time,track.elapsed))
  let moving=0,stationary=0,distance=0
  for(const s of track.spans){const ms=s.end-s.start,active=Math.min(s.end,stop)-s.start;if(ms<=0||active<=0)continue;const length=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);if(length<1e-10)stationary+=active;else moving+=active;distance+=length*active/ms}
  return {moving,stationary,distance,meanSpeed:moving>0?distance*1000/moving:null}
}
export function finiteRange(values:readonly number[]){
  const v=values.filter(Number.isFinite);if(!v.length)return null
  return {min:v.reduce((a,b)=>Math.min(a,b),Infinity),max:v.reduce((a,b)=>Math.max(a,b),-Infinity)}
}
