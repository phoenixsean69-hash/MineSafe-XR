import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function mod(file,deps={}){let {outputText:code}=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});for(const [s,u] of Object.entries(deps))code=code.replaceAll(JSON.stringify(s),JSON.stringify(u)).replaceAll("'"+s+"'",JSON.stringify(u));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')}
const pUrl=mod('../src/mine/project.ts'),cUrl=mod('../src/mine/compiler.ts',{'./project':pUrl}),eUrl=mod('../src/mine/editor.ts',{'./project':pUrl,'./compiler':cUrl}),aUrl=mod('../src/mine/authoring.ts',{'./compiler':cUrl})
const {emptyMine,appendTunnel,startHistory,commitHistory,undoHistory}=await import(eUrl)
const {joinGeometry,compileMine,wallWaypointAnchor}=await import(cUrl)
const {addPointObject,removeObject,updateObject,findObject}=await import(aUrl)
const {serializeMineProject,parseMineProject}=await import(pUrl)
const length=w=>w.reduce((s,e)=>s+Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),0)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
function mine(){const p=emptyMine('portal');appendTunnel(p,'a',[0,0],[12,0]);return p}
test('wall waypoint snaps and cuts a 1.5 unit opening, preserving floor',()=>{const p=mine(),old=joinGeometry(p);addPointObject(p,'waypoint','w',[6,2.2]);assert.equal(p.waypoints[0].openingWidth,1.5);near(p.waypoints[0].position[2],2);const g=compileMine(p).joined;near(length(old.walls)-length(g.walls),1.5);assert.deepEqual(g.floor,old.floor);assert.deepEqual(g.boundary,old.boundary)})
test('ordinary waypoint does not alter walls',()=>{const p=mine(),old=joinGeometry(p);addPointObject(p,'waypoint','w',[6,0]);assert.equal(p.waypoints[0].openingWidth,undefined);assert.deepEqual(joinGeometry(p).walls,old.walls)})
test('width, multiple openings and deletion restore wall',()=>{const p=mine(),old=joinGeometry(p);addPointObject(p,'waypoint','w',[3,2]);addPointObject(p,'waypoint','q',[8,2]);const obj=findObject(p,'node:w');updateObject(p,{...obj,value:{...obj.value,openingWidth:2}});near(length(old.walls)-length(joinGeometry(p).walls),3.5);removeObject(p,'node:w');near(length(old.walls)-length(joinGeometry(p).walls),1.5);removeObject(p,'node:q');assert.deepEqual(joinGeometry(p).walls,old.walls)})
test('movement back to floor closes opening',()=>{const p=mine(),old=joinGeometry(p);addPointObject(p,'waypoint','w',[6,2]);const o=findObject(p,'node:w');updateObject(p,{...o,value:{...o.value,position:[6,0,0]}});assert.equal(p.waypoints[0].openingWidth,undefined);assert.deepEqual(joinGeometry(p).walls,old.walls)})
test('wall gap persists in JSON and undo restores it',()=>{let h=startHistory(mine());const before=joinGeometry(h.present);h=commitHistory(h,p=>addPointObject(p,'waypoint','w',[6,2]));const p=parseMineProject(serializeMineProject(h.present));assert.equal(p.waypoints[0].openingWidth,1.5);near(length(before.walls)-length(joinGeometry(p).walls),1.5);assert.deepEqual(joinGeometry(undoHistory(h).present).walls,before.walls)})
test('opening cannot cross end of wall',()=>{const p=mine();assert.throws(()=>addPointObject(p,'waypoint','w',[.1,2]),/does not fit/);assert.equal(p.waypoints.length,0)})
test('curved wall opening follows connected wall segments',()=>{const p=emptyMine('curve');appendTunnel(p,'a',[0,0],[20,0],[10,3]);const old=joinGeometry(p),e=old.walls[Math.floor(old.walls.length/3)];const mid=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2];addPointObject(p,'waypoint','w',mid);near(length(old.walls)-length(compileMine(p).joined.walls),1.5)})
test('all six new equipment kinds persist and compile',()=>{const p=mine();for(const [i,kind] of ['extinguisher','pump','electrical','phone','barricade','sign'].entries())addPointObject(p,kind,'e'+i,[i+2,0]);const q=compileMine(parseMineProject(serializeMineProject(p))).project;assert.equal(q.equipment.length,6);assert.deepEqual(q.equipment.map(e=>e.kind),['extinguisher','pump','electrical','phone','barricade','sign'])})
test('invalid width is rejected on import',()=>{const p=mine();addPointObject(p,'waypoint','w',[6,2]);p.waypoints[0].openingWidth=99;assert.throws(()=>serializeMineProject(p),/opening width/)})
