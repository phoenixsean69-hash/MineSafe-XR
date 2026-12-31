import { useMemo, type ReactNode } from 'react'
import { graphForSession, nodePoint, replayState, sceneRoutes, duration } from './model'
import type { Preferences, TrainingSession } from './types'
import { resolveReplayLayout } from './replayLayout'
import { ReviewPlan } from './ReviewPlan'
import { Button } from './ui'
import { buildReplayTrack } from './replayAnalysis'
import { DebriefWorkbench } from './DebriefWorkbench'
import { useDebriefGeometry } from './DebriefSectionPlan'

export function ReplayViewport({session,time,inspectorOpen,onToggleInspector,selector,onInspect}:{selector:ReactNode;session:TrainingSession;time:number;preferences:Preferences;inspectorOpen:boolean;onToggleInspector:()=>void;onInspect:(ms:number)=>void}) {
  const layout=useMemo(()=>{try{return {value:resolveReplayLayout(session),error:''}}catch(e){return {value:null,error:e instanceof Error?e.message:String(e)}}},[session.layoutSnapshot,session.id,session.customSection])
  const track=useMemo(()=>layout.value?buildReplayTrack(session,new Map(layout.value.mine.project.waypoints.map(n=>[n.id,n.position]))):undefined,[layout.value,session])
  const graph=layout.value?graphForSession(session):null
  const state=graph?replayState(session,time,graph):null
  const path=graph?[nodePoint(session.scenario.startingNode,graph),...session.events.filter(e=>e.kind==='movement'&&e.success&&e.node&&e.atMs<=time).map(e=>nodePoint(e.node!,graph))]:[]
  const end=path[path.length-1]
  if(state&&end&&state.position.some((v,i)=>Math.abs(v-end[i])>1e-6))path.push(state.position)
  const resolved=layout.value
  const geometry=useDebriefGeometry(resolved?.mine??null,session.scenario)
  if(resolved&&state&&graph)return <DebriefWorkbench session={session} track={track} time={time} units={resolved.mine.project.units} onInspect={onInspect} selector={selector} inspectorOpen={inspectorOpen} onToggleInspector={onToggleInspector} properties={geometry.properties} renderPlan={toolbarHost=><ReviewPlan toolbarHost={toolbarHost} mine={resolved.mine} selected={geometry.selected} onSelect={geometry.select} source={resolved.reconstructed?'Reconstructed training layout / no saved layout snapshot':'Recorded layout / v'+resolved.mine.project.version} trace={{position:state.position,trail:path,track,time,label:session.participants[0]?.name,activeHazard:state.phase==='idle'?undefined:session.scenario.hazard,activeHazardId:state.phase==='idle'||!session.customSection?undefined:session.layoutSnapshot?.training?.hazardId,routes:sceneRoutes(session.scenario,state.phase,graph).filter(r=>!r.alternate||state.phase==='reroute'||state.phase==='complete')}}/>}/>
  return <div className="mxr-wb-error">
    <header className="editor-header debrief-viewport-tools">{selector}<div className="setup-view-tools"><span className="debrief-replay-time">{time<0?'Baseline':duration(time)}</span>
      <Button tone="tool" icon="tune" title={inspectorOpen?'Hide review panel':'Show review panel'} aria-label={inspectorOpen?'Hide review panel':'Show review panel'} aria-expanded={inspectorOpen} aria-controls="review-inspector" onClick={onToggleInspector}/>
    </div></header>
    <div className="shaft-preview-error" role="alert">Replay layout unavailable: {layout.error}</div></div>
}
