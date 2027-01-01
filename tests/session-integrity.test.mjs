import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import ts from 'typescript'
const require=createRequire(import.meta.url), folder=mkdtempSync(join(tmpdir(),'mxr-integrity-'))
writeFileSync(join(folder,'package.json'),'{"type":"commonjs"}')
for(const name of ['types','system/types','system/model','system/validation','mine/project']){
 const dest=join(folder,name+'.js');mkdirSync(dirname(dest),{recursive:true})
 writeFileSync(dest,ts.transpileModule(readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)
}
const m=require(join(folder,'system/model.js')),v=require(join(folder,'system/validation.js'))
after(()=>rmSync(folder,{recursive:true,force:true}))
const p={id:'integrity-trainee',name:'Audit trainee',employeeNumber:'AUDIT-1',department:'Mining'}
const ready=(participants=[p])=>m.newTraining(m.initialData().scenarios[0],participants,'Instructor',false,1000)
const start=()=>m.startTraining(ready(),1000)
const snapshot=(s,now=1000)=>m.sessionSnapshot(s,now)
function arrive(s,to,now){s=m.moveTrainee(s,to,now);assert.ok(s.movement);const at=s.resumedAt+s.movement.endMs-s.elapsedMs;return [m.tickTraining(s,at),at]}
function complete(){let s=m.nextPhase(start(),1100),now=1200;for(const a of ['acknowledge','report','reject'])s=m.takeAction(s,a,now+=100);for(const to of ['junction','turn','cross','refuge'])[s,now]=arrive(s,to,now+100);assert.equal(s.status,'complete');return s}
const rejected=(s,pattern)=>assert.throws(()=>v.validateSession(s),pattern)
test('ready and initial running states remain valid',()=>{v.validateSession(ready());v.validateSession(start())})
test('completed legitimate assessment retains score and round-trips',()=>{const s=complete();v.validateSession(s);assert.equal(m.drillScore(s),100);const d=m.initialData();d.sessions=[s];d.activeSessionId=s.id;assert.equal(v.parseBackup(JSON.stringify({format:'minesafe.workspace.v2',data:d})).sessions[0].node,'refuge')})
test('evidence-free completion is rejected',()=>{const s=complete();s.events=[];rejected(s,/initial hazard event/)})
test('non-null decision without matching successful event is rejected',()=>{const s=complete();s.events=s.events.filter(e=>e.action!=='report');rejected(s,/decision disagrees/)})
test('running clock requires resumedAt',()=>rejected({...start(),resumedAt:null},/active-clock origin/))
test('duplicate assignment cannot start and cannot be validated',()=>{const s=ready([p,p]);assert.equal(m.startTraining(s,1000).status,'ready');rejected(s,/Duplicate participant IDs/)})
test('paused in-flight movement and later resumed snapshot remain valid',()=>{let s=m.moveTrainee(start(),'junction',1100);s=m.pauseTraining(s,1500);v.validateSession(s);s=m.startTraining(s,9000);v.validateSession(snapshot(s,9200));s=m.tickTraining(s,15000);v.validateSession(snapshot(s,15000));assert.equal(s.node,'junction')})
test('recorded arrival cannot be fabricated without its movement',()=>{const s=complete();s.events=s.events.filter(e=>!(e.movement&&e.movement.to==='refuge'));rejected(s,/matching completed movement/)})
test('closed-edge cancellation and blocked attempts remain valid',()=>{let [s,now]=arrive(start(),'junction',1100);s=m.moveTrainee(s,'loader',now+100);s=m.nextPhase(s,now+200);s=m.moveTrainee(s,'loader',now+300);assert.equal(s.mistakes,1);v.validateSession(snapshot(s,now+300));s.mistakes=0;rejected(snapshot(s,now+300),/summary disagrees/)})
test('observations can be marked and unmarked without assessment points',()=>{let s=m.recordObservation(start(),'hazard',true,1100);s=m.recordObservation(s,'hazard',false,1200);v.validateSession(snapshot(s,1200));assert.equal(m.drillScore(s),0);s.observations.hazard=100;rejected(snapshot(s,1200),/Observation disagrees/)})
test('event IDs are unique and terminal records cannot contain later events',()=>{const s=complete();s.events.push({...s.events.at(-1)});rejected(s,/Duplicate event ID or event after termination/)})
test('existing early ending and time limit states remain valid',()=>{v.validateSession(m.finishTraining(m.moveTrainee(start(),'junction',1100),'Ended early',1300));v.validateSession(m.tickTraining(start(),301000))})
test('earlier observation-only record stays unscored',()=>{const s={...ready(),status:'paused',outcome:'Earlier drill',phase:'alarm',startedAt:1000,earlierRecord:{id:'legacy'}};v.validateSession(s);assert.equal(m.drillScore(s),null)})
