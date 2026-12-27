import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function mod(file,deps={}){let {outputText:code}=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});for(const [s,u] of Object.entries(deps))code=code.replaceAll(JSON.stringify(s),JSON.stringify(u)).replaceAll("'"+s+"'",JSON.stringify(u));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')}
const pUrl=mod('../src/mine/project.ts'),cUrl=mod('../src/mine/compiler.ts',{'./project':pUrl}),eUrl=mod('../src/mine/editor.ts',{'./project':pUrl,'./compiler':cUrl})
const {emptyMine,appendTunnel,startHistory}=await import(eUrl)
const {compileMine,tunnelPath,tunnelLength}=await import(cUrl)
const {serializeMineProject,parseMineProject}=await import(pUrl)
const {zoomPlan}=await import(mod('../src/mine/planZoom.ts'))
const {orthoZoom}=await import(mod('../src/components/world/viewMath.ts'))
test('one tunnel can exceed old 160, 600 and 700 unit limits',()=>{const p=emptyMine('large');appendTunnel(p,'t',[0,0],[1800,0]);const q=compileMine(startHistory(p).present);assert.equal(q.tunnels[0].scale[0],1800);assert.ok(q.grid.size>1800);assert.equal(q.joined.walls.length,2)})
test('large horizontal coordinates beyond old 10000 unit preview boundary',()=>{const p=emptyMine('distant');appendTunnel(p,'t',[20000,0],[22000,0]);const q=compileMine(parseMineProject(serializeMineProject(p)));assert.equal(q.grid.center[0],21000);assert.equal(q.project.tunnels[0].from[0],20000)})
test('long curved tunnel uses bounded sampling rather than rejecting length',()=>{const p=emptyMine('curve');const t=appendTunnel(p,'c',[0,0],[2000,0],[1000,200]);assert.ok(tunnelLength(t)>2000);assert.ok(tunnelPath(t).length<=33);assert.ok(compileMine(p).joined.floor.length>0)})
test('large disconnected footprints retain real locations',()=>{const p=emptyMine('spaced');appendTunnel(p,'a',[0,0],[100,0]);appendTunnel(p,'b',[5000,0],[5100,0]);const q=compileMine(p);assert.ok(q.grid.size>5100);assert.equal(q.project.tunnels[1].from[0],5000)})
test('plan can zoom beyond old 1400-unit view box',()=>{const q=zoomPlan([0,0,1000,500],10,[100,100]);assert.equal(q[2],10000);assert.equal(q[3],5000);assert.equal(q[0],-900)})
test('large orthographic scene fits below the previous zoom floor',()=>{const zoom=orthoZoom([[100000,100000,0],[-100000,-100000,0]],100,100,1.2,1e-9,1e6);assert.ok(zoom<.001);assert.ok(zoom>0)})
