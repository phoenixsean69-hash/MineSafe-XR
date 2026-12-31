import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import ts from 'typescript'
const require=createRequire(import.meta.url), folder=mkdtempSync(join(tmpdir(),'minesafe-graph-'))
writeFileSync(join(folder,'package.json'),'{"type":"commonjs"}')
for(const name of ['types','system/types','system/model']){
 const out=ts.transpileModule(readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
 mkdirSync(dirname(join(folder,name+'.js')),{recursive:true});writeFileSync(join(folder,name+'.js'),out)
}
const m=require(join(folder,'system/model.js'))
after(()=>rmSync(folder,{recursive:true,force:true}))
const node=(id,x,z)=>({id,name:id,position:[x,0,z]})
const edge=(id,from,to,route)=>({id,from,to,route})
const input=()=>({waypoints:[node('A',0,0),node('B',10,0),node('C',0,8),node('D',10,8)],connections:[edge('AB','A','B','primary'),edge('AC','A','C','alternate'),edge('CD','C','D','alternate'),edge('BD','B','D','approach')]})
const participant={id:'test-trainee',name:'Test trainee',employeeNumber:'',department:''}
const scenario=()=>({...m.makeScenario('fire',0),status:'ready',startingNode:'A',refugeNode:'D',blockedEdges:['AB']})
const start=(g,automatic=false)=>m.startTraining(m.newTraining(scenario(),[participant],'Instructor',automatic,0),1000,g)
function arrive(s,to,g,now){s=m.moveTrainee(s,to,now,g);assert.ok(s.movement);const at=s.resumedAt+s.movement.endMs-s.elapsedMs;return [m.tickTraining(s,at,g),at]}
test('M16A built-in graph default and legacy scenario remain unchanged',()=>{assert.equal(m.BASELINE_GRAPH.nodes.length,7);assert.equal(m.BASELINE_GRAPH.edges.length,6);assert.deepEqual(m.neighbours('work'),['junction']);assert.deepEqual(m.scenarioErrors({...m.makeScenario('fire',0),status:'ready'}),[])})
test('M16A graph adapter copies coordinates and route data; custom IDs resolve strictly',()=>{const p=input(),g=m.graphFromProject(p);p.waypoints[0].position[0]=99;p.connections[0].from='D';assert.deepEqual(m.nodePoint('A',g),[0,0,0]);assert.equal(m.edgeBetween('B','A',g).id,'AB');assert.throws(()=>m.nodePoint('refuge',g),/Unknown training waypoint/);assert.deepEqual(m.neighbours('A',g),['B','C'])})
test('M16A rejects invalid topology including duplicate pairs, orphan endpoints and zero length',()=>{let p=input();p.connections.push(edge('BA','B','A','primary'));assert.throws(()=>m.graphFromProject(p),/connection/);p=input();p.connections[0].to='missing';assert.throws(()=>m.graphFromProject(p),/connection/);p=input();p.waypoints[1].position=[0,0,0];assert.throws(()=>m.graphFromProject(p),/Zero-length/);p=input();p.waypoints.push(p.waypoints[0]);assert.throws(()=>m.graphFromProject(p),/waypoint/)})
test('M16A scenario validation requires a reachable refuge after withdrawal',()=>{const g=m.graphFromProject(input());assert.deepEqual(m.scenarioErrors(scenario(),g),[]);assert.ok(m.scenarioErrors(scenario()).length);const p=input();p.connections=p.connections.filter(e=>e.id!=='AC');assert.ok(m.scenarioErrors(scenario(),m.graphFromProject(p)).some(e=>e.includes('connected path')));assert.ok(m.scenarioErrors({...scenario(),refugeNode:'missing'},g).length)})
test('M16A blocked routes cannot be crossed; alternate movement completes an assessed exercise',()=>{const g=m.graphFromProject(input());let s=start(g);assert.equal(s.status,'running');s=m.nextPhase(s,1100,g);s=m.moveTrainee(s,'B',1200,g);assert.equal(s.movement,null);assert.equal(s.mistakes,1);assert.equal(s.events.at(-1).success,false);assert.equal(m.moveTrainee(s,'D',1300,g),s);for(const [i,a] of ['acknowledge','report','reject'].entries())s=m.takeAction(s,a,1400+i*100,g);let now;[s,now]=arrive(s,'C',g,2000);[s,now]=arrive(s,'D',g,now+100);assert.equal(s.status,'complete');assert.equal(s.outcome,'Refuge reached');assert.equal(m.drillScore(s),90);assert.deepEqual(m.replayState(s,s.elapsedMs,g).position,[10,0,8]);const first=s.events.find(e=>e.movement).movement;assert.deepEqual(m.replayState(s,(first.startMs+first.endMs)/2,g).position,[0,0,4])})
test('M16A paused and resumed custom motion uses the graph coordinates',()=>{const g=m.graphFromProject(input());let s=start(g);s=m.moveTrainee(s,'C',2000,g);s=m.pauseTraining(s,3000,g);assert.deepEqual(m.playerPosition(s,9000,g),[0,0,2]);s=m.startTraining(s,10000,g);assert.deepEqual(m.playerPosition(s,11000,g),[0,0,4]);s=m.tickTraining(s,13000,g);assert.equal(s.node,'C')})
test('M16A scheduled closure cancels movement on a custom edge',()=>{const g=m.graphFromProject(input());let s=start(g,true);s=m.moveTrainee(s,'B',8000,g);s=m.tickTraining(s,9000,g);assert.equal(s.phase,'blocked');assert.equal(s.movement,null);assert.equal(s.node,'A');assert.ok(s.events.some(e=>e.title==='Movement stopped at route withdrawal'));assert.ok(!s.events.some(e=>e.title==='Reached B'));assert.deepEqual(m.sceneRoutes(s.scenario,s.phase,g).filter(e=>e.blocked).map(e=>e.id),['AB'])})
test('M16A real Essex V68 graph retains all nodes and connections and is connected',()=>{const p=JSON.parse(readFileSync(new URL('../examples/essex-33-dense-v68.json',import.meta.url),'utf8'));const g=m.graphFromProject(p);assert.equal(g.nodes.length,310);assert.equal(g.edges.length,396);assert.equal(m.reachableTrainingNodes(g,g.nodes[0].id).size,g.nodes.length);assert.deepEqual(m.nodePoint(g.nodes[0].id,g),g.nodes[0].position);assert.equal(m.sceneRoutes({...scenario(),blockedEdges:[]},'alarm',g).length,396)})
