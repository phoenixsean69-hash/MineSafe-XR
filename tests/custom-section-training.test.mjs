import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import ts from 'typescript'
const require=createRequire(import.meta.url),folder=mkdtempSync(join(tmpdir(),'mxr-section-runtime-'))
writeFileSync(join(folder,'package.json'),'{"type":"commonjs"}')
for(const name of ['types','system/types','system/model','system/validation','system/customTraining','system/replayLayout','system/replayAnalysis','mine/project','mine/compiler','mine/sectionTraining','mine/baseline','components/world/layout']){
 const dest=join(folder,name+'.js');mkdirSync(dirname(dest),{recursive:true})
 writeFileSync(dest,ts.transpileModule(readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)
}
const m=require(join(folder,'system/model.js')),v=require(join(folder,'system/validation.js')),c=require(join(folder,'system/customTraining.js')),r=require(join(folder,'system/replayLayout.js')),a=require(join(folder,'system/replayAnalysis.js'))
const {newSectionTraining}=require(join(folder,'mine/sectionTraining.js'))
after(()=>rmSync(folder,{recursive:true,force:true}))
const trainee={id:'test-trainee',name:'Test trainee',employeeNumber:'',department:'',role:'',notes:'',active:true,createdAt:0,updatedAt:0}
function fixture(){
 const p=JSON.parse(readFileSync(new URL('../examples/essex-33-dense-v68.json',import.meta.url),'utf8'))
 p.training={...newSectionTraining(p),code:'ESSEX-TEST',title:'Essex training regression',brief:'Exercise route selection.',objectives:'Reach the configured refuge.',hazardId:'essex64-hazard-001',startingNode:'wp-007',refugeNode:'wp-022',blockedEdges:['route-010'],instructor:'Test instructor',participantIds:[trainee.id],automatic:false,speed:2}
 return p
}
function complete(){
 let s=c.prepareSectionTraining(fixture(),[trainee],1000),now=1100
 assert.equal(s.status,'running');assert.equal(s.customSection,true)
 s=m.nextPhase(s,now)
 s=m.moveTrainee(s,'wp-011',now+=100);assert.equal(s.movement,null);assert.equal(s.mistakes,1)
 for(const action of ['acknowledge','report','reject'])s=m.takeAction(s,action,now+=100)
 for(const to of ['wp-006','wp-002','wp-003','wp-004','wp-022']){
   s=m.moveTrainee(s,to,now+=100);assert.ok(s.movement,'Connected route must start: '+to)
   now=Math.ceil(s.resumedAt+s.movement.endMs-s.elapsedMs)+1
   s=m.tickTraining(s,now);assert.equal(s.node,to)
 }
 assert.equal(s.status,'complete');assert.equal(s.outcome,'Refuge reached');assert.equal(m.drillScore(s),90)
 return s
}
test('custom configuration launches actual Essex graph without explicit graph arguments',()=>{
 const s=c.prepareSectionTraining(fixture(),[trainee],1000),g=m.graphForSession(s)
 assert.equal(g.nodes.length,310);assert.equal(g.edges.length,396);assert.equal(s.node,'wp-007')
 assert.deepEqual(m.playerPosition(s,1000),g.nodes.find(n=>n.id===s.node).position)
})
test('session snapshot is independent of later authoring edits',()=>{
 const p=fixture(),s=c.prepareSectionTraining(p,[trainee],1000),before=JSON.stringify(s.layoutSnapshot)
 p.waypoints[0].position[0]+=999;p.training.blockedEdges=[];p.name='Edited'
 assert.equal(JSON.stringify(s.layoutSnapshot),before);assert.equal(s.scenario.area,s.layoutSnapshot.name)
})
test('withdrawal, connected movement and actual assessed arrival work on Essex',()=>{complete()})
test('custom drill survives workspace backup validation and frozen-layout replay',()=>{
 const s=complete(),d=m.initialData();d.sessions.push(s);d.activeSessionId=s.id
 const back=v.parseBackup(JSON.stringify({format:'minesafe.workspace.v2',data:d})).sessions[0]
 assert.equal(back.node,'wp-022');assert.equal(back.customSection,true)
 const layout=r.resolveReplayLayout(back),track=a.buildReplayTrack(back,new Map(layout.mine.project.waypoints.map(n=>[n.id,n.position])))
 assert.equal(layout.mine.project.tunnels.length,120);assert.equal(track.available,true)
 assert.deepEqual(m.replayState(back,back.elapsedMs).position,m.graphForSession(back).nodes.find(n=>n.id===back.node).position)
})
test('missing or mismatched saved configuration is rejected before reopening',()=>{
 const s=c.prepareSectionTraining(fixture(),[trainee],1000)
 const missing=m.copy(s);delete missing.layoutSnapshot;assert.throws(()=>v.validateSession(missing))
 const wrong=m.copy(s);wrong.scenario.refugeNode='wp-001';assert.throws(()=>v.validateSession(wrong))
 const unknown=m.copy(s);unknown.node='refuge';assert.throws(()=>v.validateSession(unknown))
})
test('inactive participants and absent configured hazards cannot launch',()=>{
 assert.throws(()=>c.prepareSectionTraining(fixture(),[{...trainee,active:false}],1000),/active trainee/)
 const p=fixture();p.training.hazardId='missing';assert.throws(()=>c.prepareSectionTraining(p,[trainee],1000),/hazard placement/)
})
test('legacy baseline session validation and graph still work',()=>{
 const s=m.newTraining({...m.makeScenario('fire',0),status:'ready'},[trainee],'Instructor',false,0)
 assert.doesNotThrow(()=>v.validateSession(s));assert.equal(m.graphForSession(s),m.BASELINE_GRAPH)
})
