import { useMemo, type ReactNode } from 'react'
import { nodePoint, replayState, sceneRoutes, duration } from './model'
import type { Preferences, TrainingSession } from './types'
import { resolveReplayLayout } from './replayLayout'
import { ReviewPlan } from './ReviewPlan'
import { Button } from './ui'
import { buildReplayTrack } from './replayAnalysis'
import { DebriefWorkbench } from './DebriefWorkbench'
import { useDebriefGeometry } from './DebriefSectionPlan'

export function ReplayViewport({session,time,inspectorOpen,onToggleInspector,selector,onInspect}:{selector:ReactNode;session:TrainingSession;time:number;preferences:Preferences;inspectorOpen:boolean;onToggleInspector:()=>void;onInspect:(ms:number)=>void}) {
  const layout=useMemo(()=>{try{return {value:resolveReplayLayout({layoutSnapshot:session.layoutSnapshot}),error:''}}catch(e){return {value:null,error:e instanceof Error?e.message:String(e)}}},[session.layoutSnapshot,session.id])
  const track=useMemo(()=>layout.value?buildReplayTrack(session,new Map(layout.value.mine.project.waypoints.map(n=>[n.id,n.position]))):undefined,[layout.value,session])
  const state=replayState(session,time)
  const path=[nodePoint(session.scenario.startingNode),...session.events.filter(e=>e.kind==='movement'&&e.success&&e.node&&e.atMs<=time).map(e=>nodePoint(e.node!))]
  const end=path[path.length-1]
  if(state.position.some((v,i)=>Math.abs(v-end[i])>1e-6))path.push(state.position)
  const resolved=layout.value
  const geometry=useDebriefGeometry(resolved?.mine??null,session.scenario)
  if(resolved)return <DebriefWorkbench session={session} track={track} time={time} units={resolved.mine.project.units} onInspect={onInspect} selector={selector} inspectorOpen={inspectorOpen} onToggleInspector={onToggleInspector} properties={geometry.properties} renderPlan={toolbarHost=><ReviewPlan toolbarHost={toolbarHost} mine={resolved.mine} selected={geometry.selected} onSelect={geometry.select} source={resolved.reconstructed?'Reconstructed training layout / no saved layout snapshot':'Recorded layout / v'+resolved.mine.project.version} trace={{position:state.position,trail:path,track,time,label:session.participants[0]?.name,activeHazard:state.phase==='idle'?undefined:session.scenario.hazard,routes:sceneRoutes(session.scenario,state.phase).filter(r=>!r.alternate||state.phase==='reroute'||state.phase==='complete')}}/>}/>
  return <div className="mxr-wb-error">
    <header className="editor-header debrief-viewport-tools">{selector}<div className="setup-view-tools"><span className="debrief-replay-time">{time<0?'Baseline':duration(time)}</span>
      <Button tone="tool" icon="tune" title={inspectorOpen?'Hide review panel':'Show review panel'} aria-label={inspectorOpen?'Hide review panel':'Show review panel'} aria-expanded={inspectorOpen} aria-controls="review-inspector" onClick={onToggleInspector}/>
    </div></header>
    <div className="shaft-preview-error" role="alert">Replay layout unavailable: {layout.error}</div></div>
}
