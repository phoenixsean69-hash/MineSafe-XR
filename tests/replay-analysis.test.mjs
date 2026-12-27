import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/system/replayAnalysis.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {buildReplayTrack,heatCells,heatValue,heatColor,HEAT_COLORS}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const nodes=new Map([['a',[0.25,0,0.25]],['b',[4.25,0,.25]]])
const event=(atMs,extra)=>({atMs,kind:'movement',...extra})
const session=(events,elapsedMs=5000)=>({earlierRecord:null,events,elapsedMs,startedAt:0,scenario:{startingNode:'a'}})
const start=event(1000,{node:'a',movement:{from:'a',to:'b',startMs:1000,endMs:3000}})
const track=()=>buildReplayTrack(session([start,event(3000,{node:'b',success:true})]),nodes)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`)
test('active time, stationary time and distance are conserved across grid boundaries',()=>{const h=heatCells(track(),5000);close(h.active,5);close(h.travel,4);close(h.stationary,3);close(h.cells.reduce((n,c)=>n+c.time,0),5);close(h.cells.reduce((n,c)=>n+c.distance,0),4);assert.equal(h.cells.length,5)})
test('cursor clips motion exactly',()=>{const h=heatCells(track(),2000);close(h.travel,2);close(h.active,2);close(h.stationary,1)})
test('cancellation does not count return teleport as walking',()=>{const t=buildReplayTrack(session([start,event(2000,{node:'a'})]),nodes),h=heatCells(t,5000);close(h.travel,2);close(h.stationary,4);close(h.active,5)})
test('diagonal and reverse segments conserve time and distance',()=>{const t={available:true,elapsed:2000,attempts:[],spans:[{a:[3.2,3.2],b:[-.8,-.8],start:0,end:2000}]};const h=heatCells(t,2000);close(h.active,2);close(h.travel,Math.sqrt(32));close(h.cells.reduce((n,c)=>n+c.time,0),2)})
test('legacy and missing movement records cannot produce a heatmap',()=>{assert.equal(buildReplayTrack({...session([start]),earlierRecord:{}},nodes).available,false);assert.equal(buildReplayTrack(session([]),nodes).available,false)})
test('unknown node invalidates reconstruction',()=>assert.equal(buildReplayTrack(session([event(1000,{node:'missing'})]),nodes).available,false))
test('withdrawn-route attempts are discrete and cursor-filtered',()=>{const t=buildReplayTrack(session([event(1000,{kind:'decision',success:false,title:'Withdrawn route attempted',node:'a'})]),nodes);assert.equal(heatCells(t,999).attempts,0);assert.equal(heatCells(t,1000).attempts,1);assert.equal(heatCells(t,-1).attempts,0)})
test('speed is distance divided by occupancy, and scale endpoints are deterministic',()=>{close(heatValue({time:2,distance:3},'speed'),1.5);assert.equal(heatColor(10,10),HEAT_COLORS.at(-1));assert.equal(heatColor(.01,10),HEAT_COLORS[0])})
