import type { Movement, Point, TrainingSession } from './types'

type XY = [number,number]
type Span = { a:XY; b:XY; start:number; end:number }
export type ReplayTrack = { spans:Span[]; attempts:{point:XY;at:number}[]; elapsed:number; available:boolean; reason:string }
export type HeatMode = 'time'|'stationary'|'distance'|'speed'|'attempts'
export type HeatCell = { x:number; z:number; time:number; stationary:number; distance:number; attempts:number }
export const HEAT_MODES: {id:HeatMode;name:string}[] = [
  {id:'time',name:'Occupancy time'}, {id:'stationary',name:'Stationary time'},
  {id:'distance',name:'Travel distance'}, {id:'speed',name:'Mean local speed'}, {id:'attempts',name:'Withdrawn-route attempts'},
]
const xy=(p:Point):XY=>[p[0],p[2]]
const lerp=(a:XY,b:XY,t:number):XY=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const distance=(a:XY,b:XY)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))

// Reconstruct active-time intervals, without treating a reset to a waypoint as travel.
// The current training engine records one controlled trajectory, not one per participant.
export function buildReplayTrack(s:TrainingSession,nodes:ReadonlyMap<string,Point>):ReplayTrack {
  const missing=(reason:string):ReplayTrack=>({spans:[],attempts:[],elapsed:s.elapsedMs,available:false,reason})
  if(s.earlierRecord!==null)return missing('Earlier record has no reconstructable movement history.')
  if(!s.events.length||s.startedAt===null||s.elapsedMs<=0)return missing('No active-time drill history is available.')
  const spans:Span[]=[],attempts:ReplayTrack['attempts']=[]
  let node=s.scenario.startingNode, movement:Movement|null=null, cursor=0
  const get=(id:string)=>{const p=nodes.get(id);if(!p)throw Error('Unknown recorded waypoint: '+id);return xy(p)}
  const emit=(a:XY,b:XY,start:number,end:number)=>{if(end>start)spans.push({a,b,start,end})}
  const advance=(to:number)=>{
    if(to<=cursor)return
    if(!movement){const p=get(node);emit(p,p,cursor,to)}
    else{
      const m=movement,a=get(m.from),b=get(m.to),duration=m.endMs-m.startMs
      if(!(duration>0))throw Error('Invalid movement duration.')
      const before=Math.min(to,m.startMs),after=Math.max(cursor,m.endMs)
      if(before>cursor)emit(a,a,cursor,before)
      const lo=Math.max(cursor,m.startMs),hi=Math.min(to,m.endMs)
      if(hi>lo)emit(lerp(a,b,clamp((lo-m.startMs)/duration,0,1)),lerp(a,b,clamp((hi-m.startMs)/duration,0,1)),lo,hi)
      if(to>after)emit(b,b,after,to)
    }
    cursor=to
  }
  try{
    get(node)
    for(const e of s.events){
      if(!Number.isFinite(e.atMs)||e.atMs<cursor||e.atMs>s.elapsedMs)throw Error('Invalid event timing.')
      advance(e.atMs)
      if(e.node){get(e.node);node=e.node;movement=null}
      if(e.movement){get(e.movement.from);get(e.movement.to);movement=e.movement}
      if(e.kind==='decision'&&e.success===false&&e.title==='Withdrawn route attempted'&&e.node)attempts.push({point:get(e.node),at:e.atMs})
    }
    advance(s.elapsedMs)
  }catch(e){return missing(e instanceof Error?e.message:String(e))}
  return {spans,attempts,elapsed:s.elapsedMs,available:true,reason:''}
}

// Exact time and length allocation along straight recorded movement intervals.
// Split at grid lines, not at arbitrary frame sampling intervals.
export function heatCells(track:ReplayTrack,until:number,resolution=1){
  const stop=clamp(until,0,track.elapsed)
  const totalLength=track.spans.reduce((sum,s)=>sum+distance(s.a,s.b),0)
  const cellSize=Math.max(.25,Number.isFinite(resolution)?resolution:1,totalLength/12000)
  const cells=new Map<string,HeatCell>()
  const cell=(p:XY)=>{const x=Math.floor(p[0]/cellSize),z=Math.floor(p[1]/cellSize),id=x+':'+z;let c=cells.get(id);if(!c){c={x:x*cellSize,z:z*cellSize,time:0,stationary:0,distance:0,attempts:0};cells.set(id,c)}return c}
  let active=0,stationary=0,travel=0
  if(!track.available)return {cells:[],cellSize,active,stationary,travel,attempts:0}
  for(const s of track.spans){
    const end=Math.min(s.end,stop);if(end<=s.start)continue
    const a=s.a,b=lerp(a,s.b,(end-s.start)/(s.end-s.start)),seconds=(end-s.start)/1000,length=distance(a,b)
    active+=seconds;travel+=length
    if(length<1e-10){const c=cell(a);c.time+=seconds;c.stationary+=seconds;stationary+=seconds;continue}
    const cuts=[0,1]
    for(const axis of [0,1] as const){const d=b[axis]-a[axis];if(Math.abs(d)<1e-12)continue;const lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]);for(let i=Math.floor(lo/cellSize)+1;i*cellSize<hi;i++){const t=(i*cellSize-a[axis])/d;if(t>0&&t<1)cuts.push(t)}}
    cuts.sort((a,b)=>a-b)
    for(let i=1;i<cuts.length;i++){const w=cuts[i]-cuts[i-1];if(w<=0)continue;const c=cell(lerp(a,b,(cuts[i]+cuts[i-1])/2));c.time+=seconds*w;c.distance+=length*w}
  }
  const attempts=track.attempts.filter(a=>a.at<=stop&&until>=0)
  for(const a of attempts)cell(a.point).attempts++
  return {cells:[...cells.values()],cellSize,active,stationary,travel,attempts:attempts.length}
}
export function heatValue(c:HeatCell,mode:HeatMode){return mode==='speed'?(c.time>0?c.distance/c.time:0):mode==='time'?c.time:mode==='stationary'?c.stationary:mode==='distance'?c.distance:c.attempts}
// Sequential scale, only applied to visited cells; zero/unobserved areas stay neutral.
export const HEAT_COLORS=['#306b9a','#41a5b8','#a8c86b','#e5b95e','#db7352','#b8423f']
export function heatColor(value:number,max:number){return HEAT_COLORS[Math.min(HEAT_COLORS.length-1,Math.max(0,Math.ceil(value/Math.max(max,1e-12)*HEAT_COLORS.length)-1))]}
