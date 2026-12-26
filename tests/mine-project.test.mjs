import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function moduleUrl(relative, deps={}) {
  let source=readFileSync(new URL(relative,import.meta.url),'utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
  let code=outputText
  for(const [specifier,url] of Object.entries(deps)) code=code.replaceAll(JSON.stringify(specifier),JSON.stringify(url)).replaceAll("'"+specifier+"'",JSON.stringify(url))
  return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')
}
const projectUrl=moduleUrl('../src/mine/project.ts')
const typesUrl=moduleUrl('../src/system/types.ts')
const layoutUrl=moduleUrl('../src/components/world/layout.ts')
const {validateMineProject,parseMineProject,serializeMineProject,snapshotMine,reviseMine,reachableWaypoints}=await import(projectUrl)
const {baselineMine}=await import(moduleUrl('../src/mine/baseline.ts',{'./project':projectUrl,'../system/types':typesUrl,'../components/world/layout':layoutUrl}))
const {NODES,EDGES}=await import(typesUrl)
const {TUNNELS}=await import(layoutUrl)
test('baseline project preserves all existing waypoints, connections and tunnel dimensions',()=>{
  const p=baselineMine();assert.equal(p.units,'scene');assert.equal(p.tunnels.length,3)
  assert.deepEqual(p.waypoints.map(({levelId,...n})=>n),NODES);assert.deepEqual(p.connections,EDGES)
  for(const t of TUNNELS){const item=p.tunnels.find(n=>n.id===t.id), axis=t.along==='x'?0:2;assert.ok(Math.abs(item.to[axis]-item.from[axis]-t.scale[axis])<1e-8);assert.equal(item.width,t.scale[t.along==='x'?2:0]);assert.deepEqual(item.opening,t.opening)}
  assert.equal(p.equipment.length,13);assert.equal(p.hazards.length,3)
})
test('versioned project round-trips through JSON',()=>{const p=baselineMine();assert.deepEqual(parseMineProject(serializeMineProject(p)),p)})
test('snapshots and revisions do not mutate prior versions',()=>{const p=baselineMine(), s=snapshotMine(p), next=reviseMine(p,d=>{d.tunnels[0].width=5;d.waypoints[0].position[0]=-6});assert.equal(next.version,2);assert.equal(p.version,1);assert.equal(s.tunnels[0].width,p.tunnels[0].width);assert.notEqual(next.tunnels[0].width,p.tunnels[0].width);assert.notEqual(next.waypoints[0].position[0],s.waypoints[0].position[0])})
test('invalid schema, dimensions, nonfinite values and references are rejected',()=>{for(const edit of [p=>p.schemaVersion=2,p=>p.tunnels[0].width=0,p=>p.tunnels[0].from[0]=Infinity,p=>p.tunnels[0].to=[...p.tunnels[0].from],p=>p.waypoints[0].levelId='missing',p=>p.connections[0].to='missing',p=>p.tunnels[0].opening.width=100,p=>p.version=1.5]){const p=baselineMine();edit(p);assert.throws(()=>validateMineProject(p))}})
test('duplicate IDs and reverse duplicate edges are rejected',()=>{const p=baselineMine();p.waypoints.push({...p.waypoints[0]});assert.throws(()=>validateMineProject(p),/Duplicate/);const q=baselineMine();const e=q.connections[0];q.connections.push({...e,id:'reverse',from:e.to,to:e.from});assert.throws(()=>validateMineProject(q),/Duplicate/)})
test('route reachability respects closures and rejects unknown starts',()=>{const p=baselineMine();assert.equal(reachableWaypoints(p,'work').size,7);const open=reachableWaypoints(p,'work',['route-a1','route-a2']);assert.ok(open.has('refuge'));assert.ok(!open.has('exit'));assert.throws(()=>reachableWaypoints(p,'unknown'))})
test('vertical shaft and a second level are representable, but invalid shafts are rejected',()=>{const p=reviseMine(baselineMine(),d=>{d.levels.push({id:'lower',name:'Lower',elevation:-20});d.shafts.push({id:'shaft-1',name:'Shaft 1',fromLevelId:'level-4',toLevelId:'lower',from:[0,0,0],to:[0,-20,0],diameter:3})});assert.equal(p.shafts.length,1);p.shafts[0].to[0]=2;assert.throws(()=>validateMineProject(p),/vertically/)})
test('failed revisions leave originals unchanged and cannot replace identity',()=>{const p=baselineMine(),before=serializeMineProject(p);assert.throws(()=>reviseMine(p,d=>{d.id='different'}));assert.throws(()=>reviseMine(p,d=>{d.tunnels[0].height=-1}));assert.equal(serializeMineProject(p),before)})
